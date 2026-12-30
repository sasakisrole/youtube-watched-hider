'use strict';

// Run the content script with a synthetic page, manual timers and queued RPC
// replies. Only the test copy exposes its local functions.
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const read = name => fs.readFileSync(path.join(__dirname, '..', name), 'utf8');
const source = read('content.js').replace('return { cleanup, scheduleSearchBulkRefresh };',
  'return { cleanup, processPage, checkRecommendations, lookupWatchedForIds, getCachedWatchedState,' +
  ' refreshPlaylistWatchedState, findPlaylistUnwatchedCards, watchMetadataMatches,' +
  ' recordCurrentVideo, clickBulk(kind, button) { if (kind === "queue") { queueAllBtn = button; return onQueueAllClick(); }' +
  ' watchLaterBtn = button; return onWatchLaterClick(); }, getCacheStats, parseDurationText, playlistAllWatchedCardMeta, hasYouTubeSeekbar, isHistoryCardCompleted };');
const A = 'aaaaaaaaaaa', B = 'bbbbbbbbbbb';
const drain = () => new Promise(resolve => setImmediate(resolve));

function card(id) {
  return {
    id, dataset: {}, style: { display: '' }, isConnected: true,
    querySelector(selector) {
      if (selector === 'a[href*="/watch?v="]' && this.id) return { href: '/watch?v=' + this.id };
      if (selector === 'a[href*="/shorts/"]' && this.short) return {};
      if (selector === '#progress' && this.width) return { style: { width: this.width } };
      return null;
    },
    querySelectorAll(selector) {
      return selector === 'badge-shape' && this.movie ? [{ textContent: '無料' }] : [];
    },
  };
}

function boot(route = '/') {
  const timers = new Map(), events = new Map(), handlers = new Map();
  const requests = [], cards = [], errors = [], confirmations = [];
  const location = new URL(route, 'https://example.test');
  let settings, receive, notify, serial = 0;
  const video = {
    addEventListener: (type, fn) => handlers.set(type, fn),
    removeEventListener(type, fn) { if (handlers.get(type) === fn) handlers.delete(type); },
  };
  const title = {
    closest: () => ({ getAttribute: () => location.searchParams.get('v') }),
    after(line) { this.nextElementSibling = line; },
  };
  const document = {
    hidden: true, body: {}, getElementById() {},
    addEventListener: (type, fn) => events.set(type, fn),
    removeEventListener: type => events.delete(type),
    createElement: () => ({ remove() { title.nextElementSibling = null; } }),
    querySelector: selector => ({ video, 'ytd-watch-metadata h1': title })[selector],
    querySelectorAll(selector) {
      if (selector.startsWith('ytd-rich-item-renderer,')) return cards;
      return cards.filter(c => selector.split(',').some(part => {
        const attr = part.match(/\[data-([\w-]+)(?:="(\w+)")?\]/);
        const key = attr?.[1].replace(/-([a-z])/g, (_, ch) => ch.toUpperCase());
        return attr && key in c.dataset && (!attr[2] || c.dataset[key] === attr[2]);
      }));
    },
  };
  const window = {
    setTimeout(fn, ms) { timers.set(++serial, { fn, ms }); return serial; },
    clearTimeout: id => timers.delete(id),
  };
  const chrome = {
    runtime: {
      id: 'test', onMessage: { addListener(fn) { receive = fn; }, removeListener() {} },
      sendMessage(message, reply) { requests.push({ ...message, reply }); },
    },
    storage: { local: { get(defaults, cb) {
      settings = values => cb(values === null ? undefined : { ...defaults, showWatchLaterBadge: false, ...values });
    } } },
  };
  vm.runInNewContext(source, {
    window, document, location, chrome, URL, URLSearchParams, performance,
    confirm(text) { confirmations.push(text); return false; },
    console: { log() {}, warn() {}, error(...args) { errors.push(args); } },
    setInterval: () => ++serial, clearInterval() {}, Node: { ELEMENT_NODE: 1 },
    MutationObserver: class { constructor(fn) { notify = fn; } observe() {} disconnect() {} },
  });
  const api = window._ytWatchedHider;
  function respond(op, result, success = true) {
    const i = requests.findIndex(r => r.op === op);
    assert.ok(i >= 0, 'missing request ' + op);
    requests.splice(i, 1)[0].reply({ success, result });
  }
  return {
    api, cards, handlers, title, document, timers, requests, errors, settings, confirmations,
    notify: mutation => notify([{ addedNodes: [], removedNodes: [], ...mutation }]),
    change: message => receive(message, {}, () => {}),
    navigate(route) {
      events.get('yt-navigate-start')();
      location.href = new URL(route, location).href;
      events.get('yt-navigate-finish')();
    },
    fire(ms) {
      for (const [id, timer] of [...timers]) if (timer.ms === ms && timers.delete(id)) timer.fn();
    },
    respond,
    async ready(ids = [], values = {}) {
      respond('DB_GET_WATCHED_IDS_PAGE', { ids, nextCursor: null });
      await drain();
      settings(values);
      await drain();
      assert.deepEqual(errors, []);
    },
  };
}

