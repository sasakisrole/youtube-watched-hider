'use strict';

const assert = require('node:assert/strict');
const { test } = require('node:test');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const read = file => fs.readFileSync(path.join(__dirname, '..', file), 'utf8').replace(/\r\n/g, '\n');
const source = read('content.js');
const A = 'aaaaaaaaaaa', B = 'bbbbbbbbbbb';
const url = videoId => 'https://www.youtube.com/watch?v=' + videoId;
const stamp = (year, month, day) => new Date(year, month - 1, day, 12).getTime();
const first = stamp(2025, 8, 2);
const last = stamp(2026, 11, 20);
const record = { playCount: 3, watchedAt: last, firstWatchedAt: first };
const watchedText = '視聴済み 3回・最終 2026-11-20・初回 2025-08-02';
const missingText = '未視聴（記録なし）';
const drain = () => new Promise(resolve => setImmediate(resolve));

function section(source, from, to) {
  const start = source.indexOf(from);
  const end = source.indexOf(to, start + from.length);
  assert(start >= 0 && end > start, from);
  return source.slice(start, end);
}

function i18n(language) {
  const catalog = JSON.parse(read('_locales/' + language + '/messages.json'));
  return {
    getMessage(key, values = []) {
      return catalog[key]?.message.replace(/\$(\d+)/g, (_, n) => {
        assert.equal(typeof values[n - 1], 'string', key);
        return values[n - 1];
      }) || '';
    },
  };
}

function boot({ language = 'ja', settings = {} } = {}) {
  let domVideoId = A, onEnded, notify;
  const lines = [], requests = [], saves = [];
  const video = {
    addEventListener(event, handler) { assert.equal(event, 'ended'); onEnded = handler; },
    removeEventListener() {},
  };
  const flexy = { getAttribute(name) { assert.equal(name, 'video-id'); return domVideoId; } };
  const title = {
    get nextElementSibling() { return lines[0]; },
    closest(selector) { assert.equal(selector, 'ytd-watch-flexy'); return flexy; },
    after(line) { line.remove(); lines.unshift(line); },
  };
  const noop = () => {};
  const scope = vm.createContext({
    URL, console: { ...console, log() {} }, contextInvalidated: false,
    enabled: true, recordWhileOff: false, watchLaterBadgeEnabled: false, harvest: { running: false },
    currentVideoElement: null, endedHandler: null, hideShorts: false, hideMovies: false, harvestMode: false,
    chrome: { i18n: i18n(language),
      storage: { local: { get(defaults, cb) { cb({ ...defaults, ...settings }); } } } },
    location: { pathname: '/watch', href: url(A) },
    document: {
      body: {},
      querySelector: selector => ({ video, 'ytd-watch-metadata h1': title })[selector],
      querySelectorAll: () => [],
      createElement(tag) {
        assert.equal(tag, 'div');
        return { remove() { const index = lines.indexOf(this); if (index >= 0) lines.splice(index, 1); } };
      },
    },
    MutationObserver: class {
      constructor(callback) { notify = callback; }
      observe() {}
    },
    sendRuntimeMessage(message, reply) {
      if (message.op === 'DB_GET_WATCH_HISTORY') {
        requests.push({ videoId: message.videoId, resolve: result => reply({ success: true, result }) });
      } else {
        assert.equal(message.op, 'DB_ADD_WATCHED');
        saves.push(message.videoId);
        reply({ success: true });
      }
    },
    getVideoIdFromHref: href => new URL(href).searchParams.get('v'),
    rememberWatched: noop, backfillTitleChannel: noop,
    getWatchPageTitle: () => '', getWatchPageChannel: () => '',
    getCurrentVideoDurationSec: () => null, getCurrentVideoCategory: () => '',
  });
  for (const name of [
    'detectContextInvalidation', 'isHistoryPage', 'setWatchLaterBadgeEnabled', 'clearWatchLaterBadges', 'refreshWatchLaterBadges', 'syncHistoryHideToggle',
    'setTimeout', 'clearTimeout', 'showAllCards', 'showAllShorts', 'showAllMovies', 'hideShortsCards', 'hideMovieCards',
    'startRecoPolling', 'stopRecoPolling', 'resetPlaylistAllWatched', 'cancelBulkOperations', 'ensureQueueAllButton',
    'ensureWatchLaterButton', 'removeHarvestUI', 'processPage',
  ]) scope[name] = noop;
  const run = code => vm.runInContext(code, scope);
  run(section(source, '  // Watched display settings:', '  let recordWhileOff') +
    section(source, '  function contentMessage(', '\n  }') + '\n  }\n' +
    section(source, '  // Page response lifecycle: begin', '  // Page response lifecycle: end') +
    section(source, '  function dbRpc(', '  function trimRecentLookup(') +
    section(source, '  function getCurrentVideoId(', '  // Get title from watch page') +
    section(source, '  function watchMetadataMatches(', '  // Poll ytd-watch-metadata') +
    section(source, '  async function recordCurrentVideo(', '  // Find the card element') +
    section(source, '  observer = new MutationObserver((mutations)', "  document.addEventListener('yt-navigate-start'") +
    'function settingsChanged(settings) { const message = { type: "WATCHED_DISPLAY_SETTINGS_CHANGED", settings };\n' +
    section(source, "    if (message.type === 'WATCHED_DISPLAY_SETTINGS_CHANGED')", "    if (message.type === 'RECORD_WHILE_OFF_CHANGED')") + '}\n' +
    section(source, '  let watchHistoryLineEnabled', '  // Returns true if the card'));
  return {
    lines, requests, saves,
    setUrl: id => { scope.location.href = url(id); },
    setMetadata: id => { domVideoId = id; notify([{ type: 'attributes', addedNodes: [] }]); },
    toggle: value => scope.settingsChanged({ showWatchHistoryLine: value }),
    start: scope.onNavigateStart, finish: scope.onNavigateFinish,
    end() { scope.attachVideoEndedListener(); onEnded(); },
  };
}

