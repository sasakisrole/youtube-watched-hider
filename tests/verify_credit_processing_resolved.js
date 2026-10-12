const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const CT = require('../credit_target');
const CM = require('../credit_corrections');
const {boot, success} = require('./verify_credit_recheck_copy');
const {loadRealDb} = require('./credit_review_test_dom');
const read = file => fs.readFileSync(require.resolve('../' + file), 'utf8');
const settle = () => new Promise(resolve => setImmediate(resolve));
let passed = 0, failed = 0;
async function check(name, fn) {
  try { await fn(); passed++; console.log('PASS ' + name); }
  catch (e) { failed++; console.error('FAIL ' + name + ': ' + e.stack); }
}
(async () => {
  await check('bulk adoption waits for the pending manual-reading lookup', async () => {
    const ui = boot('en', 'success', 'success', 'ja', true, {});
    const rows = [
      {videoId: 'sampleVid01', title: 'Alpha', composer: 'Alice', creditsSource: 'general'},
      {videoId: 'sampleVid02', title: 'Alpha', composer: 'Satoshi Yaginuma', creditsSource: 'manual'},
    ];
    ui.setRecords(rows); await ui.review.restoreProposals();
    let response;
    ui.runtime.sendMessage = (_message, callback) => { response = callback; };
    ui.elements.creditRecheckMb.checked = true;
    ui.setSave(async () => ({updated: true}));
    const port = ui.start(rows);
    ui.progress(port, rows[0], success('Composer: Alice, Bob'));
    ui.progress(port, rows[1], success('Unrelated'));
    ui.done(port);
    assert.equal(typeof response, 'function');
    assert.equal(ui.elements.creditRecheckAdoptAll.disabled, true);
    await ui.click('creditRecheckAdoptAll');
    assert.equal(ui.saves, 0); assert.equal(ui.confirms.length, 0);
    response({success: true, candidate: {stage: 'strict', composer: '八木沼悟志', sortNames: {'八木沼悟志': 'Yaginuma, Satoshi'}}});
    await settle(); await settle();
    await ui.click('creditRecheckAdoptAll');
    assert.equal(ui.saves, 2); assert.match(ui.confirms[0], /2 bulk/);
    assert.equal(rows[1].composer, '八木沼悟志');
  });
  await check('overlapping role words cannot cause exponential backtracking', () => {
    const bg = read('background.js');
    const parse = new Function('self', bg.slice(bg.indexOf('function cleanCreditLine'), bg.indexOf('async function fetchCreditsFromWatch')) + '\nreturn parseCreditsFromDescription;')({CreditTarget: CT, CreditMaintenance: CM});
    for (const label of ['associated performer', 're- mixer', 'composer']) {
      vm.runInNewContext("const result = parse((label + ',').repeat(40) + 'X'); assert.equal(result.composer + result.lyricist + result.arranger, '')", {parse, label, assert}, {timeout: 1000});
    }
    assert.equal(parse('Composer, associated performer: Alice').composer, 'Alice');
  });
  await check('old rule stamps and saved proposals are invalidated', async () => {
    const row = {videoId: 'sampleVid01', title: 'Alpha', composer: 'Alice', creditsSource: 'general'};
    const source = read('credit_corrections.js').replace(/var PARSER_REVISION = '[^']+';/, "var PARSER_REVISION = '2026-10-09.2';");
    const context = {module: {exports: {}}}; vm.runInNewContext(source, context);
    row.creditsRecheck = context.module.exports.recheckStamp(row, true, true);
    assert.equal(CM.stampFlags(row), null);
    assert.equal(CM.targets([row], 'all', new Set(), 50, CT).length, 1);
    const key = 'creditRecheckProposalsV1';
    const storage = {[key]: [{videoId: row.videoId, role: 'composer', savedValue: 'Alice', savedSource: 'general', value: '', source: 'description-nonsong', rev: '2026-10-09.2'}]};
    const ui = boot('en', 'success', 'success', 'ja', true, storage);
    ui.setRecords([row]); await ui.review.restoreProposals(); await settle();
    assert.equal(ui.review.reviewList.totalCount, 0); assert.equal(storage[key].length, 0);
    assert(ui.marked.some(([id, stamp]) => id === row.videoId && stamp === 'stale-proposal'));
  });
  await check('undo restores only the previously recorded invalid automatic credit', async () => {
    for (const source of [undefined, 'general']) {
      const original = {videoId: 'sampleVid01', composer: 'Copyright Control', creditsSource: 'general',
        ...(source ? {creditRoleSources: {composer: source}} : {})};
      const {api, store} = loadRealDb([original]);
      const adopted = await api.setManualCreditRole({videoId: original.videoId, role: 'composer', value: 'Alice', expectedCurrent: original.composer, expectedSource: 'general', adoptCandidate: true});
      assert.equal(adopted.updated, true);
      const undo = {videoId: original.videoId, role: 'composer', value: 'Copyright Control, Other', expectedCurrent: 'Alice', expectedSource: 'manual', restoreRoleSource: source || null};
      assert.notEqual((await api.setManualCreditRole(undo)).updated, true);
      undo.value = original.composer;
      assert.equal((await api.setManualCreditRole(undo)).updated, true);
      assert.deepEqual(store.get(original.videoId), original);
    }
  });
  console.log(`RESULT: ${passed} passed / ${failed} failed`);
  process.exitCode = failed ? 1 : 0;
})();
