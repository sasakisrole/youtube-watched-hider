// Run with node tests/verify_v1764_playback.js. All tabs and records are in memory.
'use strict';
const assert = require('node:assert/strict');
const { test } = require('node:test');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const CreditTarget = require('../credit_target.js');
const read = file => fs.readFileSync(path.join(__dirname, '..', file), 'utf8').replace(/\r\n/g, '\n');
const content = read('content.js');
const A = 'aaaaaaaaaaa', B = 'bbbbbbbbbbb';
const url = id => 'https://www.youtube.com/watch?v=' + id;
const noop = () => {};

function section(source, from, to) {
  const start = source.indexOf(from);
  const end = source.indexOf(to, start + from.length);
  assert(start >= 0 && end > start, from);
  return source.slice(start, end);
}
const block = (from, to) => section(content, from, to);
function fn(name) {
  const match = content.match(new RegExp('  (?:async )?function ' + name + '\\([^]*?\\n  }'));
  assert(match, name);
  return match[0];
}

function player(pathname = '/watch') {
  const recorded = [];
  const makeVideo = () => ({
    tagName: 'VIDEO',
    addEventListener(type, handler) { this[type] = handler; },
    removeEventListener(type) { delete this[type]; },
    closest() { return this.ad; },
  });
  let video = makeVideo();
  const scope = vm.createContext({
    video, currentVideoElement: null, location: { pathname, href: pathname === '/watch' ? url(A) : 'https://www.youtube.com/' },
    document: { querySelector: () => video, querySelectorAll: () => [] },
    contextInvalidated: false, harvest: {}, enabled: true, DBClient: {},
    getVideoIdFromHref: href => new URL(href).searchParams.get('v'),
    recordCurrentVideo: id => recorded.push(id),
  });
  for (const name of [
    'clearTimeout', 'setTimeout', 'clearWatchLaterBadges', 'refreshWatchLaterBadges', 'syncHistoryHideToggle',
    'refreshContentObservation', 'resetPlaylistAllWatched', 'startRecoPolling',
    'ensureQueueAllButton', 'ensureWatchLaterButton', 'showAllShorts', 'showAllMovies',
    'hideShortsCards', 'hideMovieCards', 'isHistoryPage', 'removeHarvestUI', 'processPage',
  ]) scope[name] = noop;
  require('./page_lifecycle_harness').install(scope, content);
  vm.runInContext(fn('getCurrentVideoId') +
    block('  let videoRetryCount', '  // Find the card element') +
    fn('onNavigateStart') + fn('onNavigateFinish'), scope);
  const play = () => scope.onVideoPlaying({ target: video });
  const load = () => scope.onVideoLoadStart({ target: video });
  if (pathname === '/watch') play();
  return {
    scope, recorded, video, play, load, attach: () => scope.attachVideoEndedListener(),
    open(id) { scope.location.pathname = '/watch'; scope.location.href = url(id); },
    replacePlayer() { video = makeVideo(); }, start: scope.onNavigateStart, finish: scope.onNavigateFinish,
    setId(id, extra = '') { scope.location.href = url(id) + extra; },
    end() { video.ended({ currentTarget: video }); },
  };
}

test('1 early switch after a skip binds only the new video', () => {
  const p = player();
  p.start(); p.play(); p.setId(B); p.finish(); p.end();
  assert.deepEqual(p.recorded, [B]);
});

test('1 a new URL bound before playing is still confirmed by the finish', () => {
  const p = player('/');
  p.start(); p.open(B); p.attach(); p.play(); p.finish(); p.end();
  assert.deepEqual(p.recorded, [B], 'opened from Home');
  const next = player();
  next.start(); next.setId(B); next.attach(); next.play(); next.finish(); next.end();
  assert.deepEqual(next.recorded, [B], 'opened from another video');
});

test('1 a replacement player that starts before the URL changes counts for the new video', () => {
  const p = player();
  p.end(); p.replacePlayer(); p.play(); p.start(); p.setId(B); p.finish(); p.end();
  assert.deepEqual(p.recorded, [A, B]);
});

