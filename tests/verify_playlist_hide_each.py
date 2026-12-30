"""Load the real extension on a stand-in playlist page and use the per-playlist switch.

No YouTube traffic: every request is answered here. Run:
  python3 tests/verify_playlist_hide_each.py --output <dir for screenshots>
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

ROW = ('<ytd-playlist-video-renderer><a href="/watch?v={id}&list=X">{title}</a>{bar}</ytd-playlist-video-renderer>')
BAR = ('<ytd-thumbnail-overlay-resume-playback-renderer><div id="progress" style="width:100%"></div>'
       '</ytd-thumbnail-overlay-resume-playback-renderer>')


def body(watched, total, prefix='video'):
    rows = ''.join(ROW.format(id=f'{prefix}{i:06d}', title=f'Song {i}', bar=BAR if i < watched else '') for i in range(total))
    return ('<!doctype html><html><head><title>(1) My list - YouTube</title><style>body{margin:24px;font-family:Arial}'
            'ytd-playlist-video-renderer{display:block;padding:16px;border-bottom:1px solid #ddd}</style></head><body>'
            '<ytd-playlist-video-list-renderer><div id="contents">' + rows +
            '</div></ytd-playlist-video-list-renderer></body></html>')


def handle(route):
    url = route.request.url
    if url.startswith('chrome-extension:'):
        return route.continue_()
    if '/playlist' in url:
        return route.fulfill(content_type='text/html; charset=utf-8', body=body(4, 4, 'other') if 'PLall' in url else body(3, 6))
    return route.abort()


with sync_playwright() as pw, tempfile.TemporaryDirectory(ignore_cleanup_errors=True) as profile:
    context = pw.chromium.launch_persistent_context(
        profile, headless=True, channel='chromium', viewport={'width': 900, 'height': 700}, locale='ja-JP',
        args=[f'--disable-extensions-except={root}', f'--load-extension={root}', '--lang=ja'])
    try:
        context.route('**/*', handle)
        worker = context.service_workers[0] if context.service_workers else context.wait_for_event('serviceworker')
        extension = worker.url.split('/')[2]

        def visible(page):
            return page.locator('ytd-playlist-video-renderer:visible').count()

        def expect(page, count):
            page.wait_for_function(
                "n => [...document.querySelectorAll('ytd-playlist-video-renderer')].filter(e => e.offsetParent).length === n",
                arg=count, timeout=8000, polling=100)  # background tabs get no animation frames

        def stored():
            return worker.evaluate("chrome.storage.local.get({playlistHide: {}}).then(s => s.playlistHide)")

        def open_list(list_id):
            page = context.new_page()
            page.goto('https://www.youtube.com/playlist?list=' + list_id)
            page.evaluate("document.dispatchEvent(new Event('yt-navigate-finish'))")
            page.locator('#yt-watched-hider-playlist-hide').wait_for(state='visible', timeout=8000)
            return page

        one = open_list('PLone')
        expect(one, 3)
        toggle = one.locator('#yt-watched-hider-playlist-hide')
        assert toggle.get_attribute('aria-checked') == 'true'
        bar = one.locator('#yt-watched-hider-channel-bulk-bar')
        assert bar.locator('button').count() == 3
        assert bar.evaluate('e => e.nextElementSibling === e.parentNode.querySelector("ytd-playlist-video-renderer")')
        one.screenshot(path=str(output / 'on.png'))
        toggle.click()
        expect(one, 6)
        assert stored() == {'PLone': {'hide': False, 'title': 'My list'}}, stored()
        one.screenshot(path=str(output / 'off.png'))
        print('PASS switch shows this playlist at once and remembers it')

        two = open_list('PLtwo')
        expect(two, 3)
        again = open_list('PLone')
        again.wait_for_timeout(1200)
        assert visible(again) == 6
        later = open_list('WL')
        later.wait_for_timeout(1200)
        assert visible(later) == 6
        assert later.locator('#yt-watched-hider-playlist-hide').get_attribute('aria-checked') == 'false'
        print('PASS other playlists keep the page setting; Watch Later starts off')

        every = open_list('PLall')
        expect(every, 0)
        assert every.locator('#yt-watched-hider-playlist-hide').is_visible()
        every.locator('#yt-watched-hider-playlist-hide').click()
        expect(every, 4)
        print('PASS switch stays reachable when every row is hidden')

        errors = []
        settings = context.new_page()
        settings.on('pageerror', lambda e: errors.append(str(e)))
        settings.goto(f'chrome-extension://{extension}/popup.html?view=settings')
        rows = settings.locator('.playlist-hide-row')
        settings.locator('#playlistHide_PLall').wait_for()
        assert rows.count() == 3
        # One icon per setting row and per listed playlist; the switch uses the drawing from the YouTube page.
        assert settings.locator('.settings-group .setting-text:not(:has(> .setting-icon)), .settings-card .setting-text:not(:has(> .setting-icon))').count() == 0
        assert settings.locator('.playlist-hide-row > .setting-icon').count() == 3
        drawn = "e => e.querySelector('path').getAttribute('d')"
        for on_page, in_settings in [('#yt-watched-hider-playlist-hide svg', '#playlistHideList > .setting-icon'),
                                     ('#yt-watched-hider-watch-later svg', '.setting-text:has(#showWatchLaterBadgeLabel) > .setting-icon')]:
            assert one.locator(on_page).evaluate(drawn) == settings.locator(in_settings).evaluate(drawn)
        # Samples look like the real button: same colors, size and text.
        assert settings.locator('.setting-sample:visible').count() == 8
        look = "e => { const s = getComputedStyle(e); return [e.innerText, s.backgroundColor, s.color, s.height, s.fontSize, s.borderRadius, ...['fill', 'stroke', 'strokeWidth', 'width'].map(k => getComputedStyle(e.querySelector('svg'))[k])]; }"
        sample = settings.locator('#playlistHideList .setting-sample > .ywh-action')
        assert settings.locator('.setting-sample .ywh-action__label:visible').evaluate_all(
            'es => es.filter(e => e.scrollWidth > e.clientWidth).map(e => e.textContent)') == []
        one.mouse.move(0, 0)  # the last click left the pointer on the button, which darkens it
        one.wait_for_timeout(400)
        assert sample.evaluate(look) == one.locator('#yt-watched-hider-playlist-hide').evaluate(look)
        assert [rows.nth(i).locator('input').is_checked() for i in range(3)] == [False] * 3
        settings.set_viewport_size({'width': 1200, 'height': 900})
        settings.locator('#hideOnPlaylist').evaluate("e => e.closest('.setting-item').scrollIntoView()")
        settings.screenshot(path=str(output / 'settings.png'))
        settings.screenshot(path=str(output / 'settings-full.png'), full_page=True)
        settings.set_viewport_size({'width': 1064, 'height': 900})
        for target in ['showSearchFilter', 'harvestModeToggle']:
            settings.locator('#' + target).evaluate("e => e.closest('.setting-item').scrollIntoView({block: 'center'})")
            settings.screenshot(path=str(output / f'sample-{target}.png'))
        settings.emulate_media(color_scheme='dark')
        settings.wait_for_timeout(400)  # the button fades to its new color
        settings.locator('#showWatchLaterBadge').evaluate("e => e.closest('.setting-item').scrollIntoView({block: 'center'})")
        assert settings.locator('#playlistHideList .setting-sample > .ywh-action').evaluate('e => getComputedStyle(e).backgroundColor') == 'rgb(39, 39, 39)'
        settings.screenshot(path=str(output / 'sample-dark.png'))
        settings.emulate_media(color_scheme='light')
        settings.locator('.playlist-hide-row', has_text='後で見る').or_(
            settings.locator('.playlist-hide-row', has_text='Watch Later')).locator('input').click()
        expect(later, 3)
        settings.locator('.playlist-hide-row:has(#playlistHide_PLone) input').click()
        expect(one, 3)
        assert 'PLone' not in stored() and stored()['WL']['hide'] is True
        assert rows.count() == 3
        settings.reload()
        settings.locator('#playlistHide_PLall').wait_for()
        assert rows.count() == 2
        assert not errors, errors
        print('PASS settings list switches open tabs and drops entries back at the default')

        settings.locator('#enableToggle').evaluate('e => e.click()')
        expect(two, 6)
        two.locator('#yt-watched-hider-playlist-hide').wait_for(state='hidden')
        print('PASS switch is not offered while hiding is off')
    finally:
        context.close()
