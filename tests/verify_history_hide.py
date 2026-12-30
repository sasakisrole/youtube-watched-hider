"""Load the real extension on a stand-in watch history page and use its "Hide watched" button.

No YouTube traffic: every request is answered here. Run:
  python3 tests/verify_history_hide.py --output <dir for screenshots>
"""
import argparse
import tempfile
from pathlib import Path

from playwright.sync_api import sync_playwright

parser = argparse.ArgumentParser()
parser.add_argument('--output', required=True)
args = parser.parse_args()
root = Path(__file__).resolve().parents[1]
output = Path(args.output).resolve()
output.mkdir(parents=True, exist_ok=True)


def card(video_id, percent):
    return (f'<ytd-video-renderer><a href="/watch?v={video_id}">{video_id}</a>'
            f'<ytd-thumbnail-overlay-resume-playback-renderer><div id="progress" style="width:{percent}%"></div>'
            '</ytd-thumbnail-overlay-resume-playback-renderer></ytd-video-renderer>')


def body(subtype, cards):
    return ('<!doctype html><html><head><title>YouTube</title><style>body{margin:24px;font-family:Arial}'
            'ytd-section-list-renderer{display:flex;flex-direction:column}#contents{display:block}'
            'ytd-video-renderer{display:block;padding:16px;border-bottom:1px solid #ddd}#progress{height:4px;background:red}</style></head>'
            f'<body><ytd-browse page-subtype="{subtype}"><div id="primary"><ytd-section-list-renderer>'
            '<div id="header-container"><h1>History</h1></div><div id="contents"><ytd-item-section-renderer>'
            '<div id="header"><div id="title">Today</div></div><div id="contents">' + cards +
            '</div></ytd-item-section-renderer></div></ytd-section-list-renderer></div></ytd-browse></body></html>')


def handle(route):
    url = route.request.url
    if url.startswith('chrome-extension:'):
        return route.continue_()
    if '/feed/history' in url:
        return route.fulfill(content_type='text/html; charset=utf-8',
                             body=body('history', card('finished001', 100) + card('partway0001', 30)))
    if url.rstrip('/') == 'https://www.youtube.com':
        return route.fulfill(content_type='text/html; charset=utf-8', body=body('home', card('finished001', 0) + card('partway0001', 0)))
    return route.abort()