test('cache ignores late replies after deletion or reload', async () => {
  for (const change of [{ deletedIds: [A] }, { mode: 'reload' }]) {
    const h = boot();
    const first = h.api.lookupWatchedForIds([A]);
    const joined = h.api.lookupWatchedForIds([A]);
    h.change({ type: 'CACHE_INVALIDATED', ...change });
    const retry = h.api.lookupWatchedForIds([A]);
    h.respond('DB_CHECK_MULTIPLE', { [A]: true });
    for (const result of await Promise.all([first, joined])) assert.equal(result[A], undefined);
    assert.equal(h.api.getCachedWatchedState(A), undefined);
    h.respond('DB_CHECK_MULTIPLE', { [A]: false });
    assert.equal((await retry)[A], false);
  }
});

test('preload cannot resurrect a deleted video', async () => {
  const h = boot();
  h.change({ type: 'CACHE_INVALIDATED', deletedIds: [A] });
  await h.ready([A, B]);
  assert.equal(h.api.getCachedWatchedState(A), false);
  assert.equal(h.api.getCachedWatchedState(B), true);
});

test('newly imported history wins against an older negative reply', async () => {
  const h = boot(), c = card(A);
  h.cards.push(c);
  h.settings({});
  h.change({ type: 'CACHE_INVALIDATED', addedIds: [A] });
  h.respond('DB_CHECK_MULTIPLE', { [A]: false });
  await drain();
  h.fire(250);
  assert.equal(c.style.display, 'none');
});

test('batch rejects missing and non-boolean results per video', async () => {
  const h = boot();
  const lookup = h.api.lookupWatchedForIds([A, B, 'constructor', 'valid']);
  h.respond('DB_CHECK_MULTIPLE', { [B]: 'false', valid: true });
  const result = await lookup;
  assert.equal(result.valid, true);
  for (const id of [A, B, 'constructor']) {
    assert.equal(result[id], undefined);
    assert.equal(h.api.getCachedWatchedState(id), undefined);
  }
});

for (const page of [null, { ids: 'bad' }, { ids: [null] }, { ids: [A], nextCursor: A }]) {
  test('preload rejects malformed page or stalled cursor ' + JSON.stringify(page), async () => {
    const h = boot();
    h.respond('DB_GET_WATCHED_IDS_PAGE', page);
    await drain();
    if (page?.nextCursor) {
      h.respond('DB_GET_WATCHED_IDS_PAGE', page);
      await drain();
    }
    assert.equal(h.api.getCacheStats().dbStatus, 'error');
    assert.equal(h.api.getCachedWatchedState(B), undefined);
    assert.equal(h.requests.length, 0);
  });
}

test('import invalidates already checked cards', async () => {
  const h = boot(), c = card(A);
  h.cards.push(c);
  await h.ready();
  assert.equal(c.dataset.watchedCheckedId, A);
  h.change({ type: 'CACHE_INVALIDATED', addedIds: [A] });
  h.fire(250);
  assert.equal(c.style.display, 'none');
});

