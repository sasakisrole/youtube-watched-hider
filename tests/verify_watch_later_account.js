// Runs the real account lookup, removal and batch code against the config shape seen
// on live YouTube pages (2027-01): SESSION_INDEX and DATASYNC_ID only.
// Run: node tests/verify_watch_later_account.js
const fs = require('fs');
const path = require('path');
const assert = require('assert');
const root = path.join(__dirname, '..');
const read = (name) => fs.readFileSync(path.join(root, name), 'utf8').replace(/\r\n/g, '\n');
const content = read('content.js');
const background = read('background.js');
const Core = require('../watch_later_core.js');

// Top-level functions in both files close with a brace at their own indentation.
function fn(name, src) {
  const match = src.match(new RegExp('^( *)(?:async )?function ' + name + '\\([\\s\\S]*?\\n\\1\\}$', 'm'));
  if (!match) throw new Error('function not found: ' + name);
  return match[0];
}

const getContext = new Function('document', fn('getYouTubeSyncContext', content) + '\nreturn getYouTubeSyncContext;')({});
const page = (config) => `<script>ytcfg.set(${JSON.stringify({ LOGGED_IN: true, SESSION_INDEX: '0', ...config })});</script>`;
const live = (id) => page({ DATASYNC_ID: id });

async function runBatch(startHtml, htmlAtDelete) {
  const start = getContext(startHtml);
  const rows = [1, 2].map(n => ({ videoId: 'v' + n, setVideoId: 's' + n, title: 't' + n, channel: '' }));
  const edits = [];
  const scan = { syncSessionId: 'session', tabId: 1, authUser: start.authUser, accountKey: start.accountId,
    scannedAt: Date.now(), rows, candidates: rows, innertube: {} };
  const sendToTab = async (message) => {
    if (message.type === 'GET_YOUTUBE_SYNC_CONTEXT') return getContext(htmlAtDelete);
    edits.push(message.body.actions[0].setVideoId);
    return { success: true, data: { status: 'STATUS_SUCCEEDED' } };
  };
  const run = new Function('globalThis', 'lastWatchLaterScan', 'sendToYouTubeTab', 'scanWatchLater', 'updateWatchLaterBadgeCache',
    fn('sendWatchLaterRemoval', background) + '\n' + fn('runWatchLaterBatch', background) + '\nreturn runWatchLaterBatch;')(
    { WatchLaterCore: Core }, scan, sendToTab, async () => ({ success: true, counts: {}, drift: null }), async () => {});
  const result = await run({ syncSessionId: 'session', videoIds: ['v1', 'v2'], limit: 2 });
  return { result, edits };
}

const finish = new Function('chrome', fn('backgroundMessage', background) + '\n' + fn('describeWatchLaterJobStop', background)
  + '\n' + fn('finishWatchLaterJob', background) + '\nreturn finishWatchLaterJob;')(undefined);

const cases = {
  'a page exposing only DATASYNC_ID can remove the confirmed videos': async () => {
    const { result, edits } = await runBatch(live('user-a||'), live('user-a||'));
    assert.strictEqual(result.success, true, 'stopped before starting: ' + result.reason);
    assert.deepStrictEqual(edits, ['s1', 's2']);
  },
  'an account switch before removal sends nothing': async () => {
    const { result, edits } = await runBatch(live('user-a||'), live('user-b||'));
    assert.strictEqual(result.stopped, 'sync-session-changed');
    assert.deepStrictEqual(edits, []);
  },
  'an account key that disappears before removal sends nothing': async () => {
    const { result, edits } = await runBatch(live('user-a||'), page({}));
    assert.strictEqual(result.stopped, 'sync-session-changed');
    assert.deepStrictEqual(edits, []);
  },
  'a page without any account key still refuses to start': async () => {
    const { result, edits } = await runBatch(page({}), page({}));
    assert.strictEqual(result.reason, 'account-unavailable');
    assert.deepStrictEqual(edits, []);
  },
  'the older account keys keep priority': async () => {
    assert.strictEqual(getContext(page({ DATASYNC_ID: 'd', DELEGATED_SESSION_ID: 'b', LOGGED_IN_USER_ACCOUNT_ID: 'a' })).accountId, 'a');
    assert.strictEqual(getContext(page({ DATASYNC_ID: 'd', DELEGATED_SESSION_ID: 'b' })).accountId, 'b');
  },
  'a batch that cannot start shows its reason instead of a removed count': async () => {
    for (const reason of ['account-unavailable', 'stale-scan', 'invalid-limit', 'no-targets']) {
      const message = finish({ success: false, reason }, 'error').message;
      assert(message && !message.includes('0件を削除しました') && !message.includes(reason), reason + ': ' + message);
    }
    assert(finish({ success: true, removed: [{}], total: 1 }, 'done').message.includes('1件を削除しました'));
  },
};

(async () => {
  let failed = 0;
  for (const [name, run] of Object.entries(cases)) {
    try { await run(); console.log('  PASS ' + name); }
    catch (error) { failed++; console.log('  FAIL ' + name + '\n       ' + error.message); }
  }
  console.log(`\n${Object.keys(cases).length - failed} passed, ${failed} failed`);
  process.exit(failed ? 1 : 0);
})();
