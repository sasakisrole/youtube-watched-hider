// Synthetic settings/records only; no extension storage or network access.
const assert = require('assert/strict');
const fs = require('fs');
const path = require('path');
const root = path.join(__dirname, '..');
const read = file => fs.readFileSync(path.join(root, file), 'utf8');
const CT = require('../credit_target');
const harness = read('tests/verify_manual_credits_ui.js');
const {load, base, find} = new Function('require', '__dirname', harness.slice(0, harness.indexOf('async function testPure()')) + '\nreturn {load, base, find};')(require, __dirname);
const az = read('analyzer.js');
const count = new Function('window', 'addDurationStat', az.slice(az.indexOf('  function splitCreditField'), az.indexOf('  let currentCreditField')) + '\nreturn buildCreditCount;')({CreditTarget: CT}, () => {});
const db = new Function('indexedDB', 'globalThis', read('db.js') + '\nreturn WatchedDB;')({}, {});
let passed = 0, failed = 0;
async function test(name, fn) {try {await fn(); passed++; console.log('PASS '+name);} catch(e) {failed++; console.error('FAIL '+name+': '+e.message);} finally {if (CT.setNonRoleNames) CT.setNonRoleNames({});}}
function settingsBackend(initial = {}) {
  const state = {nonRoleNames: structuredClone(initial)};
  const source = read('background.js');
  const begin = source.indexOf('let nonRoleNamesQueue');
  assert(begin >= 0, 'serialized settings writer exists');
  const api = new Function('CreditTarget', 'storageLocalGet', 'storageLocalSetChecked', source.slice(begin, source.indexOf('async function exportDataEnvelope', begin)) + '\nreturn {updateNonRoleName, restoreNonRoleNames};')(CT, async () => structuredClone(state), async values => Object.assign(state, structuredClone(values)));
  return {state, ...api};
}
function safetyBackupHarness(watched = []) {
  const helper = read('tests/verify_import_modes.js');
  const {makeFake, loadWatchedDb} = new Function('require', '__dirname',
    helper.slice(0, helper.indexOf('async function testReplace()')) +
    '\nreturn {makeFake, loadWatchedDb};')(require, __dirname);
  const env = makeFake(watched, []), liveDb = loadWatchedDb(env.idb);
  const rpc = new Function('WatchedDB', 'chrome', read('offscreen.js') +
    '\nreturn handleDbRpc;')(liveDb, {runtime:{onMessage:{addListener(){}}}});
  const backend = settingsBackend(), backups = [], events = [];
  const source = read('background.js');
  const replaceStart = source.indexOf("  if (message.type === 'REPLACE_IMPORT')");
  const resetStart = source.indexOf("  if (message.type === 'CLEAR_ALL')");
  const blocks = source.slice(replaceStart, source.indexOf("  if (message.type === 'DELETE_VIDEO')", replaceStart))
    + source.slice(resetStart, source.indexOf("\n  if (message.type ===", resetStart + 1));
  const send = async (op, payload) => {
    events.push(op);
    if (op === 'OFFSCREEN_CREATE_EXPORT_BLOB') {
      backups.push(JSON.parse(JSON.stringify(payload.envelope)));
      return {blobUrl:'mock',requestId:'test'};
    }
    if (op === 'OFFSCREEN_REVOKE_BLOB') return {};
    return rpc({op,...payload});
  };
  const handler = new Function('deps',
    'const {storageLocalGet,storageLocalSetChecked,sendToOffscreenDb,chrome,CreditTarget,' +
    'restoreNonRoleNames,getReplaceImportedLikedMeta,broadcastCacheInvalidated,downloadUrl,' +
    'getPreDestructiveBackupFilename,waitForDownloadSettled,resetLikedSyncMetaIfUnchanged}=deps;' +
    'return function(message,sendResponse){' + blocks + '};')({
    storageLocalGet: async defaults => ({...defaults,...structuredClone(backend.state)}),
    storageLocalSetChecked: async values => Object.assign(backend.state,structuredClone(values)),
    sendToOffscreenDb: send, chrome:{runtime:{getManifest:()=>({version:'test'})}},
    CreditTarget: CT, restoreNonRoleNames: backend.restoreNonRoleNames,
    getReplaceImportedLikedMeta: result => result.likedSyncMeta,
    broadcastCacheInvalidated(){}, downloadUrl:async()=>1,
    getPreDestructiveBackupFilename:tag=>tag,
    waitForDownloadSettled:async()=>({state:'complete'}),
    resetLikedSyncMetaIfUnchanged:async()=>{},
  });
  return {...env, backend, backups, events,
    call:message=>new Promise(resolve=>handler(message,resolve))};
}
const rows = () => [base('a', {channel:'Other - Topic', creditsRaw:'Alice · ＡＬＩＣＥ · Bob'}), base('b', {channel:'Other - Topic', creditsRaw:'alice'})];
async function main() {
  for (const kind of ['performer', 'label']) await test((kind === 'performer' ? 'REQ-1' : 'REQ-2')+' DOM designation moves normalized names to '+kind, async () => {
    const records = rows(), before = structuredClone(records), backend = settingsBackend();
    const ui = load(records);
    ui.controller.env.saveNonRoleName = (name, value) => backend.updateNonRoleName(name, value);
    ui.controller.manualGrouping = 'name'; ui.controller.renderManualView();
    const select = find(ui.list, e => e.dataset.manualNameSelect === 'true');
    select.value = 'alice'; await select.trigger('change');
    const button = find(ui.list, e => e.dataset.manualAction === 'nonrole-'+kind);
    assert(button, 'designation button exists'); await button.trigger('click');
    assert(!ui.win.EnrichCreditsTestHooks.getManualNameGroups(records).some(g => g.key === 'alice'));
    assert.equal(count(records, 'raw', 'all').size, 1);
    const list = count(records, kind === 'performer' ? 'rawPerformer' : 'rawLabel', 'all');
    assert.equal([...list.values()][0].count, 2);
    assert.equal(backend.state.nonRoleNames.alice.kind, kind);
    assert.deepEqual(records, before); assert.equal(ui.counters.rpc.length, 0);
  });
  await test('REQ-3 DOM removal restores original unknown classification', async () => {
    const backend = settingsBackend(); CT.setNonRoleNames(await backend.updateNonRoleName('Alice','performer'));
    const ui = load(rows()); ui.controller.env.saveNonRoleName = (n,k) => backend.updateNonRoleName(n,k);
    ui.controller.manualGrouping = 'name'; ui.controller.renderManualView();
    const undo = find(ui.list, e => e.dataset.manualAction === 'nonrole-remove'); assert(undo);
    await undo.trigger('click');
    assert.equal(ui.win.EnrichCreditsTestHooks.getManualNameGroups(rows()).length, 2);
    assert.equal(count(rows(), 'rawPerformer', 'all').size, 0);
    assert.equal(count(rows(), 'raw', 'all').size, 2);
  });
  await test('REQ-4 persistence reload backup roundtrip and legacy backups', async () => {
    const backend = settingsBackend();
    await Promise.all([backend.updateNonRoleName('ＡＬＩＣＥ','performer'), backend.updateNonRoleName('Bob','label')]);
    const fresh = new Function('module', read('credit_target.js')+'\nreturn module.exports;')({exports:{}});
    fresh.setNonRoleNames(backend.state.nonRoleNames);
    assert.equal(fresh.rawCreditKind('alice', {}), 'performer');
    const envelope = db.wrapExport(rows(), {nonRoleNames: backend.state.nonRoleNames});
    assert.equal(envelope.schemaVersion, 2);
    const parsed = db.parseImportData(JSON.parse(JSON.stringify(envelope)));
    const restored = settingsBackend(); await restored.restoreNonRoleNames(parsed, 'replace');
    assert.deepEqual(restored.state.nonRoleNames, backend.state.nonRoleNames);
    for (const old of [[], {schemaVersion:1,records:[]}, {schemaVersion:2,watchedVideos:[]}]) {
      await restored.restoreNonRoleNames(db.parseImportData(old), 'merge');
      assert.deepEqual(restored.state.nonRoleNames, backend.state.nonRoleNames);
    }
    await restored.restoreNonRoleNames({nonRoleNames:{alice:{name:'Alice',kind:'label'}}}, 'merge');
    assert.equal(restored.state.nonRoleNames.alice.kind, 'performer');
    await restored.restoreNonRoleNames({nonRoleNames:{alice:{name:'Alice',kind:'label'}}}, 'import');
    assert.equal(restored.state.nonRoleNames.alice.kind, 'label');
    await restored.restoreNonRoleNames(db.parseImportData([]), 'replace');
    assert.deepEqual(restored.state.nonRoleNames, {});
  });
  await test('REQ-5 existing roles and stored video values remain unchanged', () => {
    const records = [...rows(), base('roles',{creditsRaw:'Alice',composer:'Alice',lyricist:'Bob',arranger:'Alice'})];
    const before = JSON.stringify(records);
    const counts = ['composer','lyricist','arranger'].map(f => [...count(records,f,'all')]);
    CT.setNonRoleNames({alice:{name:'Alice',kind:'performer'},bob:{name:'Bob',kind:'label'}});
    assert.deepEqual(['composer','lyricist','arranger'].map(f => [...count(records,f,'all')]), counts);
    assert.equal([...count(records,'rawPerformer','all').values()][0].count, 2);
    assert.equal(JSON.stringify(records), before);
  });

  await test('REQ-4 production export/blob/import routes preserve settings, including zero videos', async () => {
    const helper = read('tests/verify_liked_sync_behavior.js');
    const fn = new Function(helper.slice(helper.indexOf('function fn('), helper.indexOf('function top(')) + '\nreturn fn;')();
    const bg = read('background.js');
    const choices = {alice:{name:'Alice',kind:'performer'}};
    let blobEnvelope;
    const fakeDb = {...db, exportAll: async options => db.wrapExport([], options), importData: async () => 0,
      mergeImport: async () => ({total:0,added:0}), replaceRecords: async () => ({importedWatched:0,importedLiked:0,deletedWatched:0,deletedLiked:0})};
    const off = read('offscreen.js');
    const rpc = new Function('WatchedDB','createExportBlobUrl',
      ['importPayload','replaceApply','handleDbRpc'].map(n => fn(n,off)).join('\n')+'\nreturn handleDbRpc;')(fakeDb, envelope => {
        blobEnvelope = envelope; return {counts:envelope.counts,hasNonRoleNames:Object.keys(envelope.nonRoleNames).length>0};
      });
    const exports = new Function('storageLocalGet','chrome','sendToOffscreenDb','CreditTarget',
      fn('exportDataEnvelope',bg)+'\n'+fn('createExportBlobUrl',bg)+'\nreturn {exportDataEnvelope,createExportBlobUrl};')(
      async () => ({nonRoleNames:choices,likedSyncMeta:null}), {runtime:{getManifest:()=>({version:'test'})}},
      (op,message) => rpc({op,...message}), CT);
    const envelope = await exports.exportDataEnvelope();
    assert.deepEqual(JSON.parse(JSON.stringify(envelope.nonRoleNames)),choices);
    assert((await exports.createExportBlobUrl()).hasNonRoleNames);
    assert.deepEqual(JSON.parse(JSON.stringify(blobEnvelope.nonRoleNames)),choices);
    for (const op of ['IMPORT_DATA','MERGE_IMPORT','REPLACE_APPLY']) {
      const result = await rpc({op,data:JSON.parse(JSON.stringify(envelope))});
      const backend = settingsBackend(); await backend.restoreNonRoleNames(result,'replace');
      assert.deepEqual(JSON.parse(JSON.stringify(backend.state.nonRoleNames)),choices,op);
    }
    const countInfo = new Function(fn('getExportCount', bg)+'\nreturn getExportCount;')();
    assert.equal(countInfo({counts:{},hasNonRoleNames:true}).hasNonRoleNames,true);
    const downloads = new Function('createExportBlobUrl','getExportCount','downloadUrl','waitForDownloadSettled','revokeExportBlobUrl',
      fn('downloadExportJson',bg)+'\nreturn downloadExportJson;')(
      async () => ({counts:{},hasNonRoleNames:true,blobUrl:'mock'}), countInfo, async () => 1,
      async () => ({success:true}), async () => {});
    const download = await downloads({source:'manual',filename:'mock.json'});
    assert.equal(download.success,true);
  });
  await test('REQ-1/3 failed UI writes leave choices and video values unchanged', async () => {
    const records = rows(), before = structuredClone(records), ui = load(records);
    ui.controller.env.saveNonRoleName = async () => {throw new Error('quota');};
    ui.controller.manualGrouping='name'; ui.controller.renderManualView();
    await ui.controller.saveNonRoleName('Alice','performer');
    assert.equal(CT.rawCreditKind('Alice',{}),'unknown');
    assert(ui.controller.manualNameResult.length > 0);
    assert.equal(ui.controller.manualNameSaving,false);
    assert.deepEqual(records,before);
  });
  await test('REQ-4 rejects invalid designation and ignores malformed imported entries', async () => {
    const backend=settingsBackend();
    await assert.rejects(backend.updateNonRoleName('Alice','composer'));
    await backend.restoreNonRoleNames({nonRoleNames:{a:{name:'Alice',kind:'composer'},b:null}},'replace');
    assert.equal(Object.keys(backend.state.nonRoleNames).length,0);
    await backend.updateNonRoleName('__proto__','label');
    assert.equal(backend.state.nonRoleNames.__proto__.kind,'label');
  });
  for (const watched of [[], [{videoId:'safety-video',watchedAt:1}]]) {
    await test('prerelease REQ-1 legacy replace then safety-backup restore (' + watched.length + ' videos)', async () => {
      const h = safetyBackupHarness(watched);
      await h.backend.updateNonRoleName('Alice','performer');
      await h.backend.updateNonRoleName('Bob','label');
      const choices = structuredClone(h.backend.state.nonRoleNames);
      const replaced = await h.call({type:'REPLACE_IMPORT',data:[]});
      assert.equal(replaced.success,true);
      assert.deepEqual(h.backend.state.nonRoleNames,{});
      assert.equal(h.backups.length,1,'safety backup must exist even with only name designations');
      const safety = h.backups[0];
      const restored = await h.call({type:'REPLACE_IMPORT',data:safety});
      assert.equal(restored.success,true);
      assert.deepEqual(h.backend.state.nonRoleNames,choices);
      assert.equal(h.stores.watchedVideos.size,watched.length);
      assert.equal(safety.source,'pre-replace');
      assert(h.events.indexOf('OFFSCREEN_CREATE_EXPORT_BLOB') < h.events.indexOf('REPLACE_APPLY'));
    });
    await test('prerelease REQ-1 reset safety backup contains name designations (' + watched.length + ' videos)', async () => {
      const h = safetyBackupHarness(watched);
      await h.backend.updateNonRoleName('Alice','performer');
      const choices = structuredClone(h.backend.state.nonRoleNames);
      const result = await h.call({type:'CLEAR_ALL'});
      assert.equal(result.success,true);
      assert.equal(result.backup.success,true);
      assert.deepEqual(h.backups[0].nonRoleNames,choices);
      assert.equal(h.backups[0].source,'pre-reset');
      assert.equal(h.stores.watchedVideos.size,0);
      assert(h.events.indexOf('OFFSCREEN_CREATE_EXPORT_BLOB') < h.events.indexOf('DELETE_SNAPSHOT'));
    });
  }
  console.log(`${passed} passed, ${failed} failed`); process.exitCode = failed ? 1 : 0;
}
main().catch(e => {console.error(e); process.exitCode = 1;});
