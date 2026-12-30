'use strict';

const assert = require('node:assert/strict');
const { test } = require('node:test');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const read = file => fs.readFileSync(path.join(__dirname, '..', file), 'utf8');
const content = read('content.js');
const history = read('history.js');
function block(source, start, end) {
  const a = source.indexOf(start), b = source.indexOf(end, a);
  assert.ok(a >= 0 && b > a, start);
  return source.slice(a, b);
}

// Queue requests in issue order. Writes issued by get callbacks follow all
// previously queued reads, just as they do in one IndexedDB transaction.
function memoryStore() {
  const rows = new Map();
  const db = {
    transaction(name, mode) {
      assert.equal(name, 'watchedVideos');
      const queue = [];
      const store = {
        get(id) {
          const request = {};
          queue.push(() => {
            request.result = structuredClone(rows.get(id));
            request.onsuccess();
          });
          return request;
        },
        put(row) {
          assert.equal(mode, 'readwrite');
          queue.push(() => rows.set(row.videoId, structuredClone(row)));
        },
      };
      const tx = { objectStore: () => store };
      queueMicrotask(() => {
        while (queue.length) queue.shift()();
        tx.oncomplete?.();
      });
      return tx;
    },
  };
  const indexedDB = { open() {
    const request = {};
    queueMicrotask(() => request.onsuccess({ target: { result: db } }));
    return request;
  } };
  const scope = vm.createContext({ indexedDB, setTimeout, clearTimeout,
    CreditTarget: require('../credit_target.js'), chrome: { runtime: { onMessage: { addListener() {} } } } });
  vm.runInContext(read('db.js') + '\n' + read('offscreen.js'), scope);
  return { rows, rpc: scope.handleDbRpc };
}

function historyPage() {
  const { rows, rpc } = memoryStore();
  const cards = [], notices = [], timers = [];
  const scope = vm.createContext({
    enabled: true, recordWhileOff: false, contextInvalidated: false, harvest: { running: false },
    document: { querySelectorAll: () => cards.filter(c => c.isConnected), documentElement: {} },
    window: { scrollTo() {} }, console: { log() {}, error: assert.fail },
    isHistoryPage: () => true, capturePageState: () => 1, isPageStateCurrent: () => true,
    HISTORY_CARD_SELECTOR: 'card', SELECTORS: { seekbar: '.progress', progressBarNew: '.bar', resumeOverlay: '.overlay' }, WATCHED_THRESHOLD: 95,
    getVideoIdFromHref: href => href, rememberWatched() {}, watchedPositive: new Set(), hideCard() {}, isPlaylistCard: () => false,
    getDurationFromCard: () => null, showImportToast: n => notices.push(n),
    injectHarvestStyle() {}, removeHarvestStyle() {}, renderHarvestStatus() {},
    setTimeout(callback, delay) { timers.push({ callback, delay }); return timers.length; },
    clearTimeout() {},
    async sendRuntimeMessage(message, reply) {
      const result = await rpc(message);
      if (message.op === 'DB_CHECK_MULTIPLE') await scope.afterCheck?.();
      reply({ success: true, result });
    },
  });
  vm.runInContext(block(content, '  function dbRpc(', '  function trimRecentLookup(') +
    block(content, '  const HISTORY_STATE = {', '  // ---- History Harvest ----') +
    block(content, '  function startHarvest()', '  function isHistoryPage()'), scope);
  function card(id, heading = 'Today', progress = '100%') {
    const c = {
      dataset: {}, isConnected: true, remove() { this.isConnected = false; },
      closest: () => ({ querySelector: () => ({ textContent: heading }) }),
      querySelector(selector) {
        if (selector.includes('a[href')) return { href: id };
        if (selector === '.progress') return { style: { width: progress } };
        if (selector.includes('video-title') || selector.includes('metadata-text')) return { textContent: id };
        return null;
      },
    };
    cards.push(c);
    return c;
  }
  async function tick() {
    if (timers[0]?.delay === 400) timers.shift().callback();
    assert.equal(timers[0]?.delay, 900);
    timers.shift().callback();
    await new Promise(resolve => setImmediate(resolve));
  }
  return { scope, card, rows, notices, tick, harvest: vm.runInContext('harvest', scope) };
}

