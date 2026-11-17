const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
let passed = 0, failed = 0;
function boot(keys, error = false) {
  const requests = [];
  const db = { transaction(store, mode) {
    assert.equal(store, 'watchedVideos'); assert.equal(mode, 'readonly');
    return { objectStore: () => ({ getAllKeys(range, count) {
      requests.push({ range, count }); const req = {};
      queueMicrotask(() => {
        if (error) req.onerror({ target: { error: new Error('bulk read failed') } });
        else {
          req.result = keys.filter(key => !range || key > range.lower).slice(0, count);
          req.onsuccess();
        }
      }); return req;
    } }) };
  } };
  const scope = { setTimeout, clearTimeout, IDBKeyRange: { lowerBound: (lower, open) => {
    assert.equal(open, true); return { lower };
  } }, indexedDB: { open() { const req = {}; queueMicrotask(() => req.onsuccess({ target: { result: db } })); return req; } } };
  vm.runInNewContext(fs.readFileSync(path.join(__dirname, '..', 'db.js'), 'utf8'), scope);
  return { db: scope.WatchedDB, requests };
}
async function test(name, body) {
  try { await body(); passed++; console.log('PASS ' + name); }
  catch (error) { failed++; console.error('FAIL ' + name + ': ' + error.stack); }
}
const plain = value => JSON.parse(JSON.stringify(value));
(async () => {
  for (const size of [0, 1, 2, 3, 4, 7]) await test('bulk pagination boundary size=' + size, async () => {
    const keys = Array.from({ length: size }, (_, i) => 'v' + i), h = boot(keys);
    let cursor = null; const ids = [];
    do {
      const before = h.requests.length;
      const page = await h.db.getWatchedIdsPage(cursor, 3);
      assert.equal(h.requests.length, before + 1);
      assert.equal(h.requests.at(-1).count, 4);
      assert.ok(page.ids.every(id => typeof id === 'string'));
      ids.push(...page.ids); cursor = page.nextCursor;
      assert.equal(cursor, ids.length < size ? ids.at(-1) : null);
    } while (cursor);
    assert.deepEqual(ids, keys);
  });
  await test('default limit and 50000 cap use one bulk request', async () => {
    const keys = Array.from({ length: 50002 }, (_, i) => String(i).padStart(5, '0'));
    const h = boot(keys);
    assert.equal((await h.db.getWatchedIdsPage()).ids.length, 8000);
    assert.equal(h.requests.at(-1).count, 8001);
    const page = await h.db.getWatchedIdsPage(null, 99999);
    assert.equal(page.ids.length, 50000); assert.equal(page.nextCursor, '49999');
    assert.equal(h.requests.at(-1).count, 50001);
    assert.deepEqual(plain(await h.db.getWatchedIdsPage(page.nextCursor, 50000)), { ids: ['50000', '50001'], nextCursor: null });
  });
  await test('limit coercion preserves prior minimum/default/rounding behavior', async () => {
    for (const [limit, expected] of [[-1, 1], [0, 8000], ['2', 2], [1.5, 2], [NaN, 8000], [Infinity, 50000]]) {
      const h = boot(['a', 'b', 'c']); const page = await h.db.getWatchedIdsPage(null, limit);
      assert.equal(page.ids.length, Math.min(3, expected));
      assert.equal(h.requests[0].count, expected + 1);
    }
  });
  await test('cursor is exclusive, stringified, with string IDs', async () => {
    const h = boot(['1', '2', '3']);
    assert.deepEqual(plain(await h.db.getWatchedIdsPage(2, 1)), { ids: ['3'], nextCursor: null });
    assert.equal(h.requests[0].range.lower, '2');
  });
  await test('bulk request errors propagate', async () => {
    await assert.rejects(boot([], true).db.getWatchedIdsPage(), /bulk read failed/);
  });
  console.log(JSON.stringify({ passed, failed })); process.exitCode = failed ? 1 : 0;
})();