test('1 the next video starting before navigation counts for itself after a skip or an ad', () => {
  const skip = player();
  skip.load(); skip.play(); skip.start(); skip.setId(B); skip.attach(); skip.finish(); skip.end();
  assert.deepEqual(skip.recorded, [B]);
  const ad = player();
  ad.end(); ad.load(); ad.video.ad = true; ad.play(); ad.video.ad = false;
  ad.load(); ad.play(); ad.start(); ad.setId(B); ad.finish(); ad.end();
  assert.deepEqual(ad.recorded, [A, B]);
  const resumed = player();
  resumed.play(); resumed.start(); resumed.setId(B); resumed.finish(); resumed.end();
  assert.deepEqual(resumed.recorded, [A], 'resuming the old video is not a new start');
});

test('1 a first start is not taken for the next video', () => {
  for (const viaAd of [false, true]) {
    const p = player('/');
    p.start(); p.open(A); p.finish();
    if (viaAd) { p.load(); p.video.ad = true; p.play(); p.video.ad = false; }
    p.load(); p.play();
    p.start(); p.setId(B); p.finish(); p.end();
    assert.deepEqual(p.recorded, [A], 'late end of the old video');
    p.load(); p.play(); p.end();
    assert.deepEqual(p.recorded, [A, B]);
  }
  const middle = player();
  middle.load(); middle.video.ad = true; middle.play(); middle.video.ad = false; middle.load(); middle.play();
  middle.start(); middle.setId(B); middle.finish(); middle.end();
  assert.deepEqual(middle.recorded, [A], 'going on after an ad in the middle');
});

test('1 opening the same link again keeps its count', () => {
  const p = player(), later = [];
  p.scope.setTimeout = (fn, ms) => { if (ms === 1000) later.push(fn); };
  p.start(); p.play(); p.finish();
  later.forEach(fn => fn()); p.end();
  assert.deepEqual(p.recorded, [A]);
  const late = player(), wait = [];
  late.scope.setTimeout = (fn, ms) => { if (ms === 1000) wait.push(fn); };
  late.start(); late.play(); late.finish(); late.setId(B);
  wait.forEach(fn => fn()); late.end();
  assert.deepEqual(late.recorded, [], 'an address that changes late is not confirmed');
});

test('1 moving to another time of the same video keeps its count', () => {
  for (const swap of [false, true]) {
    const p = player();
    p.setId(A, '&t=60'); p.start(); if (swap) p.replacePlayer();
    p.play(); p.finish(); p.end();
    assert.deepEqual(p.recorded, [A]);
  }
});

test('1 unconfirmed playback cannot record the old URL', () => {
  const p = player();
  p.start(); p.play(); p.end(); p.setId(B); p.finish();
  assert.deepEqual(p.recorded, []);
  p.play(); p.end();
  assert.deepEqual(p.recorded, [B]);
});

test('1 stale URLs and superseded navigation do not confirm playback', () => {
  const stale = player();
  stale.start(); stale.play(); stale.play(); stale.finish(); stale.end();
  assert.deepEqual(stale.recorded, []);
  const superseded = player();
  superseded.start(); superseded.play(); superseded.start();
  superseded.setId(B); superseded.finish(); superseded.end();
  assert.deepEqual(superseded.recorded, []);
});

test('1 URL first, delayed old end, autoplay and ads keep their bindings', () => {
  const first = player();
  first.start(); first.setId(B); first.play(); first.finish(); first.end();
  assert.deepEqual(first.recorded, [B]);
  const late = player();
  late.start(); late.setId(B); late.finish(); late.end(); late.play(); late.end();
  assert.deepEqual(late.recorded, [A, B]);
  const auto = player();
  auto.end(); auto.play(); auto.start(); auto.setId(B); auto.finish(); auto.end();
  assert.deepEqual(auto.recorded, [A, B]);
  const ad = player();
  ad.start(); ad.video.ad = true; ad.play(); ad.setId(B); ad.finish();
  ad.video.ad = false; ad.end();
  assert.deepEqual(ad.recorded, []);
});

function card(tag, id = A) {
  return { tag, dataset: {}, style: { display: '' }, isConnected: true,
    querySelector: selector => selector === 'a[href*="/watch?v="]' ? { href: url(id) } : null };
}

