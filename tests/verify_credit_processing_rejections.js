const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const CT = require('../credit_target');
const {loadRealDb, buildDoc} = require('./credit_review_test_dom');
const read = file => fs.readFileSync(require.resolve('../' + file), 'utf8');
const source = read('tests/verify_import_modes.js');
const makeFake = new Function(source.slice(source.indexOf('function makeFake('), source.indexOf('function loadWatchedDb(')) + '\nreturn makeFake;')();
function enrichment() {
  const source = read('enrich_credits.js');
  return new Function('window', source.slice(source.indexOf('  function candidateRejectionSignature'), source.indexOf('  function sourceToCreditsSource')) + '\nreturn isRejectedCandidateValue;')({CreditTarget: CT});
}
let passed = 0, failed = 0;
async function check(name, fn) {
  try { await fn(); passed++; console.log('PASS ' + name); }
  catch (e) { failed++; console.error('FAIL ' + name + ': ' + e.stack); }
}
(async () => {
  await check('all backup import modes preserve saved candidate rejections', async () => {
    for (const mode of ['importData', 'mergeImport', 'replaceRecords']) {
      const {idb, stores} = makeFake([], []);
      const db = new Function('indexedDB', 'globalThis', read('db.js') + '\nreturn WatchedDB;')(idb, {CreditTarget: CT});
      const record = {videoId: 'sampleVid01', watchedAt: 1, composer: '', creditReviewRejections: {composer: '["Alice","Bob"]', lyricist: '["Writer"]'}};
      const backup = JSON.parse(JSON.stringify(db.wrapExport([record])));
      const rows = db.parseImportData(backup).watchedVideos;
      if (mode === 'replaceRecords') await db.replaceRecords([], [], rows, []);
      else await db[mode](rows);
      const restored = stores.watchedVideos.get(record.videoId);
      assert.deepEqual(restored.creditReviewRejections, record.creditReviewRejections, mode);
      assert.equal(enrichment()(restored, 'composer', 'Alice'), true);
      const participants = Array.from({length: 4000}, (_, i) => ({name: 'Person ' + i, role: 'Guitar'}));
      await db.importData([{videoId: 'sampleVid02', participants, creditReviewRejections: {composer: '{}', lyricist: '[3]', unknown: '["Alice"]'}}]);
      assert.equal(stores.watchedVideos.get('sampleVid02').creditReviewRejections, undefined);
      assert.equal(stores.watchedVideos.get('sampleVid02').participants.length, 256);
    }
  });
  await check('rejecting another value preserves earlier decisions across enrichment and review', async () => {
    const original = {videoId: 'sampleVid01', composer: '', creditsSource: 'general'};
    const {api, store} = loadRealDb([original]);
    const reject = value => api.setManualCreditRole({videoId: original.videoId, role: 'composer', expectedCurrent: '', expectedSource: 'general', rejectCandidate: JSON.stringify([value])});
    assert.equal((await reject('Alice')).updated, true);
    const second = await reject('Bob'); assert.equal(second.updated, true);
    const saved = store.get(original.videoId);
    assert.deepEqual(JSON.parse(saved.creditReviewRejections.composer), ['Alice', 'Bob']);
    for (const value of ['Alice', 'Bob']) assert.equal(enrichment()(saved, 'composer', value), true);
    assert.equal(enrichment()(saved, 'composer', 'Carol'), false);
    const {doc} = buildDoc();
    const ctx = {document: doc, CreditTarget: CT};
    vm.runInNewContext(read('credit_review.js'), ctx);
    for (const value of ['Alice', 'Bob']) {
      const controller = ctx.CreditReview.create({getRecords: () => [saved], getMaterials: () => ({candidates: [{videoId: saved.videoId, role: 'composer', value, source: 'rule', selected: true}]})});
      controller.refreshReviewList();
      assert(!controller.findItem(saved.videoId, 'composer'), value + ' stays hidden');
    }
    const undone = await api.setManualCreditRole({videoId: original.videoId, role: 'composer', expectedCurrent: '', expectedSource: 'general', restoreCandidateRejection: second.previous.rejection});
    assert.equal(undone.updated, true);
    assert.equal(enrichment()(store.get(original.videoId), 'composer', 'Alice'), true);
    assert.equal(enrichment()(store.get(original.videoId), 'composer', 'Bob'), false);
  });
  console.log(`RESULT: ${passed} passed / ${failed} failed`);
  process.exitCode = failed ? 1 : 0;
})();
