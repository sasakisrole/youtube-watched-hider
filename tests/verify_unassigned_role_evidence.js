// Synthetic records only: no browser database or network access.
const assert = require('assert/strict');
const fs = require('fs');
const path = require('path');
const CT = require('../credit_target');
// Reuse the existing DOM/RPC harness, without running its test suite.
const harness = fs.readFileSync(path.join(__dirname, 'verify_manual_credits_ui.js'), 'utf8');
const { load, base, find, findAll } = new Function('require', '__dirname',
  harness.slice(0, harness.indexOf('async function testPure()')) + '\nreturn {load, base, find, findAll};')(require, __dirname);
const dbHarness = fs.readFileSync(path.join(__dirname, 'verify_manual_credits.js'), 'utf8');
const { makeFake, loadWatchedDb } = new Function('require', '__dirname',
  dbHarness.slice(0, dbHarness.indexOf('async function testSharedApi()')) + '\nreturn {makeFake, loadWatchedDb};')(require, __dirname);
const az = fs.readFileSync(path.join(__dirname, '../analyzer.js'), 'utf8');
const buildCount = new Function('window', 'addDurationStat', az.slice(az.indexOf('  function splitCreditField'), az.indexOf('  let currentCreditField')) + '\nreturn buildCreditCount;')({CreditTarget: CT}, () => {});
let passed = 0, failed = 0;
async function check(name, fn) {
  try { await fn(); passed++; console.log('PASS ' + name); }
  catch (error) { failed++; console.error('FAIL ' + name + ': ' + error.message); }
}
function target(extra = {}) { return base('target', {title: 'A Song', channel: 'Unit - Topic', durationSec: 200, creditsRaw: 'Unit · ALICE · Bob', ...extra}); }
function donor(extra = {}) { return base('donor', {title: 'Ａ Song (Official)', channel: 'Other Official', durationSec: 210, creditsRaw: '', composer: 'Alice, Unrelated', ...extra}); }
function candidate(records) { const H = load().win.EnrichCreditsTestHooks; return H.createSameSongDonorCandidate(records[0], H.createSameSongDonorIndex(records)); }
async function main() {
  await check('REQ-1 cross-channel copies only matching raw name', () => {
    const c = candidate([target(), donor()]); assert(c); assert.equal(CT.creditNameKey(c.composer), 'alice'); assert.equal(c.lyricist, ''); assert.equal(c.source, 'same-song');
  });
  await check('REQ-2 same title and duration without name evidence gives no candidate', () => {
    assert.equal(candidate([target({creditsRaw: 'Carol'}), donor()]), null);
  });
  await check('REQ-3 duration over ten percent and unknown duration are excluded', () => {
    assert.equal(candidate([target(), donor({durationSec: 223})]), null);
    assert.equal(candidate([target(), donor({durationSec: 0})]), null);
    assert(candidate([target({durationSec: 180}), donor({durationSec: 200})]));
  });
  await check('REQ-4 intersect roles across matching-name donors', () => {
    assert.equal(candidate([target(), donor(), donor({videoId: 'other', composer: '', lyricist: 'Alice'})]), null);
    const c = candidate([target(), donor({arranger: 'Alice'}), donor({videoId: 'other', composer: '', lyricist: 'Alice', arranger: 'Alice'})]);
    assert(c); assert.equal(c.composer, ''); assert.equal(c.lyricist, ''); assert.equal(CT.creditNameKey(c.arranger), 'alice');
  });
  await check('REQ-1 legacy same-channel transfer remains intact', () => {
    assert.equal(candidate([target({creditsRaw: ''}), donor({channel: 'Unit'})]).composer, 'Alice, Unrelated');
  });
  await check('REQ-5 unknown-only name groups are counted per video and show references', () => {
    const records = [target({creditsRaw: 'Unit · ALICE · Alice · Bob · Example Records · Hero (CV: Actor)'}), target({videoId: 'second', creditsRaw: 'Alice'}), donor({title: 'Different Song'})];
    const groups = load().win.EnrichCreditsTestHooks.getManualNameGroups(records);
    assert.deepEqual(groups.map(g => [g.key, g.records.length]), [['alice', 2], ['bob', 1]]);
    assert.equal(groups[0].references[0].role, 'composer'); assert.equal(groups[0].references[0].record.title, 'Different Song');
  });
  await check('REQ-6/7 DOM bulk save uses manual RPC only for checked songs and removes saved videos from analyzer', async () => {
    const records = [target(), target({videoId: 'unchecked'}), target({videoId: 'third'}), donor({title: 'Other Song'})];
    const memory = makeFake(records); const db = loadWatchedDb(memory.idb);
    const uncheckedBefore = structuredClone(memory.stores.watchedVideos.get('unchecked'));
    const ui = load(records, async (msg) => ({success: true, result: await db.setManualCreditRole(msg)}));
    // The existing harness has no grouping control, so register the real markup control and bind it.
    const mode = ui.doc.register('enrichManualGrouping', 'select', ui.manualView);
    ui.controller.manualGroupingEl = mode;
    ui.controller.bindManualGrouping(); mode.value = 'name'; await mode.trigger('change');
    const select = find(ui.list, e => e.dataset.manualNameSelect === 'true');
    assert(select); select.value = 'alice'; await select.trigger('change');
    assert(ui.list.textContent.includes('Other Song')); assert.equal(ui.counters.rpc.length, 0);
    const boxes = findAll(ui.list, e => e.dataset.manualNameVideo);
    assert.equal(boxes.length, 3);
    const off = boxes.find(e => e.dataset.manualNameVideo === 'unchecked'); off.checked = false; await off.trigger('change');
    const role = find(ui.list, e => e.dataset.manualNameRole === 'true');
    assert.equal(role.value, ''); role.value = 'arranger'; await role.trigger('change');
    const save = find(ui.list, e => e.dataset.manualAction === 'save-name');
    await save.trigger('click');
    assert.deepEqual(ui.counters.rpc.map(m => m.videoId), ['target', 'third']);
    assert(ui.counters.rpc.every(m => m.op === 'SET_MANUAL_CREDIT_ROLE' && m.role === 'arranger' && m.expectedCurrent === ''));
    assert.equal(records[1].arranger, ''); assert.equal(records[0].creditRoleSources.arranger, 'manual');
    assert.equal(records[2].creditRoleSources.arranger, 'manual');
    const stored = [...memory.stores.watchedVideos.values()];
    assert.deepEqual(memory.stores.watchedVideos.get('unchecked'), uncheckedBefore);
    assert.equal(memory.stores.watchedVideos.get('target').creditRoleSources.arranger, 'manual');
    assert.equal(buildCount(stored, 'raw', 'all').get('ALICE').count, 1);
    assert.equal(buildCount(records, 'raw', 'all').get('ALICE').count, 1);
    assert.equal(ui.counters.fetches, 0); assert.equal(ui.counters.messages, 0);
    assert.equal(ui.counters.reloads, 1, 'reload once after the whole batch');
  });
  await check('REQ-6 stale rows and invalid role cannot trigger bulk overwrite', async () => {
    const records = [target()]; const ui = load(records);
    records[0].arranger = 'Someone Else';
    await ui.controller.saveManualNameGroup('alice', 'arranger', new Set(['target']));
    await ui.controller.saveManualNameGroup('alice', 'invalid', new Set(['target']));
    assert.equal(ui.counters.rpc.length, 0);
  });
  console.log(`${passed} passed, ${failed} failed`); process.exitCode = failed ? 1 : 0;
}
main().catch(e => { console.error(e); process.exitCode = 1; });