async function listing(pathname, cards, ids = [], settings = {}) {
  let loads = 0;
  const tasks = [];
  const scope = vm.createContext({
    URL, performance, location: { pathname, href: 'https://www.youtube.com' + pathname },
    enabled: true, watchHistoryRead: null, processRunning: false, processQueued: false,
    DBClient: { async getWatchedIdsPage() { loads++; return { ids }; } },
    document: { querySelectorAll(selector) {
      if (selector === '[data-watched-checked-id]') return cards.filter(c => c.dataset.watchedCheckedId);
      return cards.filter(c => selector.split(', ').some(s => s.split(' ').at(-1) === c.tag));
    } },
    console: { log: noop, error(e, cause) { throw cause; }, warn(e, cause) { throw cause; } },
    hasYouTubeSeekbar: () => false, hideShortsCards: noop, hideMovieCards: noop,
    updateQueueButtonLabel: noop, updateWatchLaterButtonLabel: noop,
    setTimeout: callback => tasks.push(callback), sendResponse: noop,
  });
  require('./page_lifecycle_harness').install(scope, content);
  vm.runInContext(block('  const SELECTORS =', '  let enabled =') +
    block('  // Watched display settings', '  // Collection cards') +
    block('  const FULL_CACHE_SOFT_LIMIT', '  function dbRpc(') +
    block('  function trimRecentLookup(', '\n  loadCache();') +
    block('  const PLAYLIST_ROW_SELECTOR', '  function findPlaylistUnwatchedCards') +
    ['getVideoIdFromHref', 'getCurrentVideoId', 'isPlaylistCard', 'processPage', 'hideCard'].map(fn).join('\n') +
    '\nfunction receive(message) {\n' +
    block("    if (message.type === 'CACHE_INVALIDATED')", "    if (message.type === 'FETCH_WATCH_HTML')") +
    '\n}', scope);
  scope.applyWatchedDisplaySettings(settings);
  await scope.loadCache();
  return { scope, loads: () => loads, async flush() { while (tasks.length) await tasks.shift()(); } };
}

// Route the real DB_RPC success/failure handler to a second tab without Chrome or IndexedDB.
function background(sendToOffscreenDb, receive) {
  const source = read('background.js');
  const chrome = { tabs: {
    query(filter, cb) { cb([{ id: 2 }]); },
    async sendMessage(id, message) { receive(message); },
  } };
  const handle = vm.runInNewContext(
    section(source, 'function broadcastToYouTubeTabs(', 'async function getContentCacheStats(') +
    '(message, sender, sendResponse) => {\n' +
    section(source, "  if (message.type === 'DB_RPC')", "  if (message.type === 'GET_OFFICIAL_PANEL_STYLES')") +
    '\n}', { chrome, sendToOffscreenDb });
  return (op, source = 'self') => new Promise(resolve => handle({ type: 'DB_RPC', op, videoId: A, source },
    { tab: { id: 1 } }, resolve));
}

test('2 successful watch patches existing and future cards without reloading', async () => {
  for (const page of ['/', '/results']) {
    const cards = [card('ytd-video-renderer'), card('ytd-video-renderer', B)];
    const tab = await listing(page, cards);
    assert.equal(cards[0].dataset.watchedCheckedId, A);
    const save = background(async () => ({ isNew: true }), tab.scope.receive);
    assert.equal((await save('DB_ADD_WATCHED')).success, true);
    await tab.flush();
    assert.equal(cards[0].style.display, 'none');
    assert.equal(cards[1].dataset.watchedCheckedId, B);
    cards.push(card('ytd-rich-item-renderer'));
    await tab.scope.processPage();
    assert.equal(cards[2].style.display, 'none');
    assert.equal(tab.loads(), 1);
  }
});

test('2 failed writes and read operations leave other tabs alone', async () => {
  const messages = [];
  const send = background(async op => {
    if (op === 'DB_ADD_WATCHED') throw new Error('failed');
    return false;
  }, message => messages.push(message));
  assert.equal((await send('DB_ADD_WATCHED')).success, false);
  assert.equal((await send('DB_IS_WATCHED')).success, true);
  assert.deepEqual(messages, []);
});

