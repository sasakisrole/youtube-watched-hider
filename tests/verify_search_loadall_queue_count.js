'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const read = file => fs.readFileSync(path.join(__dirname, '..', file), 'utf8');
const content = read('content.js');
const locales = ['ja', 'en'].map(language => JSON.parse(read(`_locales/${language}/messages.json`)));

function loadContent(scope, names, declarations = '') {
  const functions = names.map(name => {
    const match = content.match(new RegExp(`  (?:async )?function ${name}\\([^]*?\\n  }`));
    assert.ok(match, `${name} exists`);
    return match[0];
  });
  return vm.runInNewContext(`${declarations}\n${functions.join('\n')}`, scope);
}

function createBulkHarness(initialCards) {
  let now = 0;
  let nextTimer = 0;
  const timers = new Map();
  const children = [];
  const scrolls = [];
  const queued = [];
  const cards = [...initialCards];
  const parent = {
    insertBefore(node, reference) {
      node.remove();
      children.splice(children.indexOf(reference), 0, node);
      node.parentNode = this;
    },
  };
  function makeElement() {
    const listeners = {};
    return {
      style: {},
      get isConnected() { return children.includes(this); },
      get nextSibling() { return this.isConnected ? children[children.indexOf(this) + 1] : null; },
      remove() {
        if (this.isConnected) children.splice(children.indexOf(this), 1);
        this.parentNode = null;
      },
      addEventListener(type, listener) { listeners[type] = listener; },
      setAttribute() {},
      click() { return listeners.click({ isTrusted: true }); },
    };
  }
  const anchor = makeElement();
  anchor.parentNode = parent;
  children.push(anchor);
  const scope = {
    location: { pathname: '/results', href: '/results?search_query=one' },
    contextInvalidated: false,
    pageNavigating: false,
    isChannelVideosPage: () => false,
    isPlaylistCard: card => card.playlist,
    getCardVideoId: card => card.id,
    isCardShorts: card => card.shorts,
    getComputedStyle: () => ({ visibility: 'visible' }),
    capturePageState: () => scope.location.href,
    isPageStateCurrent: page => scope.location.href === page,
    isCardPageCurrent: (card, id, page) => scope.isPageStateCurrent(page) && card.id === id,
    contentMessage(key, fallback) {
      if (/^content_searchLoadAll/.test(key)) {
        for (const locale of locales) assert.ok(locale[key]?.message, `${key} is localized`);
      }
      return fallback;
    },
    performance: { now: () => now },
    window: {
      scrollX: 5, scrollY: 321,
      scrollTo(position) {
        scrolls.push([position.left, position.top]);
        this.scrollY = position.top;
      },
    },
    document: {
      documentElement: { get scrollHeight() { return cards.length * 50 + 1000; } },
      body: { contains: node => node.isConnected },
      querySelector(selector) {
        if (selector === 'ytd-search') return { querySelectorAll: () => cards };
        if (selector === 'ytd-search ytd-section-list-renderer') return anchor;
        return null;
      },
      getElementById: id => children.find(child => child.id === id),
      createElement: makeElement,
    },
    setTimeout(callback, delay) {
      const id = ++nextTimer;
      timers.set(id, { at: now + delay, callback });
      return id;
    },
    clearTimeout(id) { timers.delete(id); },
    MutationObserver: class { observe() {} disconnect() {} },
    confirm: () => true,
    sleep: () => Promise.resolve(),
    async queueOneCard(card, id, page, active) {
      assert.equal(active(), true);
      queued.push(id);
      return { ok: true };
    },
    removeBulkButtonBarIfEmpty() {},
    removeQueueAllButton() {},
    ensureSearchLoadAllButton() {},
  };
  require('./action_button_harness').install(scope, content);
  loadContent(scope, [
    'getBulkPageContext', 'findBulkActionAnchor', 'getSearchWatchLaterCards',
    'isSearchWatchLaterVisible', 'hasLiveBadge', 'findWatchLaterableCards', 'findQueueableCards',
    'insertBulkButton', 'ensureQueueAllButton', 'updateQueueButtonLabel',
    'onQueueBtnMutation', 'onQueueAllClick', 'buildBulkConfirmMessage',
  ], `
    const SEARCH_WATCH_LATER_CARD_SELECTOR = 'ytd-video-renderer, yt-lockup-view-model';
    const BULK_LARGE_COUNT_THRESHOLD = 100;
    let queueAllBtn = null, queueButtonContext = null, queueBtnObserver = null;
    let queueInProgress = false, queueAbort = false, queueRunGeneration = 0;
    let watchLaterBtn = null, watchLaterInProgress = false, searchWatchLaterSingleInProgress = false;
    function setWatchLaterButton(button) { watchLaterBtn = button; }
  `);
  const watchLater = makeElement();
  parent.insertBefore(watchLater, anchor);
  scope.setWatchLaterButton(watchLater);

  return {
    scope, children, anchor, watchLater, cards, scrolls, queued, timers,
    get now() { return now; },
    step() {
      const [id, timer] = [...timers].sort((a, b) => a[1].at - b[1].at)[0];
      timers.delete(id);
      now = timer.at;
      timer.callback();
    },
  };
}

function card(id, flag) {
  return {
    id, shorts: flag === 'shorts', playlist: flag === 'playlist', dataset: {},
    style: { display: flag === 'hidden' ? 'none' : '' }, offsetParent: {},
    classList: { contains: name => name === 'ywh-osf-hidden' && flag === 'filtered' },
    querySelector: selector => selector === '.badge-style-type-live-now' && flag === 'live',
    querySelectorAll: () => [],
  };
}

