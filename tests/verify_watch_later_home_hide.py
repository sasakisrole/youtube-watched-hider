"""Load the real extension on a stand-in Home page and hide Watch Later videos from the settings page.

No YouTube traffic: every request is answered here. Run:
  python3 tests/verify_watch_later_home_hide.py --output <dir for screenshots>
"""
import argparse
import json
import tempfile
from pathlib import Path

from playwright.sync_api import sync_playwright

parser = argparse.ArgumentParser()
parser.add_argument('--output', required=True)
args = parser.parse_args()
root = Path(__file__).resolve().parents[1]
output = Path(args.output).resolve()
output.mkdir(parents=True, exist_ok=True)

SAVED = ['saved000001', 'saved000002']
saved = list(SAVED)
CONFIG = ('<script>ytcfg = {set() {}}; ytcfg.set(' + json.dumps({
    'LOGGED_IN': True, 'SESSION_INDEX': '0', 'DATASYNC_ID': 'Alice', 'INNERTUBE_CLIENT_VERSION': 'test'}) + ')</script>')


def card(video_id):
    return (f'<ytd-rich-item-renderer><ytd-thumbnail><a href="/watch?v={video_id}"><i></i></a></ytd-thumbnail>'
            f'<div id="meta"><h3><a href="/watch?v={video_id}">{video_id}</a></h3></div></ytd-rich-item-renderer>')


def home():
    cards = ''.join(card(v) for v in ['fresh000001', *SAVED, 'fresh000002', 'fresh000003'])
    return ('<!doctype html><html><head><title>YouTube</title>' + CONFIG + '<style>body{margin:24px;font-family:Arial}'
            '#contents{display:flex;flex-wrap:wrap;gap:0 24px;margin:0 24px}ytd-rich-item-renderer{display:block;width:240px;margin-top:24px}'
            'ytd-rich-grid-renderer{display:flex;flex-direction:column}i{display:block;height:135px;background:#ccc}ytd-thumbnail{display:block}</style></head><body>'
            '<ytd-browse page-subtype="home"><ytd-rich-grid-renderer><div id="contents">' + cards + '</div></ytd-rich-grid-renderer></ytd-browse></body></html>')


def watch_later():
    rows = [{'playlistVideoRenderer': {'videoId': v, 'setVideoId': 'set-' + v}} for v in saved]
    data = {'playlistVideoListRenderer': {'contents': rows}}
    return data, '<html><head>' + CONFIG + '</head><body><script>var ytInitialData = ' + json.dumps(data) + ';</script></body></html>'


def handle(route):
    url = route.request.url
    if url.startswith('chrome-extension:'):
        return route.continue_()
    data, html = watch_later()
    if 'list=WL' in url:
        return route.fulfill(content_type='text/html; charset=utf-8', body=html)
    if '/youtubei/v1/browse' in url:
        return route.fulfill(content_type='application/json', body=json.dumps(data))
    if url.rstrip('/') == 'https://www.youtube.com':
        return route.fulfill(content_type='text/html; charset=utf-8', body=home())
    return route.abort()


with sync_playwright() as pw, tempfile.TemporaryDirectory(ignore_cleanup_errors=True) as profile:
    context = pw.chromium.launch_persistent_context(
        profile, headless=True, channel='chromium', viewport={'width': 900, 'height': 700}, locale='ja-JP',
        args=[f'--disable-extensions-except={root}', f'--load-extension={root}', '--lang=ja'])
    try:
        context.route('**/*', handle)
        worker = context.service_workers[0] if context.service_workers else context.wait_for_event('serviceworker')
        extension = worker.url.split('/')[2]

        def expect(page, ids):
            page.wait_for_function(
                "ids => JSON.stringify([...document.querySelectorAll('ytd-rich-item-renderer')].filter(e => e.offsetParent)"
                ".map(e => e.querySelector('h3 a').textContent)) === ids",
                arg=json.dumps(ids, separators=(',', ':')), timeout=15000, polling=100)

        fresh = ['fresh000001', 'fresh000002', 'fresh000003']
        everything = ['fresh000001', *SAVED, 'fresh000002', 'fresh000003']
        page = context.new_page()
        page.goto('https://www.youtube.com/')
        page.wait_for_function("document.querySelectorAll('.ywh-watch-later-badge').length === 2", timeout=15000, polling=100)
        expect(page, everything)
        page.screenshot(path=str(output / 'home-off.png'))
        print('PASS off by default: saved videos are marked and shown')

        errors = []
        settings = context.new_page()
        settings.on('pageerror', lambda e: errors.append(str(e)))
        settings.set_viewport_size({'width': 1200, 'height': 900})
        settings.goto(f'chrome-extension://{extension}/popup.html?view=settings')
        switch = settings.locator('#hideWatchLaterOnHome')
        assert not switch.is_checked() and switch.is_enabled()
        switch.evaluate('e => e.click()')
        expect(page, fresh)
        page.screenshot(path=str(output / 'home-on.png'))
        switch.evaluate("e => e.closest('.setting-item').scrollIntoView({block: 'center'})")
        settings.screenshot(path=str(output / 'settings.png'))
        page.reload()
        expect(page, fresh)
        print('PASS the switch applies to an open tab and survives a reload')

        button = page.locator('#yt-watched-hider-watch-later-home')
        assert button.inner_text() == '「後で見る」を隠す：オン（2件）', button.inner_text()
        assert button.get_attribute('aria-checked') == 'true'
        other = context.new_page()
        other.goto('https://www.youtube.com/')
        expect(other, fresh)
        button.click()
        expect(page, everything)
        expect(other, everything)
        assert button.inner_text() == '「後で見る」を隠す：オフ（2件）'
        settings.wait_for_function("!document.getElementById('hideWatchLaterOnHome').checked", polling=100)
        page.mouse.move(0, 0)
        page.screenshot(path=str(output / 'button-off.png'))
        button.click()
        expect(page, fresh)
        settings.wait_for_function("document.getElementById('hideWatchLaterOnHome').checked", polling=100)
        page.mouse.move(0, 0)
        page.wait_for_timeout(300)
        page.screenshot(path=str(output / 'button-on.png'))
        assert page.locator('#yt-watched-hider-watch-later-home').count() == 1
        print('PASS the button on Home switches every tab and the settings page')

        settings.locator('#enableToggle').evaluate('e => e.click()')
        expect(page, everything)
        assert button.count() == 0
        settings.locator('#enableToggle').evaluate('e => e.click()')
        expect(page, fresh)
        settings.locator('#showWatchLaterBadge').evaluate('e => e.click()')
        assert switch.is_disabled()
        expect(page, everything)
        assert button.count() == 0
        assert not errors, errors
        print('PASS turning off the extension or the badges shows them again')
    finally:
        context.close()
