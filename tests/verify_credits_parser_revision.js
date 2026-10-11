// Run: node tests/verify_credits_parser_revision.js
const assert = require('assert/strict');
const fs = require('fs');
const path = require('path');
const read = name => fs.readFileSync(path.join(__dirname, '..', name), 'utf8');
const CT = require('../credit_target');
const bg = read('background.js');
const dbSource = read('db.js');
const offscreen = read('offscreen.js');
const revision = Number(bg.match(/const CREDITS_PARSER_REVISION = (\d+);/)[1]);
assert(Number.isSafeInteger(revision) && revision > 0);
const copy = value => JSON.parse(JSON.stringify(value));

// Isolated in-memory IndexedDB substitute; never opens a browser database.
function harness(records = []) {
  const watched = new Map(records.map(record => [record.videoId, copy(record)]));
  const db = {
    objectStoreNames: { contains: () => true },
    transaction() {
      const tx = {};
      let pending = 0;
      const finish = () => setImmediate(() => { if (!pending) tx.oncomplete?.(); });
      const request = get => {
        pending++;
        const req = {};
        setImmediate(() => {
          req.result = copy(get());
          req.onsuccess?.();
          pending--;
          finish();
        });
        return req;
      };
      tx.objectStore = name => ({
        get: id => request(() => watched.get(id) || null),
        getAll: () => request(() => name === 'watchedVideos' ? [...watched.values()] : []),
        put: record => watched.set(record.videoId, copy(record)),
      });
      finish();
      return tx;
    },
  };
  const indexedDB = { open() {
    const req = {};
    setImmediate(() => { req.result = db; req.onsuccess?.({ target: req }); });
    return req;
  } };
  const api = new Function('indexedDB', 'globalThis', dbSource + '\nreturn WatchedDB;')(indexedDB, { CreditTarget: CT });
  const rpc = new Function('WatchedDB', offscreen.slice(offscreen.indexOf('async function handleDbRpc('), offscreen.indexOf('chrome.runtime.onMessage.addListener')) + '\nreturn handleDbRpc;')(api);
  return { watched, api, rpc };
}

async function main() {
  const h = harness(['found', 'empty', 'failed', 'participants'].map(videoId => ({ videoId, channel: 'Artist', title: 'Example' })));
  const fetchCredits = new Function('self', 'fetchWatchHtmlQueued', 'decodeJsonStringLiteral',
    bg.slice(bg.indexOf('function cleanCreditLine'), bg.indexOf('// One-time pass to clean URL/Twitter pollution')) + '\nreturn fetchCreditsFromWatch;')(
    { CreditTarget: CT, CreditMaintenance: require('../credit_corrections') },
    async id => id === 'failed' ? { ok: false, reason: 'no-description' } : {
      ok: true, html: 'ytInitialPlayerResponse = ' + JSON.stringify({ videoDetails: {
        videoId: id, title: 'Example', author: 'Artist', shortDescription: id === 'found' ? 'Composer: Alice' : 'Welcome to this channel',
      } }),
    }, text => JSON.parse('"' + text + '"'));
  const batch = new Function('WATCH_HTML_CONCURRENCY', 'runCreditsCleanupOnce', 'fetchCreditsFromWatch', 'sendToOffscreenDb',
    bg.slice(bg.indexOf('async function fixCreditsBatch('), bg.indexOf('function registerJobPort(')) + '\nreturn fixCreditsBatch;')(
    1, async () => {}, fetchCredits, (op, payload) => h.rpc({ op, ...payload }));
  const result = await batch(['found', 'empty', 'failed'], { found: 'general' }, false);
  assert.equal(result.updated, 1);
  assert.equal(result.noCredits, 1);
  assert.equal(result.fetchFailed, 1);
  assert.equal(h.watched.get('found').composer, 'Alice');
  for (const id of ['found', 'empty']) {
    assert.equal(h.watched.get(id).creditsParserRevision, revision, id);
    assert(h.watched.get(id).creditsCheckedAt > 0);
  }
  assert.equal(h.watched.get('failed').creditsParserRevision, undefined);
  await batch(['participants'], {}, false, null, null, true);
  assert.equal(h.watched.get('participants').creditsParserRevision, undefined);
  console.log('PASS SAVE: real parser -> batch -> offscreen RPC -> DB, found/empty/failure/participants');

  // A nonempty parser result can still make no progress in the stored roles.
  await h.api.updateCredits('empty', { composer: '' }, false, 'general', revision);
  assert.equal(h.watched.get('empty').creditsParserRevision, revision);
  await h.api.addWatched('found', 'Example', 'Artist', 'self');
  assert.equal(h.watched.get('found').creditsParserRevision, revision);

  const exported = JSON.parse(JSON.stringify(await h.api.exportAll()));
  assert.equal(exported.watchedVideos.find(v => v.videoId === 'found').creditsParserRevision, revision);
  const imported = harness();
  await imported.api.importData(imported.api.unwrapWatchedRecords(exported));
  for (const id of ['found', 'empty']) assert.equal(imported.watched.get(id).creditsParserRevision, revision);
  await imported.api.importData(imported.api.unwrapWatchedRecords([{ videoId: 'legacy' }]));
  assert.equal(imported.watched.get('legacy').creditsParserRevision, 0);
  for (const invalid of [-1, 1.5, '1', null, Number.MAX_SAFE_INTEGER + 1]) {
    await imported.api.importData([{ videoId: 'invalid', creditsParserRevision: invalid }]);
    assert.equal(imported.watched.get('invalid').creditsParserRevision, 0);
  }
  console.log('PASS BACKUP: actual exportAll -> JSON -> importData, legacy and malformed revisions');

  const merged = harness([{ videoId: 'found' }]);
  await merged.api.mergeImport(merged.api.unwrapWatchedRecords(exported));
  assert.equal(merged.watched.get('found').creditsParserRevision, revision);
  assert.equal(merged.watched.get('empty').creditsParserRevision, revision);
  await merged.api.mergeImport([{ videoId: 'found' }]);
  assert.equal(merged.watched.get('found').creditsParserRevision, revision);
  await merged.api.mergeImport([{ videoId: 'found', creditsParserRevision: revision + 1 }]);
  await merged.api.mergeImport([{ videoId: 'found', creditsParserRevision: revision }]);
  assert.equal(merged.watched.get('found').creditsParserRevision, revision + 1);
  console.log('PASS MERGE: new/existing records keep highest completed revision');

  const config = bg.slice(bg.indexOf("  if (message.type === 'getCreditsParserRevision')"), bg.indexOf("  if (message.type === 'getEnrichCreditsConfig')"));
  let response;
  new Function('message', 'sendResponse', 'CREDITS_PARSER_REVISION', config)({ type: 'getCreditsParserRevision' }, value => { response = value; }, revision);
  assert.deepEqual(response, { success: true, revision });
  console.log('PASS CONFIG: history receives the background parser revision');
}
main().catch(error => { console.error(error); process.exitCode = 1; });
