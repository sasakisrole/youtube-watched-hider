const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const read = name => fs.readFileSync(path.join(__dirname, '..', name), 'utf8');
const plain = value => JSON.parse(JSON.stringify(value));
let passed = 0, failed = 0;
async function test(name, body) {
  try { await body(); passed++; console.log('PASS ' + name); }
  catch (error) { failed++; console.error('FAIL ' + name + ': ' + error.stack); }
}
const tick = async () => { for (let i = 0; i < 20; i++) await Promise.resolve(); };
function scaffold(name, end, expose) {
  const src = read('tests/' + name);
  const scope = { require, __dirname, structuredClone, console, process: { argv: [] } };
  vm.runInNewContext(src.slice(0, src.indexOf(end)) + '\nglobalThis.factory = ' + expose, scope);
  return scope.factory;
}
const history = scaffold('verify_history_reload_delete.js', '\nlet passed = 0, failed = 0;', 'setup');
const popup = scaffold('verify_popup_history_load.js', "\nfor(const kind of", 'boot');
function installReader(scope, result, mode = 'success') {
  scope.CreditTarget = require('../credit_target.js');
  scope.WatchedDB = { exportAll: () => mode === 'exception'
    ? Promise.reject(new Error('direct DB failure')) : Promise.resolve(result) };
  scope.chrome.storage = { local: { get: (_, cb) => cb({ likedSyncMeta: null, nonRoleNames: {} }) } };
  scope.chrome.runtime.getManifest = () => ({ version: '1.60.96' });
  scope.setTimeout ||= setTimeout;
  scope.clearTimeout ||= clearTimeout;
  vm.runInNewContext(read('extension_history_reader.js'), scope);
}
function enrich() {
  const scope = { window: {}, console, document: { getElementById: () => null } };
  vm.runInNewContext(read('enrich_credits.js'), scope);
  let requests = 0, response;
  scope.chrome = { runtime: { sendMessage(message, cb) {
    assert.equal(message.type, 'EXPORT_DATA');
    assert.equal(message.source, 'enrich-credits');
    requests++; cb(response);
  } } };
  return { scope, controller: scope.window.EnrichCredits.create({}),
    requests: () => requests, respond: data => { response = data; } };
}
(async () => {
  await test('REQ-1 history renders direct rows without EXPORT_DATA', async () => {
    const h = history(); const before = h.state.exportCalls;
    installReader(h.scope, { schemaVersion: 2, watchedVideos: [{ videoId: 'direct', watchedAt: 42 }] });
    h.api.loadData(); await tick();
    assert.equal(h.state.exportCalls, before);
    assert.equal(h.api.records()[0].videoId, 'direct');
    assert.ok(h.content.children.some(row => row.videoId === 'direct'));
  });
  for (const mode of ['missing', 'exception']) for (const error of [false, true]) {
    await test(`REQ-2 history ${mode} fallback, DB error=${error}`, async () => {
      const h = history(); const before = h.state.exportCalls;
      if (mode !== 'missing') installReader(h.scope, null, mode);
      h.api.loadData(); await tick();
      assert.equal(h.state.exportCalls, before + 1);
      const request = h.state.exports.shift();
      request.callback(error ? { __error: true, message: 'fallback failure' } : request.snapshot);
      if (error) {
        assert.equal(h.api.records().length, 0);
        assert.ok(h.content.children.some(row => row.textContent.includes('fallback failure')));
      } else h.assertView();
    });
  }
  await test('REQ-1 history late direct response respects newer generation', async () => {
    const h = history(); let resolve;
    h.scope.ExtensionHistoryReader = { readEnvelope: () => new Promise(r => { resolve = r; }) };
    h.api.loadData(); const old = resolve;
    h.api.loadData(); resolve({ schemaVersion: 2, watchedVideos: [{ videoId: 'new', watchedAt: 2 }] }); await tick();
    old({ schemaVersion: 2, watchedVideos: [{ videoId: 'old', watchedAt: 1 }] }); await tick();
    assert.equal(h.api.records()[0].videoId, 'new');
  });
  await test('REQ-1 direct response after delete/undo revision is reloaded', async () => {
    const h = history(); const snapshots = [];
    h.scope.ExtensionHistoryReader = { readEnvelope: () => new Promise(resolve => snapshots.push(resolve)) };
    h.api.loadData();
    const entry = h.removeAt(0); h.api.restoreDelete(entry);
    snapshots.shift()({ schemaVersion: 2, watchedVideos: [{ videoId: 'stale', watchedAt: 1 }] }); await tick();
    assert.ok(snapshots.length > 0);
    assert.ok(!h.api.records().some(row => row.videoId === 'stale'));
  });
  await test('REQ-1 history retains 5s timeout and ignores late direct result', async () => {
    const h = history(); let resolve;
    h.scope.ExtensionHistoryReader = { readEnvelope: () => new Promise(r => { resolve = r; }) };
    h.api.loadData();
    const timer = [...h.state.timers.values()].find(t => t.delay === 5000); timer.fn();
    resolve({ schemaVersion: 2, watchedVideos: [{ videoId: 'late' }] }); await tick();
    assert.equal(h.api.records().length, 0);
    assert.ok(h.content.children.some(row => row.className === 'empty'));
  });
  await test('REQ-3 popup renders direct rows without EXPORT_DATA', async () => {
    const h = popup(); let calls = 0;
    h.context.chrome.runtime.sendMessage = () => { calls++; };
    installReader(h.context, { schemaVersion: 2, watchedVideos: [{ videoId: 'direct', watchedAt: 42 }] });
    h.run('loadHistory()'); await tick();
    assert.equal(calls, 0); assert.equal(h.run('allHistoryData[0].videoId'), 'direct');
    assert.ok(h.list.children.length > 0);
  });
  for (const mode of ['missing', 'exception']) for (const error of [false, true]) {
    await test(`REQ-3 popup ${mode} fallback, DB error=${error}`, async () => {
      const h = popup(); if (mode !== 'missing') installReader(h.context, null, mode);
      let calls = 0; const send = h.context.chrome.runtime.sendMessage;
      h.context.chrome.runtime.sendMessage = (...args) => { calls++; send(...args); };
      h.run('loadHistory()'); await tick(); assert.equal(calls, 1);
      h.respond(error ? { __error: true, message: 'fallback failure' } : { schemaVersion: 2, watchedVideos: [{ videoId: 'fallback', watchedAt: 1 }] });
      assert.equal(h.run('historyLoadFailed'), error);
      if (error) assert.equal(h.list.children[0].textContent, 'popupDynamicHistoryLoadFailed');
      else assert.equal(h.run('allHistoryData[0].videoId'), 'fallback');
    });
  }
  await test('REQ-3 enrich returns direct records without EXPORT_DATA', async () => {
    const h = enrich(); installReader(h.scope, { schemaVersion: 2, watchedVideos: [{ videoId: 'direct' }] });
    assert.equal((await h.controller.fetchFreshRecords())[0].videoId, 'direct');
    assert.equal(h.requests(), 0);
  });
  for (const mode of ['missing', 'exception']) for (const error of [false, true]) {
    await test(`REQ-3 enrich ${mode} fallback, DB error=${error}`, async () => {
      const h = enrich(); if (mode !== 'missing') installReader(h.scope, null, mode);
      h.respond(error ? { __error: true, message: 'fallback failure' } : { schemaVersion: 2, watchedVideos: [{ videoId: 'fallback' }] });
      if (error) await assert.rejects(h.controller.fetchFreshRecords(), /fallback failure/);
      else assert.equal((await h.controller.fetchFreshRecords())[0].videoId, 'fallback');
      assert.equal(h.requests(), 1);
    });
  }
  await test('REQ-4 actual direct envelope matches background/offscreen export', async () => {
    const scope = { chrome: { runtime: { getManifest: () => ({ version: '1.60.96' }) } }, setTimeout, clearTimeout };
    vm.runInNewContext(read('db.js'), scope);
    scope.CreditTarget = require('../credit_target.js');
    const meta = { likedSyncMeta: { accountId: 'account', count: 1 },
      nonRoleNames: { '  Alice  ': {name: ' Alice ', kind: 'performer'}, Label: {name: 'Label', kind: 'label'}, invalid: {name: 'invalid', kind: 'invalid'}, empty: null } };
    const watched = [{ videoId: 'watched' }], liked = [{ videoId: 'liked' }];
    let closed = false;
    const db = { close: () => { closed = true; }, transaction(stores, mode) {
      assert.equal(mode, 'readonly');
      const tx = { objectStore: name => {
        assert.ok(['watchedVideos', 'likedVideos'].includes(name));
        return { getAll() { const req = {}; queueMicrotask(() => {
          req.result = name === 'watchedVideos' ? watched : liked; req.onsuccess();
        }); return req; } };
      } };
      setImmediate(() => tx.oncomplete()); return tx;
    } };
    scope.indexedDB = { open() { const req = {}; queueMicrotask(() => req.onsuccess({ target: { result: db } })); return req; } };
    scope.chrome.storage = { local: { get: (_, cb) => cb(meta) } };
    scope.storageLocalGet = async () => meta;
    scope.sendToOffscreenDb = (type, opts) => {
      assert.equal(type, 'EXPORT_DATA'); return scope.WatchedDB.exportAll(opts);
    };
    const bg = read('background.js');
    vm.runInNewContext(bg.slice(bg.indexOf('async function exportDataEnvelope('), bg.indexOf('// バックアップはダウンロード')), scope);
    vm.runInNewContext(read('extension_history_reader.js'), scope);
    const direct = plain(await scope.ExtensionHistoryReader.readEnvelope('enrich-credits'));
    const message = plain(await scope.exportDataEnvelope('enrich-credits'));
    assert.deepEqual(Object.keys(direct).sort(), Object.keys(message).sort());
    assert.ok(!Number.isNaN(Date.parse(direct.exportedAt)));
    direct.exportedAt = message.exportedAt;
    assert.deepEqual(direct, message);
    assert.deepEqual(direct.nonRoleNames, plain(scope.CreditTarget.normalizeNonRoleNames(meta.nonRoleNames)));
    assert.equal(Object.keys(direct.nonRoleNames).length, 2);
    db.onversionchange(); assert.equal(closed, true);
  });
  await test('direct storage failure and stalled DB reject for fallback', async () => {
    const scope = { chrome: { runtime: {} } };
    installReader(scope, {});
    scope.chrome.storage.local.get = (_, cb) => { scope.chrome.runtime.lastError = { message: 'storage failed' }; cb(); scope.chrome.runtime.lastError = null; };
    await assert.rejects(scope.ExtensionHistoryReader.readEnvelope(), /storage failed/);
    let timeout;
    scope.setTimeout = fn => { timeout = fn; return 1; }; scope.clearTimeout = () => {};
    scope.chrome.storage.local.get = () => {};
    const pending = scope.ExtensionHistoryReader.readEnvelope(); timeout();
    await assert.rejects(pending, /timed out/);
  });
  await test('page HTML loads DB and reader before all consumers', () => {
    for (const [page, consumer] of [['history.html', 'enrich_credits.js'], ['popup.html', 'popup.js']]) {
      const html = read(page);
      const order = ['credit_target.js', 'db.js', 'extension_history_reader.js', consumer].map(name => html.indexOf('src="' + name + '"'));
      assert.ok(order.every((n, i) => n >= 0 && (!i || n > order[i - 1])));
    }
  });
  console.log(JSON.stringify({ passed, failed })); process.exitCode = failed ? 1 : 0;
})();
