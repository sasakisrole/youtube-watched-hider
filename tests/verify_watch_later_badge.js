'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const WatchLaterCore = require('../watch_later_core.js');

const read = file => fs.readFileSync(path.join(__dirname, '..', file), 'utf8').replace(/\r\n/g, '\n');
let content = read('content.js');
let background = read('background.js');
const mutate = process.argv.find(arg => arg.startsWith('--mutate='))?.slice(9);
const A = 'aaaaaaaaaaa', B = 'bbbbbbbbbbb', C = 'ccccccccccc';

function edit(source, from, to) {
  assert.equal(source.split(from).length, 2, 'mutation anchor must occur once');
  return source.replace(from, to);
}

if (mutate === 'REQ-1') {
  content = edit(content, 'if (!watchLaterBadgeIds.has(getCardVideoId(card))) continue;', '');
}
if (mutate === 'REQ-1-home') {
  content = edit(content, "const home = show && location.pathname === '/' && document.querySelector", "const home = null && document.querySelector");
}
if (mutate === 'REQ-2') {
  background = edit(background, "'watchLaterBadges.v1.' + authUser + '.' + encodeURIComponent(accountKey)", "'watchLaterBadges.v1.'");
}
if (mutate === 'REQ-3-add') {
  content = edit(content, "type: 'WATCH_LATER_ADDED', ...badgeAccount", "type: 'NO_UPDATE', ...badgeAccount");
}
if (mutate === 'REQ-3-remove') {
  background = edit(background, 'void updateWatchLaterBadgeCache(account, row.videoId, false).catch(() => {});', '');
}
if (mutate === 'REQ-4') {
  background = edit(background, 'async function refreshWatchLaterBadgeCache(key, tabId, documentId, edits) {',
    'async function refreshWatchLaterBadgeCache(key, tabId, documentId, edits) { lastWatchLaterScan = null;');
}
if (mutate === 'REQ-4-fingerprint') {
  background = edit(background, 'async function refreshWatchLaterBadgeCache(key, tabId, documentId, edits) {',
    'async function refreshWatchLaterBadgeCache(key, tabId, documentId, edits) { await writeWatchLaterFingerprint([]);');
}
if (mutate === 'REQ-5') {
  content = edit(content, 'if (enabled === watchLaterBadgeEnabled) return;', 'if (!enabled || enabled === watchLaterBadgeEnabled) return;');
}
if (mutate === 'REQ-8') {
  background = edit(background, "&& ctx.path !== '/watch' ", '');
}
if (mutate === 'REQ-8-toggle') {
  content = edit(content, "(location.pathname === '/watch' && watchLaterBadgeRelated)", "location.pathname === '/watch'");
}
if (mutate === 'REQ-9') {
  background = edit(background, "&& ctx.path !== '/playlist')", ')');
}
if (mutate === 'REQ-9-own-list') {
  content = edit(content, "return !!listId && listId !== 'WL';", 'return !!listId;');
}
if (mutate === 'REQ-10-visit') {
  content = edit(content, 'watchLaterPageSnapshot ??=', 'watchLaterPageSnapshot =');
}
if (mutate === 'REQ-10-home') {
  content = edit(content, '!!search && hideWatchLaterOnSearch', 'hideWatchLaterOnHome');
}
if (mutate === 'REQ-10-recycle') {
  content = edit(content, 'hiddenChanged = true;\n      delete card.dataset.watchLaterHidden;\n      watchLaterBadges', 'hiddenChanged = true;\n      watchLaterBadges');
}
if (mutate === 'REQ-5-worker') {
  background = edit(background, 'if (!Number.isInteger(tabId) || !await watchLaterBadgesEnabled())', 'if (!Number.isInteger(tabId))');
}

function section(source, first, next) {
  const start = source.indexOf(first), end = source.indexOf(next, start + first.length);
  assert(start >= 0 && end > start, first);
  return source.slice(start, end);
}

