'use strict';
const assert = require('node:assert/strict');
const { test } = require('node:test');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const root = process.env.YWH_TEST_ROOT || path.join(__dirname, '..');
const content = fs.readFileSync(path.join(root, 'content.js'), 'utf8');
const fn = name => content.match(new RegExp(`  (?:async )?function ${name}\\([^]*?\\n  }`))[0];
function block(start, end) {
  const a = content.indexOf(start), b = content.indexOf(end, a);
  assert(a >= 0 && b > a);
  return content.slice(a, b);
}
function contentRuntime(pathname = '/', hideCompletedPlaylists = false) {
  const observers = [], scheduled = [];
  const scope = vm.createContext({
    location: { pathname }, contextInvalidated: false, enabled: true, watchLaterBadgeEnabled: false, watchHistoryLineEnabled: false,
    historyHideToggle: null, syncHistoryHideToggle() {},
    document: { body: {}, querySelectorAll: () => [] }, Node: { ELEMENT_NODE: 1 },
    ALL_CARD_SELECTORS: 'ytd-rich-item-renderer, ytd-video-renderer, yt-lockup-view-model, ytd-playlist-renderer, ytd-grid-playlist-renderer, ytd-radio-renderer, ytd-compact-video-renderer',
    HISTORY_CARD_SELECTOR: 'yt-lockup-view-model, ytd-video-renderer',
    SHORTS_SELECTORS: { reelShelf: 'ytd-reel-shelf-renderer', richShelf: 'ytd-rich-shelf-renderer' },
    isPlaylistCard: () => true, isHistoryPage: () => pathname === '/feed/history',
    clearTimeout() {}, setTimeout(fn) { scheduled.push(fn); return scheduled.length; },
    MutationObserver: class {
      constructor(callback) { this.callback = callback; observers.push(this); }
      observe(target, options) { this.target = target; this.options = options; this.active = true; }
      disconnect() { this.active = false; }
    },
  });
  vm.runInContext(block('  // Watched display settings', '  let recordWhileOff'), scope);
  scope.applyWatchedDisplaySettings({ hideCompletedPlaylists });
  vm.runInContext(block('  // Observe DOM mutations', '  // Listen for YouTube SPA navigation'), scope);
  return { scope, observer: observers[0], scheduled };
}
const domHelpers = fs.readFileSync(path.join(__dirname, 'verify_official_search_filter_dom.js'), 'utf8')
  .split('async function main() {')[0]
  .replace("path.join(ROOT, 'official_search_filter.js')", "path.join(process.env.YWH_TEST_ROOT || ROOT, 'official_search_filter.js')");
const { loadRuntime, MutationObserverStub, createCard } = new Function('require', '__dirname',
  domHelpers + '\nreturn { loadRuntime, MutationObserverStub, createCard };')(require, __dirname);
const settle = () => new Promise(resolve => setTimeout(resolve, 80));

