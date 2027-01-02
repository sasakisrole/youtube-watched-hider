"""Scan and remove Watch Later videos through the real extension on stand-in YouTube pages.

No YouTube traffic: every request is answered here. Run:
  python3 tests/verify_watch_later_batch_browser.py --output <dir for screenshots>
"""
import argparse
import json
import tempfile
from pathlib import Path

from playwright.sync_api import expect, sync_playwright

parser = argparse.ArgumentParser()
parser.add_argument('--output', required=True)
args = parser.parse_args()
root = Path(__file__).resolve().parents[1]
output = Path(args.output).resolve()
output.mkdir(parents=True, exist_ok=True)

WATCHED = ['watched0001', 'watched0002', 'watched0003']
saved = [*WATCHED, 'fresh000001']
removals = []


def config(account):
    values = {'LOGGED_IN': True, 'SESSION_INDEX': '0', 'INNERTUBE_CLIENT_VERSION': 'test', 'INNERTUBE_API_KEY': 'test', **account}
    return '<script>ytcfg = {set() {}}; ytcfg.set(' + json.dumps(values) + ')</script>'


account = {'DATASYNC_ID': 'Alice||'}


def handle(route):
    request = route.request
    url = request.url
    if url.startswith('chrome-extension:'):
        return route.continue_()
    if '/browse/edit_playlist' in url:
        set_id = request.post_data_json['actions'][0]['setVideoId']
        removals.append(set_id)
        saved.remove(set_id.removeprefix('set-'))
        return route.fulfill(content_type='application/json', body='{"status":"STATUS_SUCCEEDED"}')
    rows = [{'playlistVideoRenderer': {'videoId': v, 'setVideoId': 'set-' + v, 'title': {'runs': [{'text': v}]}}} for v in saved]
    data = {'playlistVideoListRenderer': {'contents': rows}}
    if 'list=WL' in url:
        return route.fulfill(content_type='text/html; charset=utf-8', body='<html><head>' + config(account)
                             + '</head><body><script>var ytInitialData = ' + json.dumps(data) + ';</script></body></html>')
    if '/youtubei/v1/browse' in url:
        return route.fulfill(content_type='application/json', body=json.dumps(data))
    if url.rstrip('/') == 'https://www.youtube.com':
        return route.fulfill(content_type='text/html; charset=utf-8', body='<!doctype html><html><head><title>YouTube</title>'
                             + config(account) + '</head><body></body></html>')
    return route.abort()


with sync_playwright() as pw, tempfile.TemporaryDirectory(ignore_cleanup_errors=True) as profile:
    context = pw.chromium.launch_persistent_context(
        profile, headless=True, channel='chromium', viewport={'width': 1100, 'height': 800}, locale='ja-JP',
        args=[f'--disable-extensions-except={root}', f'--load-extension={root}', '--lang=ja', '--mute-audio'])
    try:
        context.route('**/*', handle)
        context.add_cookies([{'name': 'SAPISID', 'value': 'test', 'domain': '.youtube.com', 'path': '/', 'secure': True}])
        worker = context.service_workers[0] if context.service_workers else context.wait_for_event('serviceworker')
        extension = worker.url.split('/')[2]
        youtube = context.new_page()
        youtube.goto('https://www.youtube.com/')
        page = context.new_page()
        page.on('dialog', lambda dialog: dialog.accept())
        page.goto(f'chrome-extension://{extension}/history.html')
        for video_id in WATCHED:
            worker.evaluate("id => sendToOffscreenDb('DB_ADD_WATCHED', { videoId: id, title: id, channel: '' })", video_id)

        def remove(count):
            page.locator('#scanWatchLater').click()
            expect(page.locator('#bulkRemoveWatchLater')).to_be_enabled(timeout=20000)
            page.locator('#bulkRemoveWatchLater').click()
            page.locator('#wlPanelLimit').fill(str(count))
            page.locator('#wlPanelRun').click()
            expect(page.locator('#wlPanel')).to_be_hidden(timeout=20000)
            page.wait_for_timeout(800)
            return page.locator('body').inner_text()

        text = remove(2)
        page.screenshot(path=str(output / 'removed.png'))
        assert removals == ['set-watched0001', 'set-watched0002'], (removals, text[:600])
        assert '2件' in text and '0件を削除しました' not in text, text[:600]
        print('PASS a page exposing only DATASYNC_ID removes the two confirmed videos')

        account.clear()
        youtube.reload()
        text = remove(1)
        page.screenshot(path=str(output / 'refused.png'))
        assert len(removals) == 2, removals
        assert '同じアカウントか確認できないため中止しました' in text and '0件を削除しました' not in text, text[:600]
        print('PASS without an account key nothing is removed and the reason is shown')
    finally:
        context.close()
