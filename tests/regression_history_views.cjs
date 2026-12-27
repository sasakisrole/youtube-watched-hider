'use strict';

const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const read = name => fs.readFileSync(path.join(__dirname, '..', name), 'utf8');
function block(source, start, end) {
  const a = source.indexOf(start), b = source.indexOf(end, a);
  assert.ok(a >= 0 && b > a, start);
  return source.slice(a, b);
}

// Use the real popup, message handlers and DB methods with in-memory stores.
function importPage() {
  const helper = read('tests/verify_import_modes.js');
  const { makeFake, loadWatchedDb } = new Function('require', '__dirname',
    helper.slice(0, helper.indexOf('async function testReplace()')) +
    '\nreturn {makeFake, loadWatchedDb};')(require, __dirname);
  const row = { videoId: 'first', watchedAt: 100, playCount: 1 };
  const { idb, stores } = makeFake([row], []);
  const db = loadWatchedDb(idb);
  db.getAllIds = async () => [...stores.watchedVideos.keys()];
  let receive;
  new Function('WatchedDB', 'chrome', 'setTimeout', read('offscreen.js'))(
    db, { runtime: { onMessage: { addListener(fn) { receive = fn; } } } }, () => {});
  const actions = [], dialogs = [], messages = [];
  const scope = {
    chrome: { runtime: { getManifest: () => ({ version: 'test' }) } },
    storageLocalGet: async defaults => defaults,
    CreditTarget: require('../credit_target'),
    sendToOffscreenDb(op, payload) {
      if (op === 'OFFSCREEN_CREATE_EXPORT_BLOB') return { blobUrl: 'mock' };
      if (op === 'OFFSCREEN_REVOKE_BLOB') return {};
      return new Promise((resolve, reject) => {
        receive({ target: 'offscreen-db', op, ...payload }, {}, response => {
          if (response.success) resolve(response.result);
          else reject(new Error(response.error));
        });
      });
    },
    getPreDestructiveBackupFilename: () => 'backup',
    downloadUrl() { actions.push('download'); scope.duringDownload?.(); return 1; },
    waitForDownloadSettled: async () => ({ state: 'complete' }),
    restoreNonRoleNames() { actions.push('names'); },
    getReplaceImportedLikedMeta: () => null,
    storageLocalSetChecked() { actions.push('meta'); },
    broadcastCacheInvalidated() { actions.push('broadcast'); },
  };
  const handle = vm.runInNewContext('(function(message, sendResponse) {' +
    block(read('background.js'), "  if (message.type === 'IMPORT_DIFF')", "  if (message.type === 'DELETE_VIDEO')") +
    '})', scope);
  const popup = read('tests/verify_i18n_popup_dynamic.js');
  const boot = new Function('source', 'vm', block(popup, 'function boot(', 'const english = boot') +
    'return boot;')(read('popup.js'), vm);
  const { context, elements } = boot(null);
  context.confirm = text => { dialogs.push(text); return true; };
  context.chrome.runtime.sendMessage = (message, callback) => {
    if (['IMPORT_DIFF', 'REPLACE_IMPORT'].includes(message.type)) {
      messages.push(new Promise(resolve => handle(message, result => { callback(result); resolve(result); })));
    }
  };
  context.FileReader = class {
    readAsText() { this.onload({ target: { result: JSON.stringify([row]) } }); }
  };
  async function flush() {
    const results = [];
    while (messages.length) results.push(await messages.shift());
    return results;
  }
  return { stores, actions, dialogs, scope, elements,
    async select() { elements.fileInput.listeners.change({ target: { files: [{}] } }); await flush(); },
    async replace() { elements.importReplaceBtn.listeners.click(); return (await flush())[0]; },
  };
}

