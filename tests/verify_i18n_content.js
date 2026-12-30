// Run: node tests/verify_i18n_content.js
// Execute shipped display functions with a small DOM and Chrome catalog stub.
const assert = require('assert/strict');
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const read = p => fs.readFileSync(path.join(__dirname, '..', p), 'utf8');
const source = read('content.js');
const ja = JSON.parse(read('_locales/ja/messages.json'));
const en = JSON.parse(read('_locales/en/messages.json'));
const keys = [...new Set([...source.matchAll(/contentMessage\('([^']+)'/g)].map(m => m[1]))];
assert(keys.length > 0, 'content.js must use localized display keys');
const slots = s => [...s.matchAll(/\$(\d+)/g)].map(m => m[1]).sort();
for (const key of keys) {
  assert(ja[key] && en[key], `missing ja/en key: ${key}`);
  assert.deepEqual(slots(ja[key].message), slots(en[key].message), key);
}
function fn(name) {
  const match = source.match(new RegExp(`  (?:async )?function ${name}\\([^]*?\\n  }`));
  assert(match, `missing function ${name}`);
  return match[0];
}
const names = ['contentMessage', 'showReloadNotice', 'showImportToast', 'renderHarvestStatus',
  'ensureHarvestUI', 'buildBulkConfirmMessage', 'updateQueueButtonLabel', 'onQueueAllClick',
  'updateWatchLaterButtonLabel', 'onWatchLaterClick', 'searchLoadAllLabel', 'renderWatchLaterBadges', 'syncWatchLaterHideToggle', 'syncHistoryHideToggle',
  'syncPlaylistHideToggle', 'placePlaylistHideToggle', 'formatWatchHistoryDate', 'formatWatchHistoryLine'];
function boot(locale) {
  const output = [], calls = new Set(), nodes = [];
  const actionCards = [{ id: 'one', isConnected: true }, { id: 'two', isConnected: true }];
  function element() {
    const children = {}, el = { isConnected: true, style: {}, appendChild() {}, setAttribute() {}, addEventListener() {}, remove() {},
      querySelector: s => children[s] ||= element() };
    for (const prop of ['textContent', 'innerHTML']) Object.defineProperty(el, prop, {
      set(value) { this['_' + prop] = value; output.push(value); }, get() { return this['_' + prop]; }
    });
    nodes.push(el);
    return el;
  }
  const scope = { document: { addEventListener() {}, removeEventListener() {}, createElement: element, getElementById: () => null, body: element(), head: element() },
    chrome: {}, location: { reload() {} }, console, setTimeout() {}, clearTimeout() {}, requestAnimationFrame: cb => cb(),
    confirm: text => { output.push(text); return true; }, sleep: async () => {},
    getBulkPageContext: () => 'watch', findQueueableCards: () => actionCards, findWatchLaterableCards: () => actionCards,
    seedQueueWithCurrentVideo: async () => {}, queueOneCard: async c => ({ ok: c === actionCards[0] }),
    watchLaterOneCard: async c => ({ ok: c === actionCards[0] }), isHistoryPage: () => true,
    startHarvest() {}, stopHarvest() {}, element };
  if (locale !== null) scope.chrome.i18n = { getMessage(key, values = []) {
    calls.add(key);
    if (locale === 'throws') throw new Error('Extension context invalidated');
    if (!locale[key]) return '';
    // Expand named placeholders first, as chrome.i18n does.
    const message = locale[key].message.replace(/\$(\w+)\$/g, (m, name) =>
      locale[key].placeholders?.[name.toLowerCase()]?.content ?? m);
    assert.equal(values.length, Math.max(0, ...slots(message).map(Number)), key);
    assert(values.every(v => typeof v === 'string'));
    return message.replace(/\$(\d+)/g, (_, n) => values[n - 1]);
  } };
  vm.createContext(scope);
  require('./action_button_harness').install(scope, source);
  require('./page_lifecycle_harness').install(scope, source);
  vm.runInContext(`
    let contextInvalidated = false, harvestMode = true;
    const reloadNoticeId = 'reload', BULK_LARGE_COUNT_THRESHOLD = 100;
    const toastState = { el: null, count: 0, timer: null };
    const harvest = { ui: null, running: false, added: 0, scanned: 0, noNewStreak: 0 };
    let playlistHideToggle = null, enabled = true, playlistHideOn = false;
    const shouldHideOnPlaylist = () => playlistHideOn, onPlaylistHideToggleClick = () => {};
    let queueAllBtn = element(), watchLaterBtn = element();
    let queueInProgress = false, watchLaterResult = null, searchWatchLaterSingleInProgress = 0, watchLaterInProgress = false, queueAbort = false, watchLaterAbort = false;
    let queueButtonContext = null, watchLaterButtonContext = null;
    let queueRunGeneration = 0, watchLaterRunGeneration = 0;
    const watchLaterBadgeEnabled = true, watchLaterBadgeIds = new Set(['one']);
    let historyHideToggle = null; const onHistoryHideToggleClick = () => {}, watchedDisplaySettings = { hideOnHistory: false };
    document.querySelector = () => homeGrid;
    let hideWatchLaterOnSearch = false, hideWatchLaterOnHome = false, watchLaterPageSnapshot = null, watchLaterHideToggle = null;
    const onWatchLaterHideToggleClick = () => {};
    const homeGrid = { children: [{ id: 'contents' }], insertBefore() {} }, homePage = { querySelector: () => homeGrid };
    const searchRow = { children: [{ tagName: 'YTD-SECTION-LIST-RENDERER' }], insertBefore() {} }, searchPage = { querySelector: () => ({ parentNode: searchRow }) };
    const watchLaterBadges = new Map(), searchWatchLaterCardButtons = new Map();
    const WATCH_LATER_BADGE_CLASS = 'ywh-watch-later-badge', WATCH_LATER_BADGE_HOST = 'meta', WATCH_LATER_BADGE_THUMBNAIL = 'thumb', WATCH_LATER_FRAME_CLASS = 'frame', WATCH_LATER_BADGE_TEXT_HOST = 'meta';
    const badgeCard = { dataset: {}, appendChild() {}, querySelector: () => null };
    const getSearchWatchLaterCards = () => [badgeCard], getCardVideoId = () => 'one';
    const isWatchLaterBadgePage = () => true;
    ${names.map(fn).join('\n')}
    const originalMessage = contentMessage;
    contentMessage = (key, fallback, values) => {
      const result = originalMessage(key, fallback, values);
      if (${locale !== en}) {
        if (result !== fallback) throw new Error('Legacy fallback changed: ' + key);
      }
      return result;
    };
  `, scope);
  return { scope, output, calls, run: s => vm.runInContext(s, scope) };
}
(async () => {
  for (const locale of [en, ja, {}, null, 'throws']) {
    const app = boot(locale);
    app.scope.location.pathname = '/results';
    app.run('showReloadNotice(); ensureHarvestUI(); renderWatchLaterBadges(); placePlaylistHideToggle(element()); playlistHideOn = true; syncPlaylistHideToggle(); syncHistoryHideToggle(); syncWatchLaterHideToggle(homePage, null, 3); hideWatchLaterOnHome = true; syncWatchLaterHideToggle(homePage, null, 3); syncWatchLaterHideToggle(null, searchPage, 3);');
    app.output.push(...app.run(`[formatWatchHistoryLine(null),
      formatWatchHistoryLine({ playCount: 0, watchedAt: 100, firstWatchedAt: 100 }),
      formatWatchHistoryLine({ playCount: 3, watchedAt: 100, firstWatchedAt: 100 })]`));
    for (const n of [0, 1, 2, 1234]) {
      app.run(`showImportToast(${n}); harvest.added = ${n}; harvest.scanned = ${n};
        harvest.running = true; harvest.noNewStreak = 0; renderHarvestStatus();
        harvest.noNewStreak = 2; renderHarvestStatus(); harvest.running = false;
        harvest.endReason = 'auto'; renderHarvestStatus(); harvest.endReason = 'user'; renderHarvestStatus();
        updateQueueButtonLabel(); updateWatchLaterButtonLabel();
        queueButtonContext = watchLaterButtonContext = 'playlist';
        updateQueueButtonLabel(); updateWatchLaterButtonLabel();
        queueButtonContext = watchLaterButtonContext = null;`);
      app.output.push(app.run('searchLoadAllLabel()'), app.run(`searchLoadAllLabel(${n})`));
      for (const kind of ['queue', 'watchLater']) for (const context of ['watch', 'channel', 'playlist']) {
        app.output.push(app.run(`buildBulkConfirmMessage('${kind}', ${n}, '${context}')`));
      }
    }
    await app.run('onQueueAllClick()');
    await app.run('onWatchLaterClick()');
    app.scope.queueOneCard = app.scope.watchLaterOneCard = async () => ({ ok: true });
    await app.run('onQueueAllClick()');
    await app.run('onWatchLaterClick()');
    app.scope.watchLaterOneCard = async () => ({ ok: false, reason: 'no-reply' });
    await app.run('onWatchLaterClick()');
    await app.run('queueInProgress = true; onQueueAllClick()');
    await app.run('watchLaterInProgress = true; onWatchLaterClick()');
    if (locale === en) {
      for (const text of app.output) assert(!/[\u3040-\u30ff\u3400-\u9fff]|undefined|\$\d/.test(text), text);
      for (const key of keys) assert(app.calls.has(key), `display key not exercised: ${key}`);
      assert(app.output.includes('Added to watched: +1'));
      assert(app.output.includes('Done: 1 added / 1 failed'));
      assert(app.output.includes('Done: 2 added'));
      assert(app.output.includes('Done: 0 added / stopped: no reply from YouTube'));
    } else {
      assert(app.output.includes('+1件 視聴済みに取り込み'));
      assert(app.output.includes('追加中 1/2(クリックで中止)'));
      assert(app.output.includes('追加中 1/2（クリックで中止）'));
      assert(app.output.includes('完了: 1件追加 / 1件失敗'));
      assert(app.output.includes('完了: 2件追加'));
      assert(app.output.includes('再読み込み'));
      assert(app.output.includes('中止中...'));
    }
  }
  console.log(`PASS content i18n: ${keys.length} keys, substitutions, real displays, Japanese fallbacks`);
})().catch(error => { console.error(error); process.exitCode = 1; });