with sync_playwright() as pw, tempfile.TemporaryDirectory(ignore_cleanup_errors=True) as profile:
    context = pw.chromium.launch_persistent_context(
        profile, headless=True, channel='chromium', viewport={'width': 900, 'height': 600}, locale='ja-JP',
        args=[f'--disable-extensions-except={root}', f'--load-extension={root}', '--lang=ja'])
    try:
        context.route('**/*', handle)
        worker = context.service_workers[0] if context.service_workers else context.wait_for_event('serviceworker')
        extension = worker.url.split('/')[2]

        def expect(page, count):
            page.wait_for_function(
                "n => [...document.querySelectorAll('ytd-video-renderer')].filter(e => e.offsetParent).length === n",
                arg=count, timeout=8000, polling=100)

        early = context.new_page()
        early.goto('https://www.youtube.com/')
        expect(early, 2)
        page = context.new_page()
        page.goto('https://www.youtube.com/feed/history')
        button = page.locator('#yt-watched-hider-history-hide')
        button.wait_for(state='visible', timeout=8000)
        page.locator('[data-history-state="completed"]').wait_for(state='attached', timeout=8000)
        expect(page, 2)
        expect(early, 1)
        assert button.inner_text() == '視聴済みを隠す：オフ'
        page.screenshot(path=str(output / 'history-off.png'))
        home = context.new_page()
        home.goto('https://www.youtube.com/')
        expect(home, 1)
        assert home.locator('#yt-watched-hider-history-hide').count() == 0
        print('PASS history shows finished videos by default, still records them, and Home still hides them')

        errors = []
        settings = context.new_page()
        settings.on('pageerror', lambda e: errors.append(str(e)))
        settings.set_viewport_size({'width': 1200, 'height': 900})
        settings.goto(f'chrome-extension://{extension}/popup.html?view=settings')
        switch = settings.locator('#hideOnHistory')
        assert not switch.is_checked()
        button.click()
        expect(page, 1)
        assert button.inner_text() == '視聴済みを隠す：オン' and button.get_attribute('aria-checked') == 'true'
        settings.wait_for_function("document.getElementById('hideOnHistory').checked", polling=100)
        page.mouse.move(0, 0)
        page.wait_for_timeout(300)
        page.screenshot(path=str(output / 'history-on.png'))
        switch.evaluate("e => e.closest('.setting-item').scrollIntoView({block: 'center'})")
        settings.screenshot(path=str(output / 'history-settings.png'))
        page.reload()
        expect(page, 1)
        switch.evaluate('e => e.click()')
        expect(page, 2)
        page.wait_for_function("document.querySelector('#yt-watched-hider-history-hide').textContent.includes('オフ')", polling=100)
        print('PASS the button and the settings page switch each other, and the choice survives a reload')

        button.click()
        expect(page, 1)
        page.evaluate("document.dispatchEvent(new Event('yt-navigate-start')); document.dispatchEvent(new Event('yt-navigate-finish'))")
        page.wait_for_timeout(1500)
        expect(page, 1)
        page.evaluate('''() => {
          const row = document.querySelector('[data-history-state="completed"]');
          for (const a of row.querySelectorAll('a')) a.href = '/watch?v=another0001';
          for (const e of row.querySelectorAll('[style*="100%"]')) e.style.width = '20%';
        }''')
        expect(page, 2)
        print('PASS rows YouTube keeps stay hidden after coming back, and a reused row shows its new video')

        page.reload()
        expect(page, 1)
        ask = "([op, extra]) => new Promise(r => chrome.runtime.sendMessage({type: 'DB_RPC', op, ...extra}, r))"
        settings.evaluate(ask, ['DB_ADD_WATCHED', {'videoId': 'partway0001', 'title': 'partway', 'source': 'self'}])
        expect(page, 0)
        leave = '''path => { document.dispatchEvent(new Event('yt-navigate-start')); history.pushState({}, '', path);
          document.dispatchEvent(new Event('yt-navigate-finish')); }'''
        page.evaluate(leave, '/feed/subscriptions')
        page.wait_for_timeout(1000)
        page.evaluate(leave, '/feed/history')
        page.wait_for_timeout(1500)
        expect(page, 0)
        page.evaluate('''() => { const row = document.querySelector('ytd-video-renderer:last-child').cloneNode(true);
          for (const key of Object.keys(row.dataset)) delete row.dataset[key];
          row.style.display = ''; document.querySelector('ytd-item-section-renderer > #contents').append(row); }''')
        page.wait_for_timeout(1000)
        expect(page, 0)
        page.evaluate("document.querySelector('ytd-video-renderer:last-child').remove()")
        remove = "id => new Promise(r => chrome.runtime.sendMessage({type: 'DELETE_VIDEO', videoId: id}, r))"
        settings.evaluate(remove, 'finished001')
        page.wait_for_timeout(500)
        page.evaluate(leave, '/feed/subscriptions')
        page.wait_for_timeout(1500)
        gone = settings.evaluate(ask, ['DB_GET_WATCH_HISTORY', {'videoId': 'finished001'}])
        assert gone == {'success': True, 'result': None}, gone
        print('PASS recorded but partly played rows stay hidden, and a deleted record does not come back from the kept page')
        settings.evaluate(remove, 'partway0001')
        settings.evaluate(ask, ['DB_ADD_WATCHED', {'videoId': 'finished001', 'title': 'finished', 'source': 'self'}])
        page.goto('https://www.youtube.com/feed/history')
        expect(page, 1)
        page.reload()
        expect(page, 1)
        settings.locator('#enableToggle').evaluate('e => e.click()')
        expect(page, 2)
        assert button.count() == 0
        assert not errors, errors
        print('PASS the button is not offered while hiding is off')
    finally:
        context.close()
