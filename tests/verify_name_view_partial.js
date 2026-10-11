// Synthetic DOM and in-memory IndexedDB only; no browser data or network.
const assert = require('assert/strict');
const fs = require('fs');
const path = require('path');
const CT = require('../credit_target');
const harness = fs.readFileSync(path.join(__dirname, 'verify_manual_credits_ui.js'), 'utf8');
const { load, base, find } = new Function('require', '__dirname',
  harness.slice(0, harness.indexOf('async function testPure()')) + '\nreturn {load, base, find};')(require, __dirname);
const dbHarness = fs.readFileSync(path.join(__dirname, 'verify_manual_credits.js'), 'utf8');
const { makeFake, loadWatchedDb } = new Function('require', '__dirname',
  dbHarness.slice(0, dbHarness.indexOf('async function testSharedApi()')) + '\nreturn {makeFake, loadWatchedDb};')(require, __dirname);
const az = fs.readFileSync(path.join(__dirname, '../analyzer.js'), 'utf8');
const buildCount = new Function('window', 'addDurationStat', az.slice(az.indexOf('  function splitCreditField'), az.indexOf('  let currentCreditField')) + '\nreturn buildCreditCount;')({CreditTarget: CT}, () => {});
let passed = 0, failed = 0;
async function check(name, fn) {
  try { await fn(); passed++; console.log('PASS ' + name); }
  catch (e) { failed++; console.error('FAIL ' + name + ': ' + e.message); }
  finally { CT.setNonRoleNames({}); }
}
function partial(id, extra = {}) {
  return base(id, {creditsRaw: 'Nobuo Uematsu · Nobuo Uematsu · とくさし けんご',
    composer: 'ＮＯＢＵＯ Uematsu', creditRoleSources: {composer: 'topic'}, ...extra});
}
function groups(records) { return load().win.EnrichCreditsTestHooks.getManualNameGroups(records); }
async function selectName(ui, key) {
  ui.controller.manualGrouping = 'name'; ui.controller.renderManualView();
  const select = find(ui.list, e => e.dataset.manualNameSelect === 'true');
  assert(select.children.some(e => e.value === key), 'name is selectable in DOM');
  select.value = key; await select.trigger('change');
}
async function main() {
  await check('REQ-1 partial video lists names listed more often than they are placed', () => {
    const keys = (records) => groups(records).map(g => g.key).sort();
    assert.deepEqual(keys([partial('one')]), ['nobuo uematsu', 'とくさし けんご']);
    assert.deepEqual(keys([partial('one', {lyricist: 'とくさし けんご'})]), ['nobuo uematsu']);
    assert.deepEqual(keys([partial('one', {lyricist: 'Nobuo Uematsu'})]), ['とくさし けんご']);
    assert.deepEqual(keys([partial('one', {creditsRaw: 'Nobuo Uematsu · とくさし けんご'})]), ['とくさし けんご']);
  });
  await check('REQ-2 DOM save preserves composer and source; manual arranger supports undo', async () => {
    const records = [partial('one')]; const memory = makeFake(records); const db = loadWatchedDb(memory.idb);
    const before = structuredClone(memory.stores.watchedVideos.get('one'));
    const ui = load(records, async msg => ({success: true, result: await db.setManualCreditRole(msg)}));
    await selectName(ui, CT.creditNameKey('とくさし けんご'));
    const role = find(ui.list, e => e.dataset.manualNameRole === 'true');
    assert.equal(role.value, ''); role.value = 'arranger'; await role.trigger('change');
    await find(ui.list, e => e.dataset.manualAction === 'save-name').trigger('click');
    const stored = memory.stores.watchedVideos.get('one');
    assert.equal(stored.arranger, 'とくさし けんご'); assert.equal(stored.creditRoleSources.arranger, 'manual');
    assert.equal(stored.composer, before.composer); assert.equal(stored.creditRoleSources.composer, before.creditRoleSources.composer);
    assert.equal(ui.counters.rpc[0].expectedCurrent, ''); assert.equal(ui.counters.reloads, 1);
    await ui.controller.undoManualMutation(records[0], 'arranger');
    assert.equal(memory.stores.watchedVideos.get('one').arranger, '');
    assert.equal(memory.stores.watchedVideos.get('one').composer, before.composer);
  });
  await check('REQ-3 occupied role is unchanged and counted with a reason', async () => {
    const records = [partial('open'), partial('occupied', {arranger: 'Other Arranger'})];
    const memory = makeFake(records); const db = loadWatchedDb(memory.idb);
    const before = structuredClone(memory.stores.watchedVideos.get('occupied'));
    const ui = load(records, async msg => ({success: true, result: await db.setManualCreditRole(msg)}));
    await ui.controller.saveManualNameGroup(CT.creditNameKey('とくさし けんご'), 'arranger', new Set(['open', 'occupied']));
    assert.deepEqual(ui.counters.rpc.map(m => m.videoId), ['open']);
    assert.deepEqual(memory.stores.watchedVideos.get('occupied'), before);
    assert.match(ui.controller.manualNameResult, /保存 1件 \/ 未保存 1件/);
    assert.match(ui.controller.manualNameResult, /選んだ役割が入力済み: 1件/);
  });
  await check('REQ-4 full videos and automatic or designated nonrole names are excluded', () => {
    CT.setNonRoleNames({guest: {name: 'Guest', kind: 'performer'}, publisher: {name: 'Publisher', kind: 'label'}});
    const records = [partial('full', {lyricist: 'B', arranger: 'C'}), partial('partial', {
      creditsRaw: 'Artist · Example Records · Guest · Publisher · Candidate'})];
    assert.deepEqual(groups(records).map(g => g.key), ['candidate']);
  });
  await check('REQ-5 analyzer keeps the all-three-empty definition', () => {
    const records = [partial('partial'), base('empty', {creditsRaw: 'Unknown Person'}), partial('full', {lyricist: 'B', arranger: 'C'})];
    assert.deepEqual([...buildCount(records, 'raw', 'all').keys()], ['Unknown Person']);
    const before = JSON.stringify(records); groups(records);
    assert.equal(JSON.stringify(records), before);
    assert.deepEqual([...buildCount(records, 'raw', 'all').keys()], ['Unknown Person']);
  });
  await check('REQ-3 concurrent database update is rejected by existing conflict guard', async () => {
    const records = [partial('race')]; const memory = makeFake(records); const db = loadWatchedDb(memory.idb);
    memory.stores.watchedVideos.get('race').arranger = 'Concurrent Arranger';
    const ui = load(records, async msg => ({success: true, result: await db.setManualCreditRole(msg)}));
    await ui.controller.saveManualNameGroup(CT.creditNameKey('とくさし けんご'), 'arranger', new Set(['race']));
    assert.equal(ui.counters.rpc.length, 1); assert.equal(memory.stores.watchedVideos.get('race').arranger, 'Concurrent Arranger');
    assert.match(ui.controller.manualNameResult, /保存 0件 \/ 未保存 1件/);
  });
  await check('REQ-3 checked songs that became full still count as unsaved', async () => {
    const records = [partial('stale', {lyricist: 'B', arranger: 'C'})]; const ui = load(records);
    await ui.controller.saveManualNameGroup(CT.creditNameKey('とくさし けんご'), 'arranger', new Set(['stale']));
    assert.equal(ui.counters.rpc.length, 0);
    assert.match(ui.controller.manualNameResult, /保存 0件 \/ 未保存 1件/);
    assert.match(ui.controller.manualNameResult, /選んだ役割が入力済み: 1件/);
  });
  await check('REQ-1/2 a deliberately blank role is available for explicit manual saving', async () => {
    const records = [partial('blank', {lyricist: 'B', creditRoleSources: {composer: 'topic', arranger: 'description-nonsong'}})];
    const memory = makeFake(records); const db = loadWatchedDb(memory.idb);
    assert.deepEqual(groups(records).map(g => g.key).sort(), ['nobuo uematsu', 'とくさし けんご']);
    const ui = load(records, async msg => ({success: true, result: await db.setManualCreditRole(msg)}));
    await ui.controller.saveManualNameGroup(CT.creditNameKey('とくさし けんご'), 'arranger', new Set(['blank']));
    assert.equal(memory.stores.watchedVideos.get('blank').creditRoleSources.arranger, 'manual');
  });
  console.log(`${passed} passed, ${failed} failed`); process.exitCode = failed ? 1 : 0;
}
main().catch(e => { console.error(e); process.exitCode = 1; });
