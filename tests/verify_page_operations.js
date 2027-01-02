'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const read = name => fs.readFileSync(path.join(__dirname, '..', name), 'utf8');
const content = read('content.js');
const background = read('background.js');
const batchHarness = read('tests/verify_watch_later_batch_behavior.js');
const extract = new Function(batchHarness.slice(batchHarness.indexOf('function fn('), batchHarness.indexOf('const batchSource')) + '; return fn;')();
const fn = (name, source = content) => extract(name, source);
const between = (source, start, end) => {
  const a = source.indexOf(start), b = source.indexOf(end, a);
  assert(a >= 0 && b > a, start);
  return source.slice(a, b);
};
function clock() {
  let now = 0, id = 0;
  const tasks = new Map();
  return {
    setTimeout(callback, delay) { tasks.set(++id, { callback, at: now + delay }); return id; },
    clearTimeout(key) { tasks.delete(key); },
    tick(ms) {
      const target = now + ms;
      for (;;) {
        const next = [...tasks].filter(([, t]) => t.at <= target).sort((a,b) => a[1].at-b[1].at)[0];
        if (!next) break;
        tasks.delete(next[0]); now = next[1].at; next[1].callback();
      }
      now = target;
    },
    count: () => tasks.size,
  };
}
function scope(source, dependencies = {}) {
  const context = vm.createContext(dependencies);
  vm.runInContext(source, context);
  return context;
}
function uiHelpers() {
  const source = read('tests/verify_official_search_filter_settings.js');
  return new Function('require', '__dirname', source.slice(0, source.lastIndexOf('\nasync function main() {')) +
    '\nreturn {createStorageStub,boundSettings,makeRuntime,panel,settle};')(require, __dirname);
}
const cases = {
  harvest() {
    let listener, started = 0, stopped = 0;
    const nodes = new Map();
    const wrap = { style: {}, querySelector(s) {
      if (!nodes.has(s)) nodes.set(s, { addEventListener(type, callback) { listener = callback; } });
      return nodes.get(s);
    } };
    const h = scope(fn('ensureHarvestUI'), {
      harvest: { ui: null, running: false }, harvestMode: true, isHistoryPage: () => true,
      document: { getElementById: () => ({}), createElement: () => wrap, body: { appendChild() {} } },
      contentMessage: (_, fallback) => fallback, renderHarvestStatus() {},
      startHarvest() { started++; }, stopHarvest() { stopped++; },
    });
    h.ensureHarvestUI();
    listener({ isTrusted: false }); assert.equal(started, 0, 'synthetic harvest must not start');
    listener({ isTrusted: true }); assert.equal(started, 1);
    h.harvest.running = true;
    listener({ isTrusted: false }); assert.equal(stopped, 0);
    listener({ isTrusted: true }); assert.equal(stopped, 1);
  },
  toast() {
    const timers = clock();
    let removed = 0;
    const h = scope(between(content, '  const toastState =', '  let hideShorts'), {
      ...timers, contextInvalidated: false, requestAnimationFrame: f => f(),
      contentMessage: (_, text) => text,
      document: { createElement: () => ({ style: {}, remove() { removed++; } }), body: { appendChild() {} } },
    });
    h.showImportToast(5); timers.tick(3000); timers.tick(100); h.showImportToast(2);
    timers.tick(250);
    assert.equal(removed, 0, 'old fade must not remove refreshed toast');
    assert.equal(vm.runInContext('toastState.el.style.opacity', h), '1');
    assert.equal(vm.runInContext('toastState.count', h), 7);
    timers.tick(3100); assert.equal(removed, 1);
  },
  retry() {
    const timers = clock();
    let video = null, attached = 0, generation = 0;
    const h = scope(between(content, '  let videoRetryCount', '  function attachVideoEndedListener') + fn('attachVideoEndedListener'), {
      ...timers, DBClient: { contextInvalidated: false }, location: { pathname: '/watch' },
      currentVideoElement: null, endedHandler: null, document: { querySelector: () => video },
      capturePageState: () => generation, isPageStateCurrent: g => g === generation,
      getCurrentVideoId: () => 'video', recordCurrentVideo() {}, backfillCurrentVideoMetadata() {},
    });
    h.attachVideoEndedListener(); timers.tick(11000); assert.equal(timers.count(), 0);
    generation++;
    h.attachVideoEndedListener();
    assert(timers.count() > 0, 'new page gets a fresh retry budget');
    video = { addEventListener() { attached++; }, removeEventListener() {} };
    timers.tick(1000); assert.equal(attached, 1);
    video = null; h.attachVideoEndedListener(); generation++; timers.tick(1000);
    assert.equal(timers.count(), 1, 'stale retry must not restart (only metadata timer remains)');
  },
  settings() {
    const enabled = content.match(/  let enabled = [^;]+;/)[0];
    let scans = 0;
    const h = scope(enabled + fn('checkRecommendations'), {
      capturePageState: () => 1, isPageStateCurrent: () => true,
      location: { pathname: '/watch' }, document: { hidden: false, querySelectorAll() { scans++; return []; } },
    });
    return h.checkRecommendations().then(() => assert.equal(scans, 0));
  },
  history() {
    const h = scope(fn('isHistoryCardCompleted'), {
      SELECTORS: { resumeOverlay: 'resume', seekbar: 'old', progressBarNew: 'new' }, WATCHED_THRESHOLD: 95,
    });
    for (const kind of ['old', 'new']) for (const width of [10, 94, 95, 100]) {
      const card = { querySelector: s => s === 'resume' ? {} : s === kind ? { style: { width: width + '%' } } : null };
      assert.equal(h.isHistoryCardCompleted(card), width >= 95);
    }
  },
  dates() {
    for (const locale of ['en-US','fr','ja']) {
      const h = scope(['formatDate','formatDateGroup','formatTime'].map(n => fn(n,read('popup.js'))).join('\n'), { popupUILanguage: () => locale });
      for (const n of ['formatDate','formatDateGroup','formatTime']) {
        for (const value of [1e100, -1e100, NaN, 'broken']) {
          assert.equal(h[n](value), '—', 'invalid dates are rendered safely');
        }
        assert.notEqual(h[n](1700000000000), '—');
      }
    }
  },
  locale() {
    const source = read('tests/verify_i18n_whatsnew.js');
    const helpers = new Function('require','__dirname', source.slice(source.indexOf("'use strict'"),source.indexOf('function verify()')) + '\nreturn {runPage,en};')(require,__dirname);
    for (const language of ['fr','de','ko','en-GB','ja-JP']) {
      const document = helpers.runPage(language, 2, undefined, undefined, language.startsWith('ja') ? undefined : helpers.en);
      assert.equal(document.documentElement.lang, language.startsWith('ja') ? 'ja' : 'en');
      if (!language.startsWith('ja')) {
        assert(!/[\u3040-\u30ff]/.test(document.getElementById('features').textContent));
        assert.equal(document.getElementById('releaseLanguageNote').hidden, false);
      }
    }
  },
  maintenance() {
    const source = read('history.js');
    let click;
    const toggle = { disabled: false, addEventListener: (_, f) => { click = f; }, setAttribute() {} };
    const panel = { hidden: false };
    const h = scope(fn('setMaintOpen',source) + fn('updateMaintToggleLock',source) +
      between(source,'if (maintToggle && maintPanel) {','const repairToggle ='), {
      maintToggle: toggle, maintPanel: panel, runningMaintenance: 'scanWatchLater', persistedRunningMaintenance: null,
      document: { getElementById: () => null }, localStorage: { setItem() {} }, MAINT_OPEN_KEY: 'open',
      readMaintOpenPref: () => true, hasRunningMaintenance: () => true, historyMessage: (_, fallback) => fallback,
    });
    h.updateMaintToggleLock(); assert.equal(toggle.disabled,false); click(); assert.equal(panel.hidden,true);
    click(); assert.equal(panel.hidden,false);
    h.runningMaintenance = 'fixCredits'; h.updateMaintToggleLock(); click(); assert.equal(panel.hidden,false);
  },
  async import() {
    for (const merge of [false,true]) for (const count of [0, 2, 10000, 10001, 30000]) {
      const watchedVideos = Array.from({ length: count },(_,i) => ({ videoId: 'v'+i }));
      const h = scope(fn('importPayload',read('offscreen.js')), { WatchedDB: {
        parseImportData: () => ({ watchedVideos, likedVideos: [] }),
        importData: async rows => rows.length,
        mergeImport: async rows => ({ total: rows.length, added: rows.length, skipped: 0 }),
      } });
      const result = await h.importPayload({},merge);
      assert.equal(result.count,count);
      assert.equal(result.watchedIds.length, merge || count > 10000 ? 0 : count);
      if (!merge && count > 10000) assert.equal(result.reloadCache,true);
    }
    const code = between(background,"  if (message.type === 'IMPORT_DATA')", "  if (message.type === 'MERGE_IMPORT')");
    let sent, reply;
    new Function('message','sendToOffscreenDb','restoreNonRoleNames','storeImportedMeta','broadcastCacheInvalidated','sendResponse',code)(
      { type: 'IMPORT_DATA' },async () => ({ watchedIds: [],reloadCache: true,count: 30000 }),async()=>{},async()=>{},p=>{sent=p;},r=>{reply=r;});
    await new Promise(setImmediate);
    assert.equal(sent.mode,'reload'); assert.equal(sent.addedIds.length,0); assert.equal(reply.count,30000);
  },
  async single_delete() {
    let release, calls = 0;
    const Core = require('../watch_later_core.js');
    const scan = { syncSessionId: 'session', scannedAt: Date.now(), candidates: [{ videoId: 'v',setVideoId: 'set' }] };
    const h = scope('let lastWatchLaterScan = initial;\n'+fn('removeOneWatchLaterRow',background), {
      initial: scan, WatchLaterCore: Core,
      sendWatchLaterRemoval: async () => { calls++; return new Promise(r => { release=r; }); },
    });
    const first = h.removeOneWatchLaterRow({syncSessionId:'session',videoId:'v'});
    const second = h.removeOneWatchLaterRow({syncSessionId:'session',videoId:'v'});
    assert.equal(calls,1,'concurrent calls cannot reuse a scan');
    release({ok:false,reason:'timeout'}); await first; assert.equal((await second).success,false);
    assert.equal((await h.removeOneWatchLaterRow({syncSessionId:'session',videoId:'v'})).success,false);
    assert.equal(calls,1,'ambiguous result requires rescan');
  },
  async batch_abort() {
    const signal = { aborted: false }; let sends=0, scans=0;
    const h = scope('let lastWatchLaterScan = initial;\n'+fn('runWatchLaterBatch',background), {
      initial: { syncSessionId:'session',authUser:'0',accountKey:'fixture',scannedAt:Date.now(),candidates:[{videoId:'v',setVideoId:'set'}] },
      WatchLaterCore:require('../watch_later_core.js'),
      sendWatchLaterRemoval:async()=>{sends++;signal.aborted=true;return {ok:true};},
      scanWatchLater:async()=>{scans++;return {success:false};},
    });
    const first = await h.runWatchLaterBatch({syncSessionId:'session',videoIds:['v']},null,signal);
    assert.equal(first.removed.length,1); assert.equal(first.aborted,true); assert.equal(scans,0);
    const second = await h.runWatchLaterBatch({syncSessionId:'session',videoIds:['v']});
    assert.equal(second.success,false); assert.equal(sends,1,'aborted batch cannot reuse old entry IDs');
  },
  async preview() {
    const core = require('../official_search_filter_core.js');
    const calls=[]; const cache={};
    const service=core.createPreviewCreditsService({
      fetchYouTubeCredits:async(id,signal,tabId)=>{calls.push(tabId);return {ok:true,credits:{composer:'A'}};},
      readCache:async()=>cache,writeCache:async value=>Object.assign(cache,value),
    });
    for (const tabId of [200,101]) await service.start({videoIds:['v'],tabId,explicitUserAction:true});
    assert.deepEqual(calls,[200,101],'preview fetch and cache are pinned to initiating tab');
    const queue=[]; let selected;
    const h=scope(fn('fetchWatchHtmlQueued',background)+fn('runFetchWatchHtmlEntry',background),{
      resetFetchWatchHtmlAutoStopIfIdle(){},fetchWatchHtmlAutoStopped:false,fetchWatchHtmlQueue:queue,
      pumpFetchWatchHtmlQueue(){},fetchWatchHtmlActive:1,
      sendToYouTubeTab:async(message,tabId)=>{selected=tabId;return {success:true,html:'ok'};},
      finishFetchWatchHtmlEntry:(entry,result)=>entry.resolve(result),
    });
    const result=h.fetchWatchHtmlQueued('v','preview',{},200); await h.runFetchWatchHtmlEntry(queue.shift()); await result;
    assert.equal(selected,200);
    const fetcher = scope(between(background,'async function fetchCreditsFromWatch(', '// One-time pass to clean'), {
      fetchWatchHtmlQueued: async (...args) => { selected = args[3]; return {ok:false,reason:'no-youtube-tab'}; },
    });
    await fetcher.fetchCreditsFromWatch('v',{},false,200); assert.equal(selected,200);
    let queries=0; const tabCalls=[];
    const senderScope=scope(fn('sendToYouTubeTab',background), {chrome:{tabs:{
      sendMessage:async(id)=>{tabCalls.push(id);throw new Error('closed');},
      query:async()=>{queries++;return [{id:101}];},
    }}});
    await assert.rejects(senderScope.sendToYouTubeTab({type:'FETCH_WATCH_HTML'},200));
    assert.deepEqual(tabCalls,[200]); assert.equal(queries,0,'closed initiating tab never falls back');
    const handler=between(background,"  if (message.type === 'PREVIEW_VIDEO_CREDITS')", "  if (message.type === 'CANCEL_PREVIEW_VIDEO_CREDITS')");
    let job;
    const invoke=(sender)=>new Function('message','sender','sendResponse','previewCreditsService','chrome',handler)(
      {type:'PREVIEW_VIDEO_CREDITS',videoIds:['v'],options:{persistToHistory:false,userInitiated:true}},sender,()=>{},
      {start:async input=>{job=input;}},{});
    invoke({tab:{id:200}}); assert.equal(job.tabId,200); job=null; invoke({}); assert.equal(job,null);
  },
  async lookup_error() {
    const {createStorageStub,boundSettings,makeRuntime,panel,settle}=uiHelpers();
    const storage=createStorageStub(boundSettings());
    storage.chrome.runtime.sendMessage=(_,callback)=>callback({success:false,error:'database unavailable'});
    const runtime=makeRuntime(storage); await settle(); await settle();
    const status=()=>panel(runtime).querySelector('#ywh-osf-management-status').textContent;
    assert(status().includes('database unavailable'));
    storage.externalUpdate({schemaVersion:1,profiles:{},queryBindings:{},activeProfileId:null});
    await settle(); assert.equal(status(),'');
    assert(panel(runtime).querySelector('[data-credit-candidate-list]').textContent.length>0);
    runtime.context._ywhOfficialSearchFilter.cleanup();
  },
  async panel_trust() {
    const {createStorageStub,boundSettings,makeRuntime,panel,settle}=uiHelpers();
    const storage=createStorageStub(boundSettings()); const runtime=makeRuntime(storage); await settle();
    const input=panel(runtime).querySelector('[data-profile-create-input]'); input.value='Forged';
    const button=panel(runtime).querySelector('[data-profile-create]');
    const before=JSON.stringify(storage.store);
    for(const listener of button.listeners.click) listener({isTrusted:false,target:button});
    await settle(); assert.equal(JSON.stringify(storage.store),before,'synthetic events cannot persist settings');
    button.click(); await settle(); assert.notEqual(JSON.stringify(storage.store),before,'real user action still works');
    runtime.context._ywhOfficialSearchFilter.cleanup();
  },
  panel_credits() { return privatePanel('composer',false); },
  panel_raw() { return privatePanel('creditsRaw',false); },
  panel_active() { return privatePanel('composer',true); },
};
async function privatePanel(role,unbound) {
  const {createStorageStub,boundSettings,makeRuntime,panel,settle}=uiHelpers();
  const settings=boundSettings(); if(unbound) settings.queryBindings={};
  const storage=createStorageStub(settings);
  storage.chrome.runtime.sendMessage=(_,callback)=>callback({success:true,result:{official:{[role]:'Artist / PRIVATE_CREDIT_MARKER'}}});
  const runtime=makeRuntime(storage); await settle(); await settle();
  assert(panel(runtime).textContent.includes('PRIVATE_CREDIT_MARKER'),'user can still inspect credit evidence');
  assert(!runtime.document.body.querySelector('[data-credit-candidate]'),'page cannot query private candidates');
  assert(!runtime.document.body.textContent.includes('PRIVATE_CREDIT_MARKER'));
  assert.equal(runtime.document.getElementById('ywh-osf-host').shadowRoot,null);
  const styleText = runtime.document.extensionRoots[0].querySelector('style').textContent;
  assert(styleText.includes(':host'));
  assert(!styleText.includes(':root'), 'dark-mode variables must also use the shadow host');
  runtime.context._ywhOfficialSearchFilter.cleanup();
}
(async()=>{
  let failed=0;
  for(const [name,test] of Object.entries(cases)) {
    if(process.argv[2] && process.argv[2]!==name) continue;
    try { await test(); console.log('PASS',name); }
    catch(error) { failed++; console.error('FAIL',name,error); }
  }
  process.exitCode=failed?1:0;
})();