test('watch line follows history changes and rejects a late read', async () => {
  const h = boot('/watch?v=' + A);
  await h.ready();
  h.change({ type: 'CACHE_INVALIDATED', deletedIds: [B] });
  assert.equal(h.requests.length, 1);
  h.change({ type: 'CACHE_INVALIDATED', deletedIds: [A] });
  h.respond('DB_GET_WATCH_HISTORY', { playCount: 3 });
  await drain();
  assert.ok(!h.title.nextElementSibling);
  h.respond('DB_GET_WATCH_HISTORY', null);
  await drain();
  assert.match(h.title.nextElementSibling.textContent, /記録なし/);
  h.change({ type: 'CACHE_INVALIDATED', mode: 'reload' });
  h.respond('DB_GET_WATCH_HISTORY', { playCount: 2 });
  await drain();
  assert.match(h.title.nextElementSibling.textContent, /2回/);
});

test('watch history read recovers after a temporary failure', async () => {
  const h = boot('/watch?v=' + A);
  await h.ready();
  h.respond('DB_GET_WATCH_HISTORY', null, false);
  await drain();
  assert.ok(!h.title.nextElementSibling);
  h.fire(1000);
  h.respond('DB_GET_WATCH_HISTORY', { playCount: 4 });
  await drain();
  assert.match(h.title.nextElementSibling.textContent, /4回/);
});

test('recycled href triggers a rescan outside watch pages', async () => {
  const h = boot(), c = card(A);
  h.cards.push(c);
  await h.ready([A]);
  assert.equal(c.style.display, 'none');
  c.id = B;
  h.notify({ type: 'attributes', attributeName: 'href', target: {
    closest: selector => selector.includes('ytd-rich-item-renderer') ? c : null,
    matches: selector => selector.includes('/watch?v='),
  } });
  h.fire(300);
  assert.equal(c.style.display, '');
  assert.equal(c.dataset.watchedCheckedId, B);
});

test('late watch link inside an existing card triggers a scan', async () => {
  const h = boot(), c = card(null);
  h.cards.push(c);
  await h.ready([A]);
  c.id = A;
  const link = { nodeType: 1, matches: s => s.includes('/watch?v='), closest: () => c };
  h.notify({ type: 'childList', target: { closest: () => c }, addedNodes: [link] });
  h.fire(300);
  assert.equal(c.style.display, 'none');
});

test('late progress on a checked card is recorded once', async () => {
  const h = boot(), c = card(A);
  h.cards.push(c);
  await h.ready();
  c.width = '97%';
  const progress = { nodeType: 1, matches: s => s.includes('#progress'), closest: () => c };
  h.notify({ type: 'childList', target: { closest: () => c }, addedNodes: [progress] });
  h.fire(300);
  assert.equal(c.style.display, 'none');
  await h.api.processPage();
  assert.equal(h.requests.filter(r => r.op === 'DB_ADD_WATCHED').length, 1);
  assert.deepEqual(h.errors, []);
});

test('late progress wins even during a pending lookup', async () => {
  const h = boot(), c = card(A);
  h.cards.push(c);
  h.settings({});
  c.width = '97%';
  const progress = { nodeType: 1, matches: s => s.includes('#progress'), closest: () => c };
  h.notify({ type: 'childList', target: { closest: () => c }, addedNodes: [progress] });
  h.respond('DB_CHECK_MULTIPLE', { [A]: false });
  await drain();
  h.fire(300);
  assert.equal(c.style.display, 'none');
  assert.equal(h.requests.filter(r => r.op === 'DB_ADD_WATCHED').length, 1);
});

test('reused card drops watched state when its video link disappears', async () => {
  const h = boot(), c = card(A);
  h.cards.push(c);
  await h.ready([A]);
  assert.equal(c.style.display, 'none');
  c.id = null;
  c.short = true;
  await h.api.processPage();
  assert.equal(c.style.display, '');
  assert.equal(c.dataset.watchedHidden, undefined);
});

test('recycled recommendations never hide the current video', async () => {
  const h = boot('/watch?v=' + B), c = card(A);
  h.cards.push(c);
  await h.ready([A]);
  c.id = B;
  h.document.hidden = false;
  await h.api.checkRecommendations();
  assert.equal(c.style.display, '');
  assert.equal(c.dataset.watchedHidden, undefined);
});