test('replace refreshes the preview and waits for another confirmation after a new watch', async () => {
  const h = importPage();
  await h.select();
  h.stores.watchedVideos.set('new', { videoId: 'new', watchedAt: 200 });
  const result = await h.replace();
  assert.equal(result.success, false);
  assert.deepEqual(h.actions, []);
  assert.equal(h.stores.watchedVideos.has('new'), true);
  assert.equal(h.elements.importModePanel.style.display, 'block');
  assert.match(h.elements.importDiffSummary.textContent, /1 件削除/);
  assert.equal(h.dialogs.length, 1);
  assert.match(h.dialogs[0], /視聴履歴 0 件/);
  assert.equal((await h.replace()).success, true);
  assert.match(h.dialogs[1], /視聴履歴 1 件/);
  assert.equal(h.stores.watchedVideos.has('new'), false);
  assert.deepEqual(h.actions, ['download', 'names', 'meta', 'broadcast']);
});

test('replace detects same-ID edits and likes added during backup before any write', async () => {
  for (const change of ['play', 'like']) {
    const h = importPage();
    await h.select();
    h.scope.duringDownload = () => {
      if (change === 'play') h.stores.watchedVideos.get('first').playCount++;
      else h.stores.likedVideos.set('like', { videoId: 'like' });
    };
    assert.equal((await h.replace()).success, false);
    assert.deepEqual(h.actions, ['download']);
    assert.equal(h.stores.watchedVideos.get('first').playCount, change === 'play' ? 2 : 1);
    assert.equal(h.stores.likedVideos.size, change === 'like' ? 1 : 0);
    assert.equal(h.elements.importModePanel.style.display, 'block');
  }
});

test('returning to Trends after deletion redraws both charts and undo restores them', async () => {
  const nodes = {}, events = {}, charts = {};
  const element = id => nodes[id] ||= { id, style: {}, classList: { toggle() {}, add() {}, remove() {} },
    addEventListener(type, fn) { this[type] = fn; } };
  const tab = element('trends');
  tab.dataset = { aztab: 'trends' };
  element('azTrendsPanel').style.display = 'none';
  const allData = [{ videoId: 'first', watchedAt: Date.now() }];
  const noop = () => {};
  const scope = vm.createContext({
    allData, sortedCache: allData.slice(), renderedCount: 1, historySortCache: null,
    totalCountEl: {}, totalCountOfEl: {}, undoToast: {}, undoToastText: {}, undoToastBtn: element('undo'),
    setTimeout: noop, clearTimeout: noop, Event,
    document: { getElementById: element, querySelectorAll: selector => selector === '.az-tab' ? [tab] : [], addEventListener: noop },
    addEventListener(type, fn) { events[type] = fn; },
    dispatchEvent(event) { events[event.type]?.(); },
    getComputedStyle: () => ({ getPropertyValue: () => '' }),
    Chart: class { constructor(el, options) { charts[el.id] = options.data.datasets[0].data; } destroy() {} },
    buildChannelCount: () => new Map(), buildArtistCount: () => new Map(), buildMusicCount: noop,
    loadLikedMeta: noop, loadLiked: noop, refreshLikedViews: noop, loadNativeNames: noop,
    renderOfficialProfileCandidates: noop, renderReleaseSplit: noop, renderArtists: noop,
    renderChannels: noop, renderKeywords: noop, renderCredits: noop, renderLikedPanel: noop,
    renderPrompt: noop, currentCreditSource: 'topic',
  });
  scope.window = scope;
  const analyzer = read('analyzer.js');
  vm.runInContext(read('trends.js') +
    block(read('history.js'), 'function historyMessage(', '// Build a single video row element') +
    block(analyzer, '  async function runAnalysis()', '  // Sync liked playlist button') +
    block(analyzer, '  // Toggle between list view and analyze view', '})();'), scope);
  element('toggleAnalyze').click();
  tab.click();
  assert.equal(charts.trChartTotal.at(-1), 1);
  element('toggleAnalyze').click();
  scope.deleteVideo(allData[0], { isConnected: true });
  element('toggleAnalyze').click();
  await new Promise(resolve => setImmediate(resolve));
  assert.equal(element('trAllTime').textContent, '0');
  assert.equal(charts.trChartTotal.length, 0);
  assert.equal(charts.trChartDaily.length, 0);
  element('undo').click();
  await new Promise(resolve => setImmediate(resolve));
  assert.equal(charts.trChartTotal.at(-1), 1);
  assert.equal(charts.trChartDaily.at(-1), 1);
});
