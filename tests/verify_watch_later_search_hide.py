"""Load the real extension on a stand-in search page and hide Watch Later videos with its button.

No YouTube traffic: every request is answered here. Run:
  python3 tests/verify_watch_later_search_hide.py --output <dir for screenshots>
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
FRESH = ['fresh000001', 'fresh000002']
CONFIG = ('<script>ytcfg = {set() {}}; ytcfg.set(' + json.dumps({
    'LOGGED_IN': True, 'SESSION_INDEX': '0', 'DATASYNC_ID': 'Alice', 'INNERTUBE_CLIENT_VERSION': 'test'}) + ')</script>')


def results(ids):
    cards = ''.join(
        f'<ytd-video-renderer><ytd-thumbnail><a href="/watch?v={v}"><i></i></a></ytd-thumbnail>'
        f'<div id="meta"><h3><a href="/watch?v={v}">{v}</a></h3></div>'
        '<button aria-label="その他の操作" onclick="menu.hidden = false">⋮</button></ytd-video-renderer>' for v in ids)
    return ('<!doctype html><html><head><title>YouTube</title>' + CONFIG + '<style>body{margin:24px;font-family:Arial}'
            'ytd-section-list-renderer,ytd-thumbnail{display:block}ytd-video-renderer{display:flex;gap:16px;margin-bottom:16px}'
            'i{display:block;width:200px;height:112px;background:#ccc}</style></head><body><ytd-search><div id="primary">'
            '<ytd-section-list-renderer><div id="contents">' + cards + '</div></ytd-section-list-renderer></div></ytd-search>'
            '<ytd-menu-popup-renderer id="menu" hidden><tp-yt-paper-item>後で見る</tp-yt-paper-item></ytd-menu-popup-renderer>'
            '<snackbar-container></snackbar-container><script>const menu = document.getElementById("menu");'
            'menu.firstChild.onclick = () => { menu.hidden = true; const [text, delay] = window.toasts?.shift() || [window.toastText, 500]; setTimeout(() => {'
            'const toast = document.createElement("div"); toast.textContent = text;'
            'document.querySelector("snackbar-container").replaceChildren(toast); }, delay); };</script></body></html>')


def handle(route):
    url = route.request.url
    if url.startswith('chrome-extension:'):
        return route.continue_()
    rows = [{'playlistVideoRenderer': {'videoId': v, 'setVideoId': 'set-' + v}} for v in SAVED]
    data = {'playlistVideoListRenderer': {'contents': rows}}
    if 'list=WL' in url:
        return route.fulfill(content_type='text/html; charset=utf-8', body='<html><head>' + CONFIG +
                             '</head><body><script>var ytInitialData = ' + json.dumps(data) + ';</script></body></html>')
    if '/youtubei/v1/browse' in url:
        return route.fulfill(content_type='application/json', body=json.dumps(data))
    if '/results' in url:
        ids = ['newer000001', 'newer000002'] if 'two-new' in url else ['newer000003', 'newer000004'] if 'two-more' in url else SAVED if 'only-saved' in url else [FRESH[0], *SAVED, FRESH[1]]
        return route.fulfill(content_type='text/html; charset=utf-8', body=results(ids))
    return route.abort()


with sync_playwright() as pw, tempfile.TemporaryDirectory(ignore_cleanup_errors=True) as profile:
    context = pw.chromium.launch_persistent_context(
        profile, headless=True, channel='chromium', viewport={'width': 1000, 'height': 700}, locale='ja-JP',
        args=[f'--disable-extensions-except={root}', f'--load-extension={root}', '--lang=ja'])
    try:
        context.route('**/*', handle)
        worker = context.service_workers[0] if context.service_workers else context.wait_for_event('serviceworker')
        extension = worker.url.split('/')[2]

        def expect(page, ids):
            page.wait_for_function(
                "ids => JSON.stringify([...document.querySelectorAll('ytd-video-renderer')].filter(e => e.offsetParent)"
                ".map(e => e.querySelector('h3 a').textContent)) === ids",
                arg=json.dumps(ids, separators=(',', ':')), timeout=15000, polling=100)

        everything = [FRESH[0], *SAVED, FRESH[1]]
        page = context.new_page()
        page.goto('https://www.youtube.com/results?search_query=a')
        button = page.locator('#yt-watched-hider-watch-later-search')
        button.wait_for(state='visible', timeout=15000)
        expect(page, everything)
        assert button.inner_text() == '「後で見る」を隠す：オフ（2件）', button.inner_text()
        add_all = page.locator('#yt-watched-hider-watch-later .ywh-action__count')
        assert add_all.inner_text() == '4', add_all.inner_text()
        page.wait_for_timeout(2500)  # let the one-second placement pass settle
        page.screenshot(path=str(output / 'search-off.png'))
        row = page.evaluate("[...document.querySelector('#primary').children].map(e => e.id)")
        assert row[0] == 'yt-watched-hider-watch-later-search' and row[-2] == 'yt-watched-hider-watch-later', row
        print('PASS off by default, with the button leading the row above the results')

        errors = []
        settings = context.new_page()
        settings.on('pageerror', lambda e: errors.append(str(e)))
        settings.set_viewport_size({'width': 1200, 'height': 900})
        settings.goto(f'chrome-extension://{extension}/popup.html?view=settings')
        switch = settings.locator('#hideWatchLaterOnSearch')
        assert not switch.is_checked() and switch.is_enabled()
        button.click()
        expect(page, FRESH)
        settings.wait_for_function("document.getElementById('hideWatchLaterOnSearch').checked", polling=100)
        assert not settings.locator('#hideWatchLaterOnHome').is_checked()
        page.wait_for_function("document.querySelector('#yt-watched-hider-watch-later .ywh-action__count').textContent === '2'", polling=100)
        page.mouse.move(0, 0)
        page.wait_for_timeout(300)
        page.screenshot(path=str(output / 'search-on.png'))
        switch.evaluate("e => e.closest('.setting-item').scrollIntoView({block: 'center'})")
        settings.screenshot(path=str(output / 'search-settings.png'))
        page.reload()
        expect(page, FRESH)
        switch.evaluate('e => e.click()')
        expect(page, everything)
        print('PASS the button and the settings page switch each other; adding all skips hidden videos; Home is separate')

        page.goto('https://www.youtube.com/results?search_query=only-saved')
        button.wait_for(state='visible', timeout=15000)
        button.click()
        expect(page, [])
        page.wait_for_timeout(1500)
        button.click()
        expect(page, SAVED)
        print('PASS the button stays reachable when every result is hidden')

        page.goto('https://www.youtube.com/results?search_query=a')
        page.wait_for_function("document.querySelectorAll('.ywh-watch-later-badge').length === 2", timeout=15000, polling=100)
        page.evaluate("window.toastText = 'エラーが発生しました。'")
        add = page.locator('ytd-video-renderer').first.locator('.ywh-search-watch-later-card')
        add.click()
        page.wait_for_function("document.querySelector('.ywh-search-watch-later-card').textContent === '追加できませんでした。再試行'", timeout=8000, polling=50)
        assert add.is_enabled() and page.locator('.ywh-watch-later-badge').count() == 2
        page.evaluate("window.toastText = '「後で見る」に保存しました'")
        add.click()
        page.wait_for_function("document.querySelector('.ywh-search-watch-later-card').textContent === '後で見るに追加済み'", timeout=8000, polling=50)
        page.wait_for_function("document.querySelectorAll('.ywh-watch-later-badge').length === 3", timeout=8000, polling=50)
        print('PASS a save that YouTube rejects is not marked as added and can be retried')

        page.on('dialog', lambda dialog: dialog.accept())
        page.goto('https://www.youtube.com/results?search_query=two-new')
        add_every = page.locator('#yt-watched-hider-watch-later')
        page.wait_for_function("document.querySelector('#yt-watched-hider-watch-later .ywh-action__count')?.textContent === '2'", timeout=15000, polling=100)
        page.wait_for_timeout(1500)
        page.evaluate("window.toasts = [['エラーが発生しました。', 2500], ['「後で見る」に保存しました', 500]]")
        add_every.click()
        page.wait_for_function("document.querySelector('#yt-watched-hider-watch-later').textContent.includes('完了')", timeout=15000, polling=50)
        assert '1件追加' in add_every.inner_text() and '1件失敗' in add_every.inner_text(), add_every.inner_text()
        page.wait_for_function("document.querySelectorAll('.ywh-watch-later-badge').length === 1", timeout=8000, polling=50)
        assert page.locator('ytd-video-renderer').nth(1).locator('.ywh-watch-later-badge').count() == 1
        print('PASS a late failure belongs to its own video, not to the next one')

        page.goto('https://www.youtube.com/results?search_query=two-new')
        page.wait_for_function("document.querySelectorAll('.ywh-watch-later-badge').length === 1", timeout=15000, polling=100)
        add = page.locator('ytd-video-renderer').first.locator('.ywh-search-watch-later-card')
        page.evaluate("window.toasts = [['「音楽 後で見る」に保存しました', 300]]")
        add.click()
        page.wait_for_timeout(1500)
        for other in ['「後で見る候補」に保存しました', '「映画を後で見る」に保存しました', 'Saved to Music Watch Later', '通知をオンにしました']:
            page.evaluate("text => { document.querySelector('snackbar-container').textContent = text; }", other)
            page.wait_for_timeout(200)
        page.wait_for_timeout(2500)
        assert add.inner_text() == '追加中…', add.inner_text()
        page.evaluate("document.querySelector('snackbar-container').textContent = 'エラーが発生しました。'")
        page.wait_for_function("document.querySelector('.ywh-search-watch-later-card').textContent === '追加できませんでした。再試行'", timeout=3000, polling=50)
        page.evaluate("window.toasts = [['', 300]]")
        add.click()
        page.wait_for_function("document.querySelector('.ywh-search-watch-later-card').textContent === 'YouTubeの返事なし。再試行'", timeout=35000, polling=50)
        assert page.locator('.ywh-watch-later-badge').count() == 1
        page.evaluate("window.toasts = [['保存済みです', 300]]")
        add.click()
        page.wait_for_function("document.querySelector('.ywh-search-watch-later-card').textContent === '後で見るに追加済み'", timeout=12000, polling=50)
        page.goto('https://www.youtube.com/results?search_query=two-more')
        page.wait_for_function("document.querySelectorAll('.ywh-search-watch-later-card').length === 2", timeout=15000, polling=100)
        page.wait_for_timeout(1500)
        page.evaluate("window.toasts = [['「後で見る」に保存しました', 4000], ['エラーが発生しました。', 300]]")
        both = page.locator('.ywh-search-watch-later-card')
        both.nth(0).click()
        page.wait_for_timeout(1000)
        both.nth(1).click()
        assert both.nth(1).inner_text() == '追加中…', both.nth(1).inner_text()
        page.wait_for_function('''() => [...document.querySelectorAll('.ywh-search-watch-later-card')].map(b => b.textContent).join() ===
          '後で見るに追加済み,追加できませんでした。再試行' ''', timeout=12000, polling=50)
        print('PASS a second button pressed while the first waits is saved in turn')
        print('PASS toasts of other saves are ignored, silence is not success, and unknown wording is accepted')
        page.goto('https://www.youtube.com/results?search_query=only-saved')
        button.wait_for(state='visible', timeout=15000)

        button.click()
        expect(page, [])
        settings.locator('#enableToggle').evaluate('e => e.click()')
        expect(page, SAVED)
        assert button.count() == 0
        settings.locator('#enableToggle').evaluate('e => e.click()')
        expect(page, [])
        settings.locator('#showWatchLaterBadge').evaluate('e => e.click()')
        expect(page, SAVED)
        assert button.count() == 0 and switch.is_disabled()
        assert not errors, errors
        print('PASS turning off the extension or the badges shows them again')
    finally:
        context.close()