test('category toggles preserve other hiding reasons', async () => {
  for (const type of ['HIDE_MOVIES_CHANGED', 'HIDE_SHORTS_CHANGED']) {
    const h = boot(), c = card(A);
    c.short = c.movie = true;
    h.cards.push(c);
    await h.ready([A], { hideShorts: true, hideMovies: true });
    h.change({ type, hideMovies: false, hideShorts: false });
    assert.equal(c.style.display, 'none');
    h.change({ type: 'HIDE_SHORTS_CHANGED', hideShorts: false });
    h.change({ type: 'HIDE_MOVIES_CHANGED', hideMovies: false });
    assert.equal(c.style.display, 'none');
    h.change({ type: 'ENABLED_CHANGED', enabled: false });
    assert.equal(c.style.display, '');
  }
});

test('recycled categories release ordinary cards', async () => {
  const h = boot(), short = card(A), movie = card(B);
  short.short = movie.movie = true;
  h.cards.push(short, movie);
  await h.ready([], { hideShorts: true, hideMovies: true });
  for (const c of h.cards) {
    assert.equal(c.style.display, 'none');
    c.id += 'x';
    c.short = c.movie = false;
  }
  await h.api.processPage();
  for (const c of h.cards) assert.equal(c.style.display, '');
});

for (const change of [{ deletedIds: [A] }, { mode: 'reload', clear: true }]) {
  test('open pages ignore old progress after ' + (change.clear ? 'clear' : 'delete') + ' but allow replay', async () => {
    const h = boot('/watch?v=' + B);
    await h.ready([A]);
    const c = card(A);
    c.width = '100%';
    h.cards.push(c);
    h.change({ type: 'CACHE_INVALIDATED', ...change });
    if (change.clear) h.respond('DB_GET_WATCHED_IDS_PAGE', { ids: [] });
    await drain();
    h.fire(250);
    h.document.hidden = false;
    await h.api.checkRecommendations();
    await h.api.processPage();
    assert.equal(h.requests.some(r => r.op === 'DB_ADD_WATCHED'), false);
    assert.equal(h.api.getCachedWatchedState(A), false);
    const replay = h.api.recordCurrentVideo(A);
    assert.equal(h.requests.find(r => r.op === 'DB_ADD_WATCHED')?.source, 'self');
    h.respond('DB_ADD_WATCHED', { isNew: true });
    await replay;
    assert.equal(h.api.getCachedWatchedState(A), true);
  });
}

function historyCardPage() {
  const h = boot('/feed/history'), c = card(A);
  c.width = '100%';
  c.closest = () => ({ querySelector: () => ({ textContent: 'April 2, 2020' }) });
  const query = c.querySelector.bind(c);
  c.querySelector = selector => selector.includes('a[href*="watch"]') ? { href: '/watch?v=' + A } : query(selector);
  h.cards.push(c);
  const all = h.document.querySelectorAll;
  h.document.querySelectorAll = selector => selector === 'yt-lockup-view-model, ytd-video-renderer' ? [c] : all(selector);
  return h;
}

test('direct history load records the heading date even with a full progress bar', async () => {
  const h = historyCardPage();
  await h.ready();
  h.respond('DB_CHECK_MULTIPLE', { [A]: false });
  await drain();
  assert.equal(h.requests.some(r => r.op === 'DB_ADD_WATCHED'), false);
  const entry = h.requests.find(r => r.op === 'IMPORT_DATA').data[0];
  assert.equal(entry.source, 'history');
  assert.equal(entry.watchedAt, new Date(2020, 3, 2).getTime());
  assert.equal(entry.firstWatchedAt, entry.watchedAt);
  h.respond('IMPORT_DATA', { imported: 1, addedIds: [A] });
  await drain();
  assert.equal(h.cards[0].dataset.watchedHidden, undefined, 'recorded, but shown by default');
});

test('videos already recorded are hidden on the history page when that is on', async () => {
  const h = historyCardPage();
  await h.ready([A], { hideOnHistory: true });
  while (h.requests.some(r => r.op === 'DB_CHECK_MULTIPLE')) {
    h.respond('DB_CHECK_MULTIPLE', { [A]: true });
    await drain();
  }
  assert.equal(h.requests.some(r => r.op === 'DB_ADD_WATCHED'), false);
  assert.equal(h.cards[0].dataset.watchedHidden, 'true');
});