test('shows history with both dates and a count, or an explicit missing record', async () => {
  for (const [language, data, expected] of [
    ['ja', record, watchedText],
    ['en', record, 'Watched 3× · Last 2026-11-20 · First 2025-08-02'],
    ['ja', null, missingText],
    ['en', null, 'Unwatched (no record)'],
    ['ja', { ...record, playCount: 0 }, '検出のみ・最終 2026-11-20・初回 2025-08-02'],
    ['en', { ...record, playCount: 0 }, 'Detected only · Last 2026-11-20 · First 2025-08-02'],
  ]) {
    const app = boot({ language });
    assert.equal(app.requests[0].videoId, A);
    app.requests[0].resolve(data);
    await drain();
    assert.deepEqual(app.lines.map(line => line.textContent), [expected]);
    app.setMetadata(A);
    assert.equal(app.lines.length, 1);
    assert.equal(app.requests.length, 1);
  }
});

test('toggle removes the line immediately, ignores pending results, and restores it', async () => {
  const app = boot({ settings: { showWatchHistoryLine: false } });
  assert.equal(app.requests.length, 0);
  app.toggle(true);
  app.toggle(false);
  app.requests[0].resolve(record);
  await drain();
  assert.equal(app.lines.length, 0);
  app.toggle(true);
  app.requests[1].resolve(record);
  await drain();
  assert.equal(app.lines[0].textContent, watchedText);
  app.toggle(false);
  assert.equal(app.lines.length, 0);
  app.toggle(true);
  app.requests[2].resolve(record);
  await drain();
  assert.equal(app.lines[0].textContent, watchedText);
});

test('SPA navigation drops the old line and waits for matching metadata', async () => {
  const app = boot();
  app.requests[0].resolve(record);
  await drain();
  assert.equal(app.lines[0].textContent, watchedText);
  app.end();
  await drain();
  assert.deepEqual(app.saves, [A]);
  assert.equal(app.requests[1].videoId, A);

  app.start();
  assert.equal(app.lines.length, 0);
  app.setUrl(B);
  app.finish();
  assert.equal(app.requests[2].videoId, B);
  app.requests[2].resolve(null);
  await drain();
  assert.equal(app.lines.length, 0, 'old title is still mounted');
  app.setMetadata(B);
  assert.deepEqual(app.lines.map(line => line.textContent), [missingText]);
  app.requests[1].resolve({ ...record, playCount: 4 });
  await drain();
  assert.deepEqual(app.lines.map(line => line.textContent), [missingText], 'late read from A cannot overwrite B');
});

test('refreshes after the actual ended handler saves the current video', async () => {
  const app = boot();
  app.requests[0].resolve(record);
  await drain();
  app.end();
  assert.equal(app.requests.length, 1, 'waits for the recording response');
  await drain();
  assert.deepEqual(app.saves, [A]);
  app.requests[1].resolve({ ...record, playCount: 4, watchedAt: stamp(2026, 12, 1) });
  await drain();
  assert.deepEqual(app.lines.map(line => line.textContent), ['視聴済み 4回・最終 2026-12-01・初回 2025-08-02']);
});

test('offscreen RPC reads the ID from the history store and returns only display fields', async () => {
  const scope = vm.createContext({
    STORE_NAME: 'watched',
    openDB: async () => ({
      transaction(store, mode) {
        assert.equal(store, 'watched');
        assert.equal(mode, 'readonly');
        return { objectStore: () => ({ get(videoId) {
          const request = { result: videoId === A ? { ...record, title: 'unused' } : undefined };
          queueMicrotask(() => request.onsuccess());
          return request;
        } }) };
      },
    }),
  });
  vm.runInContext(section(read('db.js'), '    async function getWatchedVideo(', '    async function checkMultiple(') +
    'const WatchedDB = { getWatchedVideo };\n' +
    section(read('offscreen.js'), 'async function handleDbRpc(', "    case 'CHECK_MULTIPLE':") + '}}', scope);
  const readHistory = videoId => scope.handleDbRpc({ op: 'DB_GET_WATCH_HISTORY', videoId });
  assert.deepEqual(structuredClone(await readHistory(A)), record);
  assert.equal(await readHistory(B), null);
});

test('history row shows its own first date and uses a dash for older records without it', () => {
  const history = read('history.js');
  const createElement = () => ({ children: [], appendChild(child) { this.children.push(child); }, addEventListener() {} });
  const scope = vm.createContext({ document: { createElement }, chrome: { i18n: i18n('en') } });
  vm.runInContext(section(history, 'function formatHistoryDate(', 'function dateKey(') +
    section(history, 'function historyMessage(', '\n}') + '\n}\n' +
    section(history, 'function buildVideoRow(', '\n}') + '\n}', scope);
  function dateText(data) {
    const row = scope.buildVideoRow({ videoId: A, ...data });
    return row.children[0].children.find(child => child.className === 'video-time').children[0].textContent;
  }
  assert.equal(dateText(record), 'First 2025-08-02');
  assert.equal(dateText({ ...record, firstWatchedAt: undefined }), 'First —');
});
