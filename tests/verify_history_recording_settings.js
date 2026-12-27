const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const source = fs.readFileSync(path.join(__dirname, '..', 'content.js'), 'utf8');
const start = source.indexOf('  async function scrapeHistoryPage(');
const end = source.indexOf('  // ---- History Harvest ----', start);
assert.ok(start >= 0 && end > start);
function harness(enabled, recordWhileOff, running = false) {
  const card = { dataset: {}, isConnected: true, remove() {} };
  let writes = 0, scans = 0;
  const scope = vm.createContext({ enabled, recordWhileOff, harvest: { running },
    document: { querySelectorAll() { scans++; return [card]; } },
    capturePageState: () => ({}), isPageStateCurrent: () => true, isHistoryPage: () => true,
    HISTORY_CARD_SELECTOR: 'card', HISTORY_STATE: { COMPLETED: 'completed', EXHAUSTED: 'exhausted' },
    getHistoryVideoLink: () => ({ href: 'video' }), getVideoIdFromHref: () => 'video',
    isHistoryCardCompleted: () => true, getHistorySectionDate: () => 1,
    getHistoryTitle: () => 'title', getHistoryChannel: () => 'channel',
    rememberWatched() {}, showImportToast() {}, getDurationFromCard: () => null, isPlaylistCard: () => false, console: { log() {}, error() {} },
    computeHistoryRetryOutcome: () => ({ retries: 1, exhausted: false }),
    DBClient: { checkMultiple: async () => ({}), importData: async () => { writes++; } },
  });
  vm.runInContext(source.slice(start, end), scope);
  return { scope, card, writes: () => writes, scans: () => scans };
}
(async () => {
  // All automatic entry points schedule this same function with no bypass option.
  assert.equal((source.match(/setTimeout\(scrapeHistoryPage, (?:300|500)\)/g) || []).length, 3);
  for (const route of ['initial load', 'SPA navigation', 'MutationObserver']) {
    for (const [enabled, recordWhileOff, expected] of [[false, false, 0], [false, true, 1], [true, false, 1], [true, true, 1]]) {
      const h = harness(enabled, recordWhileOff);
      await h.scope.scrapeHistoryPage();
      assert.equal(h.writes(), expected, `${route}: enabled=${enabled}, recordWhileOff=${recordWhileOff}`);
      if (!expected) { assert.equal(h.scans(), 0); assert.deepEqual(h.card.dataset, {}); }
    }
  }
  const pending = harness(true, false);
  pending.scope.DBClient.checkMultiple = async () => { pending.scope.enabled = false; return {}; };
  await pending.scope.scrapeHistoryPage();
  assert.equal(pending.writes(), 0, 'turning recording off during DB lookup prevents import');
  pending.scope.enabled = true;
  pending.scope.DBClient.checkMultiple = async () => ({});
  await pending.scope.scrapeHistoryPage();
  assert.equal(pending.writes(), 1, 'can retry after enabling recording');
  const manual = harness(false, false, true);
  await manual.scope.scrapeHistoryPage({ removeProcessed: true, manualHarvest: true });
  assert.equal(manual.writes(), 1, 'explicitly started Harvest remains available');
  const automatic = harness(false, false, true);
  await automatic.scope.scrapeHistoryPage();
  assert.equal(automatic.writes(), 0, 'running Harvest does not authorize observer imports');
  const stopped = harness(false, false, false);
  await stopped.scope.scrapeHistoryPage({ manualHarvest: true });
  assert.equal(stopped.writes(), 0, 'stopped Harvest cannot bypass settings');
  console.log('PASS automatic routes/settings, in-flight OFF/retry, explicit/running/stopped Harvest');
})().catch(error => { console.error(error); process.exitCode = 1; });