test('a video finished in another tab is hidden on the history page when that is on', async () => {
  const h = historyCardPage();
  await h.ready([], { hideOnHistory: true });
  h.fire(500);
  h.respond('DB_CHECK_MULTIPLE', { [A]: true });
  await drain();
  assert.equal(h.api.getCachedWatchedState(A), true);
  assert.equal(h.cards[0].dataset.watchedHidden, 'true');
});

test('history import keeps the video length', async () => {
  const h = historyCardPage(), c = h.cards[0], query = c.querySelector;
  c.querySelector = selector => selector.includes('time-status-renderer') ? { textContent: '3:42' } : query(selector);
  await h.ready();
  h.respond('DB_CHECK_MULTIPLE', { [A]: false });
  await drain();
  assert.equal(h.requests.find(r => r.op === 'IMPORT_DATA').data[0].durationSec, 222);
});

test('playlist cards stay visible after a history import', async () => {
  const h = historyCardPage(), c = h.cards[0], query = c.querySelector;
  c.querySelector = selector => selector.includes('--collection') ? {} : query(selector);
  await h.ready();
  h.respond('DB_CHECK_MULTIPLE', { [A]: false });
  await drain();
  if (h.requests.some(r => r.op === 'IMPORT_DATA')) {
    h.respond('IMPORT_DATA', { imported: 1, addedIds: [A] });
    await drain();
  }
  assert.equal(c.dataset.watchedHidden, undefined);
  assert.equal(c.dataset.watchedDimmed, undefined);
});

for (const [name, width, before, change] of [
  ['turning the extension on', '100%', { enabled: false }, { type: 'ENABLED_CHANGED', enabled: true }],
  ['lowering the threshold after giving up on a row', '80%', {}, { type: 'WATCHED_DISPLAY_SETTINGS_CHANGED', settings: { watchedThreshold: 75 } }],
  ['lowering the threshold', '80%', {}, { type: 'WATCHED_DISPLAY_SETTINGS_CHANGED', settings: { watchedThreshold: 75 } }],
]) {
  test(name + ' scans the open history page', async () => {
    const h = historyCardPage();
    h.cards[0].width = width;
    await h.ready([], before);
    assert.equal(h.requests.some(r => r.op === 'IMPORT_DATA'), false);
    if (name.includes('giving up')) h.cards[0].dataset.historyState = 'exhausted';
    h.change(change);
    await drain();
    while (h.requests.some(r => r.op === 'DB_CHECK_MULTIPLE')) {
      h.respond('DB_CHECK_MULTIPLE', { [A]: false });
      await drain();
    }
    assert.equal(h.requests.some(r => r.op === 'IMPORT_DATA'), true);
  });
}

test('a deletion during the automatic history check prevents reinsertion', async () => {
  const h = historyCardPage();
  await h.ready();
  h.change({ type: 'CACHE_INVALIDATED', deletedIds: [A] });
  h.respond('DB_CHECK_MULTIPLE', { [A]: false });
  await drain();
  assert.equal(h.requests.some(r => r.op === 'IMPORT_DATA'), false);
});

function playlistButton(h) {
  const { element } = require('./action_button_harness');
  Object.assign(h.document, {
    createElement: element, createElementNS: (ns, tag) => element(tag, ns),
    createTextNode: textContent => ({ textContent }),
  });
  return Object.assign(element('button'), { isConnected: true });
}

test('playlist click waits for an older refresh and excludes unconfirmed rows', async () => {
  const h = boot('/playlist?list=PLtest'), row = card(A);
  row.offsetParent = {};
  h.document.querySelectorAll = selector => selector.startsWith('ytd-playlist-video-list-renderer') ? [row] : [];
  const refresh = h.api.refreshPlaylistWatchedState();
  const work = h.api.clickBulk('queue', playlistButton(h));
  await drain();
  assert.deepEqual(h.confirmations, []);
  h.respond('DB_CHECK_MULTIPLE', { [A]: false });
  await refresh;
  await drain();
  h.respond('DB_CHECK_MULTIPLE', null, false);
  await work;
  assert.deepEqual(h.confirmations, []);
  assert.equal(row.dataset.playlistWatched, undefined);
});