test('REQ-1 official observer sleeps outside search and while disabled; resumes with href/text monitoring', async () => {
  const r = loadRuntime();
  let changed;
  r.context.chrome = { storage: {
    local: { get(key, cb) { cb(key === 'showSearchFilter' ? { showSearchFilter: true } : {}); } },
    onChanged: { addListener(fn) { changed = fn; }, removeListener() {} },
  } };
  r.location.pathname = '/watch'; r.location.href = 'https://www.youtube.com/watch?v=one';
  r.run();
  try {
    await settle();
    const active = () => MutationObserverStub.instances.filter(o => o.active);
    assert.equal(active().length, 0, 'non-search must have no body observer');
    const css = fs.readFileSync(path.join(root, 'official_search_filter.css'), 'utf8');
    assert.match(css, /body\[data-ywh-osf-active="true"\] \.ywh-osf-hidden\s*\{/,
      'detached hidden cards recycled outside search must not inherit hiding');
    assert.equal(r.document.body.getAttribute('data-ywh-osf-active'), 'false');
    r.location.pathname = '/results'; r.location.href = 'https://www.youtube.com/results?search_query=Artist';
    r.document.dispatch('yt-navigate-finish');
    assert.equal(active().length, 1);
    const observer = active()[0];
    assert.equal(r.document.body.getAttribute('data-ywh-osf-active'), 'true');
    assert.equal(observer.options.characterData, true, 'late channel text still needs classification');
    assert.deepEqual(Array.from(observer.options.attributeFilter), ['href']);
    const card = createCard(r.document, 'one', '/@fan', 'Fan');
    r.document.body.appendChild(card);
    observer.emit([{ type: 'childList', target: r.document.body, addedNodes: [card] }]);
    await settle();
    const panel = r.document.getExtensionElementById('ywh-osf-panel');
    assert.equal(panel.querySelector('[data-count-total]').textContent, '1');
    changed({ showSearchFilter: { newValue: false } }, 'local');
    assert.equal(active().length, 0);
    assert.equal(r.document.body.getAttribute('data-ywh-osf-active'), 'false');
    assert.equal(r.document.getExtensionElementById('ywh-osf-panel'), null);
    changed({ showSearchFilter: { newValue: true } }, 'local');
    assert.equal(active()[0], observer, 'reuse one observer across settings and navigation');
    assert.equal(r.document.body.getAttribute('data-ywh-osf-active'), 'true');
    card.classList.add('ywh-osf-hidden');
    card.remove(); // detached before navigation: cleanup cannot find this node
    r.location.pathname = '/@channel/videos';
    r.document.dispatch('yt-navigate-finish');
    assert.equal(active().length, 0);
    r.document.body.appendChild(card);
    assert.equal(r.document.body.getAttribute('data-ywh-osf-active'), 'false');
    r.location.pathname = '/results';
    r.document.dispatch('yt-navigate-finish');
    assert.equal(active()[0], observer);
  } finally { r.context._ywhOfficialSearchFilter.cleanup(); }
  assert.equal(MutationObserverStub.instances.filter(o => o.active).length, 0);
});

test('REQ-2 content characterData monitoring follows playlist setting and navigation', () => {
  for (const pathname of ['/', '/watch', '/results', '/feed/history', '/feed/playlists']) {
    for (const enabled of [false, true]) {
      const h = contentRuntime(pathname, enabled);
      assert.equal(h.observer.options.characterData === true, pathname === '/feed/playlists' && enabled, pathname);
      assert.equal(h.observer.options.childList, true);
      assert.equal(h.observer.options.subtree, true);
      assert.deepEqual(Array.from(h.observer.options.attributeFilter), pathname === '/watch' ? ['href', 'video-id'] : ['href']);
    }
  }
  const h = contentRuntime('/feed/playlists');
  h.scope.applyWatchedDisplaySettings({ hideCompletedPlaylists: true });
  assert.equal(h.observer.options.characterData, true, 'live enable');
  h.observer.callback([{ type: 'characterData', target: { parentElement: { closest: () => ({}) } }, addedNodes: [] }]);
  assert.equal(h.scheduled.length, 1, 'in-place playlist count update remains relevant');
  h.scope.applyWatchedDisplaySettings({ hideCompletedPlaylists: false });
  assert.equal(h.observer.options.characterData, false, 'live disable');
  h.scope.applyWatchedDisplaySettings({ hideCompletedPlaylists: true });
  Object.assign(h.scope, {
    invalidatePageState() {}, cancelBulkOperations() {}, resetPlaylistAllWatched() {}, videoRetryTimer: null,
    syncHistoryHideToggle() {}, clearWatchLaterBadges() {}, refreshWatchLaterBadges() {},
    clearWatchHistoryLine() {}, updateWatchHistoryLine() {},
    ensureQueueAllButton() {}, ensureWatchLaterButton() {}, showAllShorts() {}, showAllMovies() {},
    hideShortsCards() {}, hideMovieCards() {}, removeHarvestUI() {}, stopRecoPolling() {},
    attachVideoEndedListener() {}, startRecoPolling() {}, isHistoryPage: () => false, processPage() {}, getCurrentVideoId: () => '',
  });
  vm.runInContext(fn('onNavigateFinish'), h.scope);
  h.scope.location.pathname = '/watch'; h.scope.onNavigateFinish();
  assert.equal(h.observer.options.characterData, false, 'leave playlists');
  h.scope.location.pathname = '/feed/playlists'; h.scope.onNavigateFinish();
  assert.equal(h.observer.options.characterData, true, 'return to playlists');
});

test('REQ-3 added-node detection uses at most two selector calls and retains every card/shelf kind', () => {
  const h = contentRuntime();
  let calls = 0;
  h.observer.callback([{ type: 'childList', addedNodes: [{ nodeType: 1,
    matches() { calls++; return false; }, querySelector() { calls++; return null; } }] }]);
  assert.equal(h.scheduled.length, 0);
  assert(calls <= 2, `unrelated element performed ${calls} selector calls`);
  for (const tag of ['ytd-rich-item-renderer', 'ytd-video-renderer', 'ytd-compact-video-renderer',
    'yt-lockup-view-model', 'ytd-playlist-renderer', 'ytd-grid-playlist-renderer', 'ytd-radio-renderer',
    'ytd-reel-shelf-renderer', 'ytd-rich-shelf-renderer', 'ytd-playlist-video-renderer']) {
    for (const nested of [false, true]) {
      const before = h.scheduled.length;
      let selectors = 0;
      const match = selector => selector.split(',').map(s => s.trim()).includes(tag);
      h.observer.callback([{ type: 'childList', addedNodes: [{ nodeType: 1,
        matches(s) { selectors++; return !nested && match(s); },
        querySelector(s) { selectors++; return nested && match(s) ? {} : null; } }] }]);
      assert.equal(h.scheduled.length, before + 1, `${tag} nested=${nested}`);
      assert(selectors <= 2);
    }
  }
  h.scope.contextInvalidated = true;
  const before = h.scheduled.length;
  h.observer.callback([{ addedNodes: [{ nodeType: 1, matches: () => true }] }]);
  assert.equal(h.scheduled.length, before);
});