function verifyLoading() {
  for (const scenario of ['idle', 'limit', 'timeout', 'cancel', 'navigate']) {
    const harness = createBulkHarness([card('first'), card('hidden', 'filtered'), card(null, 'playlist')]);
    const { scope, scrolls, cards, timers } = harness;
    loadContent(scope, ['ensureSearchLoadAllButton', 'bindSearchLoadAllButton', 'searchLoadAllLabel']);
    scope.ensureQueueAllButton();
    const button = harness.children[0];
    assert.equal(button.id, 'yt-watched-hider-search-load-all');
    scope.ensureQueueAllButton();
    assert.equal(harness.children.length, 4, 'one load button shares the bulk-action row');
    const ready = button.textContent;
    button.click();
    assert.match(button.textContent, /3/, 'progress also counts hidden and non-video cards');
    assert.equal(scrolls.length, 1);

    if (scenario === 'cancel') {
      button.click();
      assert.equal(scrolls.length, 2, 'cancellation restores scroll immediately');
    } else if (scenario === 'navigate') {
      scope.location.href = '/results?search_query=two';
      harness.step();
      assert.equal(scrolls.length, 1, 'navigation leaves the new page scroll alone');
    } else if (scenario === 'limit') {
      for (let i = cards.length; i < 1000; i++) cards.push(card(`card-${i}`));
      harness.step();
      assert.equal(scrolls.length, 2, '1000 cards stop further scrolling');
    } else if (scenario === 'idle') {
      harness.step();
      harness.step();
      cards.push(card('new'));
      harness.step();
      assert.match(button.textContent, /4/);
      harness.step();
      harness.step();
      assert.equal(timers.size, 1, 'two misses after growth still allow a retry');
      harness.step();
      assert.equal(scrolls.length, 7, 'the third consecutive miss stops scrolling');
    } else {
      for (let i = 0; timers.size && i < 400; i++) {
        cards.push(card(`card-${i}`));
        harness.step();
      }
      assert.equal(harness.now, 300_000, 'stop at 300 seconds while cards are still arriving');
    }

    assert.equal(timers.size, 0, `${scenario} leaves no pending load step`);
    assert.equal(button.textContent, ready);
    if (scenario !== 'navigate') assert.deepEqual(scrolls.at(-1), [5, 321]);
  }
}

async function verifyQueue() {
  const harness = createBulkHarness([
    card('one'), card('hidden', 'hidden'), card('filtered', 'filtered'), card('shorts', 'shorts'),
    card('live', 'live'), card('playlist', 'playlist'), card('two'),
  ]);
  const { scope, children, anchor, watchLater, queued } = harness;
  scope.ensureQueueAllButton();
  const queue = scope.document.getElementById('yt-watched-hider-queue-all');
  assert.ok(queue, 'queue bulk button exists on search');
  assert.deepEqual(children.slice(-3), [queue, watchLater, anchor]);
  assert.match(queue.textContent, / 2$/);
  scope.ensureQueueAllButton();
  assert.equal(scope.document.getElementById(queue.id), queue);
  const targets = Array.from(scope.findWatchLaterableCards('search'), video => video.id);
  await queue.click();
  assert.deepEqual(queued, targets);
  assert.deepEqual(queued, ['one', 'two']);
}

async function verifyExactCount() {
  const helpers = read('tests/verify_official_search_filter_settings.js').split('\nasync function main() {')[0];
  const { createStorageStub, loadRuntime, createCard, settle } = new Function(
    'require', '__dirname', `${helpers}\nreturn { createStorageStub, loadRuntime, createCard, settle };`
  )(require, __dirname);
  const runtime = loadRuntime();
  runtime.context.chrome = createStorageStub({ schemaVersion: 1, globalMode: 'all' }).chrome;
  runtime.context.YWHOfficialProfileStore = require('../official_profile_store.js');
  runtime.location.href = 'https://www.youtube.com/results?search_query=Target';
  for (const [id, channel, name] of [['match', '/@target', 'Target'], ['other', '/@other', 'Other'], ['unknown', '', '']]) {
    runtime.document.body.appendChild(createCard(runtime.document, id, channel, name));
  }
  runtime.run();
  await settle();

  const panel = runtime.document.getExtensionElementById('ywh-osf-panel');
  const toggle = panel.querySelector('[data-exact-channel-match]');
  const row = panel.querySelector('[data-exact-hidden-count]');
  assert.ok(row, 'exact match count row exists');
  assert.equal(row.hidden, true);
  assert.match(read('official_search_filter.css'), /\.ywh-osf-count-row\[hidden\]\s*\{\s*display:\s*none/);
  for (const locale of locales) {
    assert.ok(locale.officialExactChannelHidden?.message);
    assert.match(locale.officialExactChannelHiddenCount.message, /\$1/);
  }
  toggle.click();
  await settle();
  assert.equal(row.hidden, false);
  assert.equal(row.querySelector('dd').textContent, '2件');
  toggle.click();
  await settle();
  assert.equal(row.hidden, true);
}

async function main() {
  for (const [req, verify] of [[1, verifyLoading], [2, verifyQueue], [3, verifyExactCount]]) {
    try {
      await verify();
      console.log(`PASS REQ-${req}`);
    } catch (error) {
      console.error(`FAIL REQ-${req}: ${error.stack}`);
      process.exitCode = 1;
    }
  }
}

void main();