for (const kind of ['queue', 'watchLater']) {
  test(kind + ' checks saved history again after another tab finishes a playlist video', async () => {
    const h = boot('/playlist?list=PLtest'), row = card(A);
    row.offsetParent = {};
    h.document.querySelectorAll = selector => selector.startsWith('ytd-playlist-video-list-renderer') ? [row] : [];
    await h.ready();
    await h.api.refreshPlaylistWatchedState();
    assert.equal(h.api.findPlaylistUnwatchedCards().length, 1);
    const button = playlistButton(h);
    const work = h.api.clickBulk(kind, button);
    await drain();
    h.respond('DB_CHECK_MULTIPLE', { [A]: true });
    await work;
    assert.deepEqual(h.confirmations, []);
    assert.equal(h.api.findPlaylistUnwatchedCards().length, 0);
    assert.equal(button.disabled, true);

    // A different row really is unwatched. It must still reach confirmation.
    row.id = B;
    await h.api.refreshPlaylistWatchedState();
    assert.equal(button.disabled, false);
    const second = h.api.clickBulk(kind, button);
    await drain();
    h.respond('DB_CHECK_MULTIPLE', { [B]: false });
    await second;
    assert.equal(h.confirmations.length, 1);
  });
}

test('playlist reacts to imported history without another DOM mutation', async () => {
  const h = boot('/playlist?list=PLtest'), row = card(A);
  row.offsetParent = {};
  h.document.querySelectorAll = selector => selector.startsWith('ytd-playlist-video-list-renderer') ? [row] : [];
  await h.ready();
  await h.api.refreshPlaylistWatchedState();
  assert.equal(h.api.findPlaylistUnwatchedCards().length, 1);
  h.change({ type: 'CACHE_INVALIDATED', addedIds: [A] });
  h.fire(250);
  await drain();
  assert.equal(h.api.findPlaylistUnwatchedCards().length, 0);
});

test('playlist drops a previous negative on an indeterminate recheck', async () => {
  const h = boot('/playlist?list=PLtest'), row = card(A);
  row.offsetParent = {};
  h.document.querySelectorAll = selector => selector.startsWith('ytd-playlist-video-list-renderer') ? [row] : [];
  // A reused row may carry the previous check while the new cache loads.
  Object.assign(row.dataset, { playlistWatchedId: A, playlistWatched: 'false' });
  assert.equal(h.api.findPlaylistUnwatchedCards().length, 1);
  const pending = h.api.refreshPlaylistWatchedState();
  h.respond('DB_CHECK_MULTIPLE', null, false);
  await pending;
  assert.equal(h.api.findPlaylistUnwatchedCards().length, 0);
});

test('watch metadata checks its own video before description links', () => {
  const h = boot('/watch?v=' + B);
  const root = {
    closest: () => ({ getAttribute: () => A }),
    querySelector: () => ({ href: '/watch?v=' + B }),
  };
  h.document.querySelector = selector => selector === 'ytd-watch-metadata' ? root : null;
  assert.equal(h.api.watchMetadataMatches(B), false);
  assert.equal(h.api.watchMetadataMatches(A), true);
  root.closest = () => null;
  assert.equal(h.api.watchMetadataMatches(B), true);
});

test('old player timers cannot start metadata work for the next video', async () => {
  const h = boot('/watch?v=' + A);
  await h.ready();
  h.navigate('/watch?v=' + B);
  const original = h.document.querySelector;
  h.document.querySelector = selector => {
    if (selector === 'ytd-watch-metadata') {
      return { querySelector: s => s.includes('/watch?v=') ? { href: '/watch?v=' + B } : null };
    }
    if (selector.includes('h1.ytd-watch-metadata')) return { textContent: 'Title B' };
    return original(selector);
  };
  h.fire(1500);
  const writes = h.requests.filter(r => r.op === 'UPDATE_TITLE_CHANNEL');
  assert.deepEqual(writes.map(r => r.videoId), [B]);
});

test('leaving watch detaches the ended listener', async () => {
  const h = boot('/watch?v=' + A);
  await h.ready();
  for (let i = 0; i < 3; i++) {
    assert.ok(h.handlers.has('ended'));
    h.navigate('/');
    assert.equal(h.handlers.size, 0);
    h.navigate('/watch?v=' + B);
  }
});

test('disposed script ignores delayed settings', () => {
  const h = boot(), c = card(A);
  h.cards.push(c);
  h.api.cleanup();
  c.dataset.watchedHidden = 'true';
  c.style.display = 'none';
  h.settings({});
  assert.equal(c.style.display, 'none');
  assert.equal(h.timers.size, 0);
});

