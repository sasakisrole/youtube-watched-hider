'use strict';
// Run with node tests/verify_profile_storage.js
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const Core = require('../watch_later_core.js');

function source(file, name) {
  const text = fs.readFileSync(path.join(__dirname, '..', file), 'utf8');
  const start = text.search(new RegExp('^(async )?function ' + name + '\\(', 'm'));
  assert(start >= 0);
  return text.slice(start, text.indexOf('\n}', start) + 2);
}
const panel = source('history.js', 'startWatchLaterBatch');
const batch = source('background.js', 'runWatchLaterBatch');
const rows = (...ids) => ids.map((videoId, i) => ({ videoId, title: '架空題' + i, setVideoId: 'entry-' + i }));
const account = { authUser: '0', accountKey: 'fiction-A' };
function plan(list) {
  return Core.buildRemovalPlan(list, Object.fromEntries(list.map(r => [r.videoId, true]))).candidates;
}

function confirmRows(list, limit) {
  const log = { status: {} };
  const port = { postMessage: m => { log.request = m; }, onMessage: { addListener() {} }, onDisconnect: { addListener() {} } };
  const scope = {
    armedWatchLaterBatch: { syncSessionId: 'initial', rows: plan(list) },
    wlPanelStatus: log.status, wlPanelDeleting: false, wlPanelRun: {}, wlPanelRunAll: {},
    wlPanelCancel: {}, bulkRemoveWatchLaterBtn: {}, removeOneWatchLaterBtn: {},
    confirm: message => { log.confirmed = message; return true; },
    beginMaintenance: () => true, showJobMessage() {}, setTimeout() {},
    chrome: { runtime: { connect: () => port } },
  };
  new Function(...Object.keys(scope), panel + '\nreturn startWatchLaterBatch;')(...Object.values(scope))(limit);
  return log;
}

async function execute(list, request, next = [], identity = account, initial = account) {
  const sends = [];
  const snapshot = (syncSessionId, entries, who) => ({
    syncSessionId, ...who, scannedAt: Date.now(), candidates: plan(entries),
  });
  const run = new Function('Core', 'initial', 'next', 'sendWatchLaterRemoval', `
    const globalThis = { WatchLaterCore: Core };
    let lastWatchLaterScan = initial;
    async function scanWatchLater() {
      lastWatchLaterScan = next;
      return { success: true, syncSessionId: next.syncSessionId, drift: Core.compareSetVideoIds(initial.candidates, next.candidates) };
    }
    ${batch}
    return runWatchLaterBatch;
  `)(Core, snapshot('initial', list, initial), snapshot('fresh', next, identity),
    async (scan, row) => { sends.push(row.videoId); return { ok: true }; });
  const result = request && await run(request);
  return { sends, result };
}
const direct = (list, limit) => ({ syncSessionId: 'initial', videoIds: list.map(r => r.videoId), limit });

const cases = {
  async 'integerLimit'() {
    const list = rows('a', 'b', 'c', 'd');
    for (const limit of ['1.5', '0.5', '4.5', '', 'bad']) {
      const ui = confirmRows(list, limit);
      assert.deepEqual((await execute(list, ui.request)).sends, []);
      assert(!ui.confirmed && ui.status.textContent);
    }
    for (const n of [1.5, NaN, Infinity, 0, null]) assert.deepEqual((await execute(list, direct(list, n))).sends, []);
    for (const n of [1, 2, 4]) {
      const ui = confirmRows(list, String(n));
      assert(ui.confirmed && ui.status.textContent === '削除中…');
      assert.deepEqual((await execute(list, ui.request)).sends, direct(list).videoIds.slice(0, n));
    }
  },
  async 'confirmedPrefix'() {
    const list = rows('a', 'a', 'b', 'c');
    for (const n of [1, 2, 3, 4]) {
      const ui = confirmRows(list, n);
      const expected = ['b', 'c'].slice(0, Math.max(0, n - 2));
      assert.deepEqual((await execute(list, ui.request)).sends, expected);
      assert.deepEqual(ui.request.videoIds, direct(list).videoIds.slice(0, n));
      assert.deepEqual((await execute(list, direct(list, n))).sends, expected);
    }
  },
  async 'pinnedAccount'() {
    const ids = Array.from({ length: Core.BATCH_CHUNK }, (_, i) => 'item-' + i);
    const dup = rows(...ids, 'x', 'x');
    const unique = rows(...ids, 'x');
    for (const who of [{ ...account, accountKey: 'fiction-B' }, { ...account, authUser: '1' }, { ...account, accountKey: '' }]) {
      for (const list of [dup, unique]) {
        const h = await execute(list, direct(list), [list[10]], who);
        assert.deepEqual(h.sends, ids);
        assert.equal(h.result.stopped, 'sync-session-changed');
      }
    }
    assert.deepEqual((await execute(dup, direct(dup), [dup[10]])).sends, ids);
    assert.deepEqual((await execute(unique, direct(unique), [unique[10]])).sends, [...ids, 'x']);
    assert.deepEqual((await execute(unique, direct(unique), rows('x'))).sends, ids);
    assert.deepEqual((await execute(unique, direct(unique), [], account, { ...account, accountKey: '' })).sends, []);
  },
  async 'incompleteDuplicate'() {
    for (const missing of [0, 1]) {
      const list = rows('a', 'a', 'b');
      list[missing].setVideoId = '';
      assert.deepEqual((await execute(list, confirmRows(list, 2).request)).sends, ['b']);
      const separate = rows('a', 'c', 'b');
      separate[missing].setVideoId = '';
      assert.deepEqual((await execute(separate, confirmRows(separate, 2).request)).sends, [missing ? 'a' : 'c', 'b']);
    }
  },
};

(async () => {
  for (const [name, test] of Object.entries(cases)) {
    try { await test(); console.log('PASS', name); }
    catch (e) { console.error('FAIL', name, e.message); process.exitCode = 1; }
  }
  if (process.argv.includes('--watch-only')) return;
  for (const file of ['credit_db_updates.js', 'official_profile_updates.js']) {
    const child = spawnSync(process.execPath, [path.join(__dirname, file)], { stdio: 'inherit' });
    if (child.status !== 0) process.exitCode = 1;
  }
})();