function contentFunction(name) {
  const result = content.match(new RegExp('^  (?:async )?function ' + name + '\\([^]*?^  }', 'm'));
  assert(result, name);
  return result[0];
}

function node(tag) {
  return {
    tag, isConnected: true, dataset: {}, children: [],
    classes: new Set(),
    classList: { add() {}, remove() {} },
    setAttribute() {}, addEventListener() {},
    closest() { return null; },
    appendChild(child) { this.children.push(child); },
    remove() { this.isConnected = false; },
  };
}

function makeCard(tag, videoId, { collection = false, nested = false } = {}) {
  const metadata = node('meta');
  const thumbnail = node('yt-thumbnail-view-model');
  thumbnail.classList = { add: c => thumbnail.classes.add(c), remove: c => thumbnail.classes.delete(c) };
  for (const child of [metadata, thumbnail]) {
    const append = child.appendChild;
    child.appendChild = function (c) { c.parentElement = this; append.call(this, c); };
  }
  const card = {
    ...node(tag), videoId, metadata, thumbnail, collection,
    parentElement: { closest: selector => nested && selector === 'ytd-rich-item-renderer' ? {} : null },
    querySelectorAll: () => [],
    querySelector(selector) {
      if (selector.startsWith('a[')) return { href: 'https://www.youtube.com/watch?v=' + this.videoId };
      if (selector.startsWith('yt-thumbnail-view-model')) return thumbnail;
      if (selector.startsWith('#meta')) return metadata;
      if (selector.startsWith('button[aria-label')) return { click() {} };
      return null;
    },
  };
  return card;
}

const drain = () => new Promise(resolve => setImmediate(resolve));
const row = (videoId, setVideoId = 'set-' + videoId) => ({ playlistVideoRenderer: { videoId, setVideoId } });
const payload = items => ({ playlistVideoListRenderer: { contents: items } });
const more = { continuationItemRenderer: { continuationEndpoint: { continuationCommand: { token: 'continuation' } } } };