test('missing storage response leaves recording suspended', async () => {
  const h = boot('/watch?v=' + A);
  h.settings(null);
  h.handlers.get('ended')();
  await drain();
  assert.ok(!h.requests.some(r => r.op === 'DB_ADD_WATCHED'));
});

test('corrupt opt-ins cannot record while disabled', async () => {
  const h = boot('/watch?v=' + A);
  await h.ready([], { enabled: false, recordWhileOff: 'false' });
  h.handlers.get('ended')();
  await drain();
  assert.ok(!h.requests.some(r => r.op === 'DB_ADD_WATCHED'));
});

test('corrupt category switches keep their defaults', async () => {
  const h = boot(), c = card(A);
  c.short = c.movie = true;
  h.cards.push(c);
  await h.ready([], { hideShorts: 'false', hideMovies: [] });
  assert.equal(c.style.display, '');
});

function readPopupSettings(values) {
  const worker = read('background.js');
  const start = worker.indexOf("  if (message.type === 'GET_ENABLED')");
  const end = worker.indexOf("  if (message.type === 'SET_ENABLED')", start);
  assert.ok(start >= 0 && end > start);
  let received;
  vm.runInNewContext('(function() {' + worker.slice(start, end) + '})()', {
    message: { type: 'GET_ENABLED' }, sendResponse(data) { received = data; },
    chrome: {
      storage: { local: { get(defaults, cb) { cb(values === null ? undefined : { ...defaults, ...values }); } } },
      alarms: { get(key, cb) { cb(null); } },
    },
    BACKUP_ALARM: 'test',
  });
  return received;
}

test('popup receives valid switch values from storage', () => {
  const corrupt = { recordWhileOff: 'false', hideMovies: [], hideShorts: 1, harvestMode: {} };
  const received = readPopupSettings(corrupt);
  for (const key of Object.keys(corrupt)) assert.equal(received[key], false, key);
});

test('popup storage failure answers without inventing settings', () => {
  assert.equal(readPopupSettings(null), null);
});

test('numeric pixel widths are not percentages', () => {
  const h = boot(), c = card(A);
  for (const check of [h.api.hasYouTubeSeekbar, h.api.isHistoryCardCompleted]) {
    for (const width of ['120px', '100.1%', '95em', '95%']) {
      c.width = width;
      assert.equal(check(c), width === '95%', width);
    }
  }
});

test('duration rejects blanks and invalid clock fields', () => {
  const { parseDurationText: parse } = boot().api;
  for (const invalid of ['　 ', '1:60', '1:60:00', '0:00', '9'.repeat(308) + ':10']) {
    assert.equal(parse(invalid), null);
  }
  assert.equal(parse('ライブ'), -1);
  assert.equal(parse('LIVE'), -1);
  assert.equal(parse('90:10'), 5410);
});

test('full-width Japanese duration', () => {
  const h = boot();
  assert.equal(h.api.parseDurationText('１：０２：０３'), 3723);
});

test('playlist accepts exact full-width counts only', () => {
  const h = boot();
  const meta = textContent => h.api.playlistAllWatchedCardMeta({
    querySelectorAll: selector => selector.startsWith('a[') ? [{ href: '/playlist?list=PLtest' }] : [{ textContent }],
  });
  assert.equal(meta('１４　曲')?.videoCount, 14);
  assert.equal(meta('１，２３４ 本の動画')?.videoCount, 1234);
  assert.equal(meta('１．２万 本の動画'), null);
});

test('navigation alone does not record playback', async () => {
  const h = boot();
  await h.ready();
  h.navigate('/watch?v=' + A);
  h.fire(500);
  assert.ok(!h.requests.some(r => r.op === 'DB_ADD_WATCHED'));
  h.handlers.get('ended')();
  assert.equal(h.requests.find(r => r.op === 'DB_ADD_WATCHED')?.videoId, A);
  assert.match(read('README.md'), /再生終了/);
});

test('README matches the actual preload request', () => {
  const h = boot();
  const size = h.requests[0].limit.toLocaleString('en-US');
  assert.ok(read('README.md').includes(size + '件単位'), size);
});