test('harvest survives observer-first batches and stops after six empty ticks', async () => {
  const h = historyPage();
  h.card('before');
  await h.scope.scrapeHistoryPage();
  h.scope.startHarvest();
  for (let i = 0; i < 8; i++) {
    h.card('video' + i);
    await h.scope.scrapeHistoryPage();
    await h.tick();
    assert.equal(h.harvest.running, true);
  }
  assert.equal(h.harvest.scanned, 9);
  assert.equal(h.harvest.added, 8);
  h.card('partial', 'Today', '10%');
  await h.tick();
  for (let i = 0; i < 6; i++) await h.tick();
  assert.equal(h.harvest.running, false);
  assert.equal(h.harvest.scanned, 10);
  assert.equal(h.harvest.endReason, 'auto');
});

test('history import preserves concurrent plays and counts only unique inserts', async () => {
  const h = historyPage();
  h.card('race', 'Yesterday');
  h.card('duplicate');
  h.card('duplicate');
  const played = { videoId: 'race', playCount: 4, watchedAt: Date.now(), firstWatchedAt: 123,
    source: 'self', durationSec: 480, title: 'current', composer: 'credit' };
  h.scope.afterCheck = () => h.rows.set('race', played);
  const result = await h.scope.scrapeHistoryPage();
  assert.deepEqual(h.rows.get('race'), played);
  assert.equal(result.added, 1);
  assert.deepEqual(h.notices, [1]);
  h.card('another');
  h.scope.afterCheck = () => h.rows.set('another', { ...played, videoId: 'another' });
  assert.equal((await h.scope.scrapeHistoryPage()).added, 0);
  assert.deepEqual(h.notices, [1]);
});

test('a reused row whose progress bar updates late is not recorded', async () => {
  const h = historyPage();
  const row = h.card('reused'), query = row.querySelector;
  h.card('finished');
  h.scope.afterCheck = () => {
    row.querySelector = selector => selector === '.progress' ? { style: { width: '20%' } } : query(selector);
  };
  await h.scope.scrapeHistoryPage();
  assert.deepEqual([...h.rows.keys()], ['finished']);
  assert.equal(row.dataset.historyState, 'partial');
});

test('history dates preserve explicit years and leave unknown dates undated', async () => {
  const h = historyPage();
  const headings = ['2024年4月14日', 'Apr 14, 2024', 'April 14, 2024', '14 April 2024'];
  for (const heading of [...headings, 'unreadable', '2023年2月29日', 'April 31, 2024']) h.card(heading, heading);
  await h.scope.scrapeHistoryPage();
  for (const [heading, row] of h.rows) {
    const expected = headings.includes(heading) ? new Date(2024, 3, 14).getTime() : 0;
    assert.equal(row.watchedAt, expected, heading);
    assert.equal(row.firstWatchedAt, expected, heading);
  }
  assert.equal(h.rows.size, headings.length + 3);
  // The last week is headed by weekday names only, never today's own name.
  const now = new Date();
  for (let ago = 1; ago <= 7; ago++) {
    const day = new Date(now.getFullYear(), now.getMonth(), now.getDate() - ago);
    for (const locale of ['ja', 'en']) {
      const heading = day.toLocaleDateString(locale, { weekday: 'long' });
      const page = historyPage();
      page.card(heading, heading);
      await page.scope.scrapeHistoryPage();
      assert.equal(page.rows.get(heading).watchedAt, day.getTime(), heading);
    }
  }
  for (const file of ['history.js', 'popup.js']) {
    const scope = vm.createContext({ historyMessage: () => 'Unknown date', popupMessage: () => 'Unknown date' });
    vm.runInContext(block(read(file), 'function formatDateGroup(', '\n}') + '\n}\n' +
      block(read(file), 'function formatTime(', '\n}') + '\n}', scope);
    assert.equal(scope.formatDateGroup(0), 'Unknown date');
    assert.equal(scope.formatTime(0), '—');
  }
});