function setup(ja) {
  const tabs = new Map();
  const storage = { watchLaterFingerprint: [{ videoId: C, setVideoId: 'sentinel' }] };
  const local = { showWatchLaterBadge: true };
  const dbLookups = [], proxyCalls = [], broadcasts = [], writes = [];
  let enabled = true, now = 10_000, removeStatus = 'STATUS_SUCCEEDED', hold;
  const worker = vm.createContext({
    WatchLaterCore,
    Date: { now: () => now },
    storageLocalGet: async () => ({ showWatchLaterBadge: enabled }),
    sendToOffscreenDb: async (...args) => { dbLookups.push(args); throw new Error('DB is unavailable'); },
    chrome: { storage: {
      session: {
        async get(key) { return { [key]: structuredClone(storage[key]) }; },
        async set(values) { writes.push(...Object.keys(values)); Object.assign(storage, structuredClone(values)); },
      },
      local: {
        async get(key) { return key === null ? structuredClone(local) : { [key]: structuredClone(local[key]) }; },
        async set(values) { writes.push(...Object.keys(values)); Object.assign(local, structuredClone(values)); },
        async remove(keys) { for (const key of keys) delete local[key]; },
      },
    } },
    broadcastToYouTubeTabs(message) {
      broadcasts.push(message);
      for (const tab of tabs.values()) tab.receive(message);
    },
    async sendToYouTubeTab(message, tabId, documentId) {
      const tab = tabs.get(tabId);
      assert(tab, 'must use an explicit requesting tab');
      if (documentId) assert.equal(documentId, 'document-' + tabId);
      if (message.type === 'GET_WATCH_LATER_BADGE_CONTEXT' || message.type === 'GET_YOUTUBE_SYNC_CONTEXT') {
        let ctx;
        tab.receive(message, {}, value => { ctx = value; });
        return { ...ctx, tabId };
      }
      proxyCalls.push({ tabId, type: message.type, authUser: message.authUser, body: message.body });
      if (message.type === 'FETCH_INNERTUBE_EDIT_PLAYLIST') return { success: true, data: { status: removeStatus } };
      if (hold && message.type === 'FETCH_PLAYLIST_HTML') await hold;
      assert.equal(message.authUser, tab.authUser);
      if (message.type === 'FETCH_PLAYLIST_HTML') {
        assert.equal(message.listId, 'WL');
        return { success: true, html: tab.config + ';ytInitialData = ' + JSON.stringify(payload(tab.items)) + ';' };
      }
      assert.equal(message.type, 'FETCH_INNERTUBE_BROWSE');
      if (message.body.continuation) return { success: false, reason: 'http-503' };
      assert.equal(message.body.browseId, 'VLWL');
      return { success: true, data: payload(tab.items) };
    },
  });
  const listener = section(background, "  if (message.type === 'GET_WATCH_LATER_BADGES'", "  if (message.type === 'SCAN_WATCH_LATER'");
  vm.runInContext(
    section(background, 'function findFirstContinuationToken(', '// Parses ytInitialData from the playlist HTML') +
    section(background, 'let lastWatchLaterScan =', '// Round C: remove exactly ONE row') +
    '\nfunction receive(message, sender, sendResponse) {\n' + listener + '\n}\n' +
    "lastWatchLaterScan = { marker: 'deletion scan' }; lastWatchLaterFingerprint = ['memory fingerprint'];",
    worker,
  );

  function addTab(id, page, key, cards, items, search = '') {
    const tab = { id, page, key, items, authUser: '0', requests: [], menuClicks: 0 };
    Object.defineProperty(tab, 'config', { get: () => 'ytcfg.set(' + JSON.stringify({
      LOGGED_IN: true, SESSION_INDEX: tab.authUser, DATASYNC_ID: tab.key,
      INNERTUBE_CLIENT_VERSION: 'test',
    }) + ')' });
    const location = { pathname: page, search, origin: 'https://www.youtube.com', href: 'https://www.youtube.com' + page };
    const menu = { textContent: 'Save to Watch Later', querySelector: () => null, click() { tab.menuClicks++; } };
    const selectors = [];
    const document = {
      hidden: false,
      get scripts() { return [{ textContent: tab.config }]; },
      get documentElement() { return { innerHTML: '<script>' + tab.config + '</script>' }; },
      querySelector(selector) {
        if (selector !== 'ytd-search' && !selector.includes('page-subtype="home"')) return null;
        return { querySelector: () => null, querySelectorAll(cardSelector) {
          selectors.push([selector, cardSelector]);
          return cards.filter(card => cardSelector.split(', ').includes(card.tag));
        } };
      },
      querySelectorAll(selector) {
        if (selector === 'ytd-watch-next-secondary-results-renderer') {
          return page !== '/watch' ? [] : [{ querySelectorAll(cardSelector) {
            selectors.push([selector, cardSelector]);
            return cards.filter(card => cardSelector.split(', ').includes(card.tag));
          } }];
        }
        if (selector.startsWith('ytd-playlist-video-list-renderer ')) {
          return cards.filter(card => selector.split(', ').some(part => part.endsWith(' ' + card.tag)));
        }
        return tab.noMenu ? [] : [menu];
      },
      body: { click() {} },
      createElement: node,
    };
    const client = vm.createContext({
      document, location, URL, URLSearchParams, contextInvalidated: false, DBClient: {},
      SELECTORS: { videoLink: 'a[href*="/watch?v="]' },
      videoIdByHref: new Map(),
      isPlaylistCard: card => card.collection,
      findCardByVideoId: id => cards.find(card => card.videoId === id),
      isShownMenuItem: () => true,
      watchLaterSaves: Promise.resolve(), waitForYouTubeToast: async () => tab.toast ?? 'saved',
      sleep: async () => {},
      setTimeout: () => 1,
      clearTimeout() {},
      scheduleSearchBulkRefresh() {},
      styleActionButton() {},
      setActionButtonLabel(button, icon, label, { state = 'ready' } = {}) {
        button.icon = icon;
        button.textContent = label;
        button.dataset.ywhActionState = state;
      },
      chrome: { i18n: { getMessage: key => ja[key]?.message || '' } },
      sendRuntimeMessage(message, callback) {
        tab.requests.push(message);
        if (!worker.receive(message, { tab: { id }, documentId: 'document-' + id }, callback)) callback();
      },
    });
    vm.runInContext(
      section(content, '  // Page response lifecycle: begin', '  // Page response lifecycle: end') +
      section(content, '  const PLAYLIST_ROW_SELECTOR =', '  let playlistRefreshRunning') +
      section(content, '  const SEARCH_WATCH_LATER_CARD_SELECTOR', '  function searchLoadAllLabel(') +
      ['contentMessage', 'getCardVideoId', 'getVideoIdFromHref', 'getYouTubeSyncContext', 'getWatchLaterBadgeContext',
        'ensureSearchWatchLaterCardButtons', 'onMessage', 'watchLaterOneCard', 'saveToWatchLater', 'isYouTubeErrorToast', 'getCurrentPlaylistId'].map(contentFunction).join('\n') +
      '\nlet enabled = true, queueInProgress = false, watchLaterInProgress = false;' +
      '\nfunction searchButtons() { ensureSearchWatchLaterCardButtons(getSearchWatchLaterCards()); return searchWatchLaterCardButtons; }',
      client,
    );
    tab.selectors = selectors;
    tab.receive = client.onMessage;
    tab.refresh = client.refreshWatchLaterBadges;
    tab.toggle = client.setWatchLaterBadgeEnabled;
    tab.toggleRelated = client.setWatchLaterBadgeRelated;
    tab.render = client.renderWatchLaterBadges;
    tab.hideOnHome = client.setHideWatchLaterOnHome;
    tab.hideOnSearch = client.setHideWatchLaterOnSearch;
    tab.reopen = () => { client.clearWatchLaterBadges(); client.refreshWatchLaterBadges(); };
    tab.master = value => { vm.runInContext('enabled = ' + value, client); client.renderWatchLaterBadges(); };
    tab.buttons = client.searchButtons;
    tab.send = message => new Promise(resolve => client.sendRuntimeMessage(message, resolve));
    tab.add = client.watchLaterOneCard;
    tabs.set(id, tab);
    return tab;
  }

  function remove(tab, videoId, rows = []) {
    return worker.sendWatchLaterRemoval({
      syncSessionId: 'scan', tabId: tab.id, authUser: tab.authUser, accountKey: '', rows,
    }, { videoId, setVideoId: 'set-' + videoId });
  }
  return {
    addTab, storage, dbLookups, proxyCalls, broadcasts, writes, remove,
    state: () => vm.runInContext('JSON.stringify([lastWatchLaterScan, lastWatchLaterFingerprint])', worker),
    setEnabled(value) { enabled = value; },
    local,
    run: code => vm.runInContext(code, worker),
    ageCache() { now += 61 * 60_000; },
    setRemoveStatus(status) { removeStatus = status; },
    holdRefresh() { let resume; hold = new Promise(resolve => { resume = resolve; }); return resume; },
  };
}