test('2 replays notify, repeated progress bar scans do not loop', async () => {
  const messages = [];
  const send = background(async () => ({ isNew: false }), message => messages.push(message));
  await send('DB_ADD_WATCHED', 'seekbar');
  assert.equal(messages.length, 0);
  await send('DB_ADD_WATCHED');
  assert.equal(messages.length, 1);
  assert.equal(messages[0].mode, 'patch');
  assert.deepEqual([...messages[0].addedIds], [A]);
});

function playlistRows() {
  return [card('ytd-playlist-video-renderer'), card('yt-lockup-view-model')];
}

test('3 both playlist row designs hide and dim watched videos', async () => {
  for (const dimWatched of [false, true]) {
    const rows = playlistRows();
    const { scope } = await listing('/playlist', rows, [A], { dimWatched });
    await scope.refreshPlaylistWatchedState();
    await scope.processPage();
    for (const row of rows) {
      assert.equal(row.dataset.playlistWatched, 'true');
      assert.equal(row.style.display, dimWatched ? '' : 'none');
      assert.equal(row.dataset.watchedDimmed, dimWatched ? 'true' : undefined);
    }
  }
});

test('3 playlist opt-out preserves bulk status and visible rows', async () => {
  const rows = playlistRows();
  const { scope } = await listing('/playlist', rows, [A], { hideOnPlaylist: false });
  await scope.refreshPlaylistWatchedState();
  await scope.processPage();
  for (const row of rows) {
    assert.equal(row.dataset.playlistWatched, 'true');
    assert.equal(row.style.display, '');
    assert.equal(row.dataset.watchedDimmed, undefined);
  }
});

const db = vm.runInNewContext(read('db.js').replace('return { openDB,', 'return { normalizeRecord, openDB,') +
  '\nWatchedDB', { CreditTarget });
const now = Date.UTC(2026, 11, 28);
const incomplete = days => ({ videoId: A, composer: 'Alpha', creditsCheckedAt: now - days * 86400000 });
function restore(data) {
  const parsed = db.parseImportData(JSON.parse(JSON.stringify(data)));
  return db.normalizeRecord(parsed.watchedVideos[0]);
}

test('4 backup preserves zero and repeated empty credit checks and their due dates', () => {
  for (const [count, days, due] of [[0, 40, true], [3, 400, false]]) {
    const record = { ...incomplete(days), creditsEmptyCount: count };
    const saved = restore(db.wrapExport([record]));
    assert.equal(CreditTarget.isFixCreditsTarget(record, { now }), due);
    assert.equal(CreditTarget.isFixCreditsTarget(saved, { now }), due);
    assert.equal(saved.creditsEmptyCount, count);
    assert.equal(CreditTarget.creditRecheckWindowMs(saved), CreditTarget.creditRecheckWindowMs(record));
  }
});

test('4 legacy arrays still infer a missing empty count', () => {
  const saved = restore([incomplete(40)]);
  assert.equal(Object.hasOwn(saved, 'creditsEmptyCount'), false);
  assert.equal(CreditTarget.isFixCreditsTarget(saved, { now }), false);
});

const analyzer = read('analyzer.js');
const count = vm.runInNewContext(
  section(analyzer, '  function getDurationSec(', '  function formatDurationMain(') +
  section(analyzer, '  function splitCreditField(', '  let currentCreditField') +
  '\nbuildCreditCount', { window: { CreditTarget } });

test('5 only a shared composer and arranger receives self credit', () => {
  const song = { composer: 'Alpha / Beta', arranger: 'ALPHA / Gamma' };
  for (const field of ['composer', 'arranger']) {
    const people = count([song], field, 'all');
    assert.deepEqual([...people.values()].map(p => [p.count, p.self]), [[1, 1], [1, 0]]);
  }
});

test('5 case variants count once per video and keep the full denominator', () => {
  const songs = [{ composer: 'Alpha / ALPHA', arranger: 'alpha' }, { composer: 'Alpha' }];
  const person = count(songs, 'composer', 'all').get('Alpha');
  assert.deepEqual([person.self, person.count], [1, 2]);
});