function player() {
  let video = new EventTarget();
  const saved = [];
  const listeners = {};
  const document = { addEventListener(type, callback) { listeners[type] = callback; } };
  let id = 'A', ad = false, now = 1e6;
  const closest = selector => ad && selector.includes('ad-showing') ? {} : null;
  video.closest = closest;
  document.querySelector = selector => selector === 'video' ? video : null;
  const scope = vm.createContext({
    document, location: { pathname: '/watch' }, currentVideoElement: null, endedHandler: null,
    Date: { now: () => now },
    onNavigateStart() {}, onNavigateFinish() { scope.attachVideoEndedListener(); },
    enabled: true, recordWhileOff: false, getCurrentVideoId: () => id,
    DBClient: { addWatched: async videoId => saved.push(videoId) },
    watchMetadataMatches: () => false, rememberWatched() {}, backfillTitleChannel() {},
    updateWatchHistoryLine() {}, setTimeout() {}, clearTimeout() {}, console: { log() {}, error: assert.fail },
  });
  vm.runInContext(block(content, '  // Page response lifecycle: begin', '  // Page response lifecycle: end') +
    block(content, '  async function recordCurrentVideo(', '  // Find the card element') +
    block(content, "  document.addEventListener('yt-navigate-start'", "  // Bulk buttons skip work") +
    'function notify(message, sendResponse) {' +
    block(content, "    if (message.type === 'VIDEO_DETECTED')", "    if (message.type === 'ENABLED_CHANGED')") +
    '}\n', scope);
  scope.attachVideoEndedListener();
  return {
    saved, setAd(value) { ad = value; }, advance(ms) { now += ms; },
    replacePlayer() {
      const previous = video;
      video = new EventTarget();
      video.closest = closest;
      return previous;
    },
    navigate(next) {
      id = next;
      scope.notify({ type: 'VIDEO_DETECTED', videoId: id }, () => {});
      listeners['yt-navigate-finish']();
    },
    fire(type) {
      video.dispatchEvent(new Event(type));
      listeners[type]?.({ target: video });
    },
  };
}

test('late end belongs to the playback that started and replays still count', () => {
  const p = player();
  p.fire('playing');
  p.navigate('B');
  p.fire('ended');
  assert.deepEqual(p.saved, ['A']);
  p.fire('playing');
  p.fire('ended');
  p.fire('playing');
  p.fire('ended');
  assert.deepEqual(p.saved, ['A', 'B', 'B']);
});

test('the next video may start before the URL changes', () => {
  const p = player();
  p.fire('playing');
  p.fire('ended');
  p.fire('playing');
  p.navigate('B');
  p.fire('ended');
  assert.deepEqual(p.saved, ['A', 'B']);
});

test('an ad between the restart and the URL change is not a play', () => {
  const p = player();
  p.fire('playing');
  p.fire('ended');
  p.fire('playing');
  p.setAd(true);
  p.fire('playing');
  p.setAd(false);
  p.navigate('B');
  p.fire('ended');
  assert.deepEqual(p.saved, ['A']);
});

test('a replay that outlasts the switch window keeps its own ID', () => {
  const p = player();
  p.fire('playing');
  p.fire('ended');
  p.fire('playing');
  p.advance(60 * 1000);
  p.navigate('B');
  p.fire('ended');
  assert.deepEqual(p.saved, ['A', 'A']);
});

test('a replaced player can still report its own final end', () => {
  const p = player();
  p.fire('playing');
  const previous = p.replacePlayer();
  p.navigate('B');
  p.fire('playing');
  previous.dispatchEvent(new Event('ended'));
  p.fire('ended');
  assert.deepEqual(p.saved, ['A', 'B']);
});

test('ad endings do not count as video completions', () => {
  const p = player();
  p.setAd(true);
  p.fire('ended');
  p.fire('playing');
  p.fire('ended');
  p.fire('playing');
  p.setAd(false);
  p.fire('ended');
  p.fire('playing');
  p.fire('ended');
  assert.deepEqual(p.saved, ['A']);
});

test('count sort ranks one play above a newer zero and breaks ties by date', () => {
  const scope = vm.createContext({});
  vm.runInContext(block(history, 'function sortData(', '\n}') + '\n}', scope);
  const rows = [0, 1, 1, 2].map((playCount, i) => ({ playCount, watchedAt: 4 - i }));
  assert.deepEqual(Array.from(scope.sortData(rows, 'count-desc'), r => r.watchedAt), [1, 3, 2, 4]);
});