const catalog = locale => JSON.parse(read('_locales/' + locale + '/messages.json'));
const ja = catalog('ja'), en = catalog('en');
if (mutate === 'REQ-6') delete en.content_watchLaterBadge;
// The card's own thumbnail is framed and the badge sits in its text, not on the image.
const marked = card => card.thumbnail.classes.has('ywh-watch-later-frame') && card.metadata.children.some(child =>
  child.isConnected && child.className?.endsWith('ywh-watch-later-badge'));
const ids = response => Array.from(response.videoIds || []);

const cases = {
  async 'REQ-1'() {
    const app = setup(ja);
    for (const [index, page, type] of [[1, '/results', 'ytd-video-renderer'], [2, '/', 'ytd-rich-item-renderer']]) {
      const member = makeCard(type, A), other = makeCard('yt-lockup-view-model', B);
      const modern = makeCard('yt-lockup-view-model', A), collection = makeCard(type, A, { collection: true });
      const tab = app.addTab(index, page, 'Alice', [member, other, modern, collection], [row(A), more]);
      tab.toggle(true);
      await drain();
      assert(marked(member) && marked(modern), page + ' marks both video card layouts with partial data');
      assert(!marked(other) && !marked(collection), page + ' skips other videos and collections');
      assert(!member.thumbnail.children.length && member.metadata.children.some(node => node.icon === 'clock' && node.textContent === '後で見る済み'));
      if (page === '/results') {
        const buttons = tab.buttons();
        assert.equal(buttons.get(member).button.dataset.ywhActionState, 'done');
        assert.equal(buttons.get(member).button.disabled, true);
        assert.equal(buttons.get(other).button.dataset.ywhActionState, 'ready');
      }
      member.videoId = B;
      tab.render();
      assert(!marked(member), page + ' clears a recycled card');
    }
    assert.equal(app.proxyCalls.length, 2, 'partial positives are reused across tabs under the normal TTL');
  },
  async 'REQ-2'() {
    const app = setup(ja);
    const alice = app.addTab(1, '/', 'Alice', [], [row(A)]);
    const bobCard = makeCard('ytd-video-renderer', A);
    const bob = app.addTab(2, '/results', 'Bob', [bobCard], [row(B)]);
    assert.deepEqual(ids(await alice.send({ type: 'GET_WATCH_LATER_BADGES' })), [A]);
    bob.toggle(true);
    await drain();
    assert(!marked(bobCard), 'same authUser index with a different account key');
    assert.deepEqual(ids(await bob.send({ type: 'GET_WATCH_LATER_BADGES' })), [B]);
    bob.authUser = '1';
    assert.deepEqual(ids(await bob.send({ type: 'GET_WATCH_LATER_BADGES', cacheOnly: true })), []);
    assert(!app.proxyCalls.some(call => call.tabId === 2 && call.authUser !== '0'));
    const resume = app.holdRefresh();
    app.ageCache();
    const pending = alice.send({ type: 'GET_WATCH_LATER_BADGES' });
    await drain();
    alice.key = 'Carol';
    resume();
    await pending;
    assert.deepEqual(ids(await alice.send({ type: 'GET_WATCH_LATER_BADGES', cacheOnly: true })), []);
  },
  async 'REQ-3'() {
    const app = setup(ja);
    const member = makeCard('ytd-video-renderer', B), homeCard = makeCard('ytd-rich-item-renderer', B);
    const tab = app.addTab(1, '/results', 'Alice', [member], [row(A)]);
    const home = app.addTab(2, '/', 'Alice', [homeCard], [row(A)]);
    tab.toggle(true);
    home.toggle(true);
    await drain();
    assert(!marked(member) && !marked(homeCard));
    const navigationReads = app.proxyCalls.length;
    tab.noMenu = true;
    assert.equal((await tab.add(member)).ok, false);
    await drain();
    assert(!marked(member), 'a failed add cannot set membership');
    tab.noMenu = false;
    tab.receive({ type: 'WATCH_LATER_VIDEO', videoId: B }); // Right-click passes through the shared single/bulk add action.
    await drain();
    assert.equal(tab.menuClicks, 1);
    assert(marked(member) && marked(homeCard), 'confirmed addition updates both tabs immediately');
    const buttons = tab.buttons();
    assert.equal(buttons.get(member).button.dataset.ywhActionState, 'done');
    app.setRemoveStatus('STATUS_FAILED');
    assert.equal((await app.remove(tab, B)).ok, false);
    await drain();
    assert(marked(member), 'a failed delete retains membership');
    app.setRemoveStatus('STATUS_SUCCEEDED');
    await app.remove(tab, B, [{ videoId: B, setVideoId: 'another-row' }]);
    await drain();
    assert(marked(member), 'another entry for the same video retains membership');
    await app.remove(tab, B, [{ videoId: B, setVideoId: 'set-' + B }]);
    await drain();
    assert(!marked(member) && !marked(homeCard), 'confirmed removal updates both tabs immediately');
    assert.equal(buttons.get(member).button.dataset.ywhActionState, 'ready');
    assert.equal(app.proxyCalls.filter(call => call.type !== 'FETCH_INNERTUBE_EDIT_PLAYLIST').length, navigationReads);
    assert(app.broadcasts.every(message => Object.keys(message).join() === 'type'));

    const resume = app.holdRefresh();
    app.ageCache();
    const pending = tab.send({ type: 'GET_WATCH_LATER_BADGES' });
    await drain();
    await tab.add(member);
    await drain();
    resume();
    assert.deepEqual(ids(await pending), [A, B], 'an overlapping older read cannot undo an addition');
  },
  async 'REQ-4'() {
    const app = setup(ja);
    const tab = app.addTab(1, '/', 'Alice', [], [row(A), row(A, 'duplicate'), more]);
    const before = app.state(), fingerprint = structuredClone(app.storage.watchLaterFingerprint);
    assert.deepEqual(ids(await tab.send({ type: 'GET_WATCH_LATER_BADGES' })), [A]);
    assert.equal(app.state(), before, 'read leaves scan and in-memory fingerprint intact');
    assert.deepEqual(app.storage.watchLaterFingerprint, fingerprint);
    assert.deepEqual(app.dbLookups, []);
    assert.deepEqual(app.proxyCalls.map(entry => entry.type), ['FETCH_PLAYLIST_HTML', 'FETCH_INNERTUBE_BROWSE']);
    assert.equal(app.writes.length, 1);
    const stored = app.local[app.writes[0]];
    assert.deepEqual(Object.keys(stored).sort(), ['refreshAfter', 'videoIds']);
    assert.deepEqual(stored.videoIds, [A]);
  },
  async 'REQ-5'() {
    const app = setup(ja);
    const member = makeCard('ytd-video-renderer', A);
    const tab = app.addTab(1, '/results', 'Alice', [member], [row(A)]);
    tab.toggle(false);
    tab.refresh();
    assert.equal(tab.requests.length, 0);
    const watch = app.addTab(2, '/feed/subscriptions', 'Alice', [], [row(A)]);
    watch.toggle(true);
    assert.equal(watch.requests.length, 0);
    assert.equal((await watch.send({ type: 'GET_WATCH_LATER_BADGES' })).success, false);
    tab.toggle(true);
    await drain();
    assert(marked(member));
    tab.toggle(false);
    const sent = tab.requests.length;
    tab.receive({ type: 'WATCH_LATER_BADGES_CHANGED' });
    tab.refresh();
    assert.equal(tab.requests.length, sent, 'OFF sends no status request even after a notification');
    assert(!marked(member), 'OFF clears an existing badge');
    app.setEnabled(false);
    app.ageCache();
    const before = app.proxyCalls.length;
    assert.equal((await tab.send({ type: 'GET_WATCH_LATER_BADGES' })).success, false);
    assert.equal(app.proxyCalls.length, before, 'worker rechecks settings before issuing a read');
  },
  async 'REQ-7'() {
    // Persisted across restarts in local storage, and dropped when switched off.
    const app = setup(ja);
    const member = makeCard('ytd-video-renderer', A);
    const tab = app.addTab(1, '/results', 'Alice', [member], [row(A)]);
    tab.toggle(true);
    await drain();
    const keys = () => Object.keys(app.local).filter(key => key.startsWith('watchLaterBadges.v1.'));
    assert.equal(keys().length, 1, 'badge ids are written to chrome.storage.local');
    assert.deepEqual(app.local[keys()[0]].videoIds, [A]);
    app.setEnabled(false);
    await app.run('clearWatchLaterBadgeCache()');
    assert.equal(keys().length, 0, 'switching off removes the stored ids');
    assert.equal(app.local.showWatchLaterBadge, true, 'other settings are kept');
  },
  async 'REQ-8'() {
    // Related videos beside the player carry the same mark, with their own switch.
    const app = setup(ja);
    const member = makeCard('yt-lockup-view-model', A), other = makeCard('yt-lockup-view-model', B);
    const collection = makeCard('yt-lockup-view-model', A, { collection: true });
    const tab = app.addTab(1, '/watch', 'Alice', [member, other, collection], [row(A)]);
    tab.toggle(true);
    await drain();
    assert(marked(member), 'related video in Watch Later is marked');
    assert(!marked(other) && !marked(collection), 'other related videos and collections are not marked');
    tab.toggleRelated(false);
    assert(!marked(member), 'turning the related switch off clears the mark');
    const sent = tab.requests.length;
    tab.refresh();
    assert.equal(tab.requests.length, sent, 'related switch off sends no status request on watch pages');
    tab.toggleRelated(true);
    await drain();
    assert(marked(member), 'turning the related switch on marks again');
    assert.match(read('popup.html'), /id="showWatchLaterBadgeRelated"/);
    for (const [locale, catalog] of Object.entries({ ja, en })) {
      assert(catalog.popup_showWatchLaterBadgeRelated?.message.trim(), locale + ' missing related label');
    }
  },
  async 'REQ-9'() {
    // Playlist and album pages, in both row layouts; not the Watch Later list itself.
    const app = setup(ja);
    const modern = makeCard('yt-lockup-view-model', A), classic = makeCard('ytd-playlist-video-renderer', A);
    const other = makeCard('yt-lockup-view-model', B);
    const collection = makeCard('yt-lockup-view-model', A, { collection: true });
    const tab = app.addTab(1, '/playlist', 'Alice', [modern, classic, other, collection], [row(A)], '?list=PL1');
    tab.toggle(true);
    await drain();
    assert(marked(modern) && marked(classic), 'both playlist row layouts are marked');
    assert(!marked(other) && !marked(collection), 'other rows and collections are not marked');
    modern.videoId = B;
    tab.render();
    assert(!marked(modern), 'a recycled row is cleared');
    const ownRow = makeCard('yt-lockup-view-model', A);
    const own = app.addTab(2, '/playlist', 'Alice', [ownRow], [row(A)], '?list=WL');
    own.toggle(true);
    await drain();
    assert(!marked(ownRow) && own.requests.length === 0, 'the Watch Later page stays unmarked');
  },
  async 'REQ-10'() {
    // Hiding on Home is opt-in, Home only, and never removes a video saved during this visit.
    const hidden = card => card.dataset.watchLaterHidden === 'true';
    const app = setup(ja);
    const member = makeCard('ytd-rich-item-renderer', A), other = makeCard('ytd-rich-item-renderer', B);
    const elsewhereAdded = makeCard('ytd-rich-item-renderer', C);
    const tab = app.addTab(1, '/', 'Alice', [member, other, elsewhereAdded], [row(A)]);
    tab.toggle(true);
    await drain();
    assert(marked(member) && !hidden(member), 'off by default: marked, not hidden');
    tab.hideOnHome(true);
    assert(hidden(member) && !hidden(other), 'only the saved video is hidden');
    assert.equal((await tab.add(other, B)).ok, true);
    await drain();
    assert(marked(other) && !hidden(other), 'a video saved during this visit stays');
    // YouTube's own menu or another tab: only the list tells this page about it.
    let context;
    tab.receive({ type: 'GET_WATCH_LATER_BADGE_CONTEXT' }, {}, value => { context = value; });
    await tab.send({ type: 'WATCH_LATER_ADDED', authUser: context.authUser, accountKey: context.accountId, videoId: C });
    tab.refresh();
    await drain();
    assert(marked(elsewhereAdded) && !hidden(elsewhereAdded), 'so does one saved another way');
    tab.reopen();
    await drain();
    assert(hidden(member) && hidden(other), 'it is hidden the next time Home opens');
    tab.master(false);
    assert(!hidden(member), 'the main switch shows everything');
    tab.master(true);
    assert(hidden(member));
    member.videoId = 'ddddddddddd';
    tab.render();
    assert(!hidden(member), 'a recycled card is shown again');
    tab.hideOnHome(false);
    assert(!hidden(other) && marked(other), 'turning it off leaves the mark');
    tab.hideOnHome(true);
    assert(hidden(other) && hidden(elsewhereAdded), 'switching it on again covers everything on screen');
    tab.toggle(false);
    assert(!hidden(other), 'without the list nothing is hidden');

    for (const [id, page, tag] of [[2, '/results', 'ytd-video-renderer'], [3, '/watch', 'yt-lockup-view-model']]) {
      const card = makeCard(tag, A);
      const elsewhere = app.addTab(id, page, 'Alice', [card], [row(A)]);
      elsewhere.hideOnHome(true);
      elsewhere.toggle(true);
      await drain();
      assert(marked(card) && !hidden(card), page + ' keeps the video');
      elsewhere.hideOnSearch(true);
      assert.equal(hidden(card), page === '/results', page + ' follows only the search switch');
    }
    const saved = makeCard('ytd-video-renderer', A), fresh = makeCard('ytd-video-renderer', B);
    const search = setup(ja).addTab(4, '/results', 'Alice', [saved, fresh], [row(A)]);
    search.hideOnSearch(true);
    search.toggle(true);
    await drain();
    assert(hidden(saved) && !hidden(fresh));
    search.toast = 'エラーが発生しました。';
    assert.equal((await search.add(fresh, B)).ok, false, 'YouTube refused the save');
    await drain();
    assert(!marked(fresh), 'a refused save is not recorded');
    search.toast = '';
    assert.deepEqual({ ...await search.add(fresh, B) }, { ok: false, reason: 'no-reply' });
    await drain();
    assert(!marked(fresh), 'a save without a reply is not recorded');
    search.toast = '「後で見る」に保存しました';
    assert.equal((await search.add(fresh, B)).ok, true);
    await drain();
    assert(marked(fresh) && !hidden(fresh), 'a result saved during this search stays');
    search.reopen();
    await drain();
    assert(hidden(fresh), 'and is hidden the next time');
    assert.match(read('content.css'), /\[data-watch-later-hidden="true"\] \{\s*display: none !important;/);
  },
  async 'REQ-6'() {
    assert.match(read('popup.html'), /data-i18n="popup_showWatchLaterBadge"/);
    for (const key of ['popup_showWatchLaterBadge', 'content_watchLaterBadge', 'content_searchWatchLaterAdded']) {
      for (const [locale, catalog] of Object.entries({ ja, en })) {
        assert(catalog[key]?.message.trim(), locale + ' missing ' + key);
      }
    }
  },
};

(async () => {
  const selected = mutate?.match(/^REQ-\d+/)?.[0];
  if (mutate) assert(cases[selected], 'unknown mutation');
  for (const [id, test] of Object.entries(cases)) {
    if (mutate && selected !== id) continue;
    try {
      await test();
      console.log('PASS ' + id);
    } catch (error) {
      console.error('FAIL ' + id, error);
      process.exitCode = 1;
    }
  }
})();
