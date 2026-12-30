'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const root = path.join(__dirname, '..');
const read = file => fs.readFileSync(path.join(root, file), 'utf8');
const core = require('../official_search_filter_core.js');
const storeCore = require('../official_profile_store.js');
const settingsHelpers = read('tests/verify_official_search_filter_settings.js')
  .split('\nasync function main() {')[0];
const { createStorageStub, loadRuntime, createCard, settle } = new Function(
  'require', '__dirname',
  `${settingsHelpers}\nreturn { createStorageStub, loadRuntime, createCard, settle };`
)(require, __dirname);

const key = 'officialSearchFilter';
const query = 'DJ Noriken - Topic';
const variant = '　ｄｊ  ＮＯＲＩＫＥＮ　－   Ｔｏｐｉｃ　';

function navigate(runtime, searchQuery) {
  runtime.location.href = `https://www.youtube.com/results?search_query=${encodeURIComponent(searchQuery)}`;
}

async function openSearch(storage, searchQuery) {
  const runtime = loadRuntime();
  runtime.context.chrome = storage.chrome;
  runtime.context.YWHOfficialProfileStore = storeCore;
  navigate(runtime, searchQuery);
  const cards = {
    exact: createCard(runtime.document, 'topic', '/@topic', variant),
    other: createCard(runtime.document, 'artist', '/@artist', 'DJ Noriken'),
    unknown: createCard(runtime.document, 'unknown', '', ''),
  };
  const channelName = cards.exact.children[1];
  channelName.remove();
  const avatar = runtime.document.createElement('a');
  avatar.setAttribute('href', '/@topic');
  avatar.setAttribute('aria-label', 'Go to channel');
  cards.exact.appendChild(avatar);
  cards.exact.appendChild(channelName);
  for (const card of Object.values(cards)) runtime.document.body.appendChild(card);
  runtime.run();
  await settle();
  const toggle = runtime.document.getExtensionElementById('ywh-osf-panel')
    .querySelector('[data-exact-channel-match]');
  assert.ok(toggle, 'complete channel name switch exists');
  return { ...runtime, cards, toggle };
}

const hidden = card => card.classList.contains('ywh-osf-hidden');

async function verifyFilter() {
  const storage = createStorageStub({ schemaVersion: 1, globalMode: 'all' });
  const runtime = await openSearch(storage, query);
  assert.equal(runtime.toggle.getAttribute('aria-checked'), 'false');
  assert.ok(Object.values(runtime.cards).every(card => !hidden(card)));

  runtime.toggle.click();
  await settle();
  assert.equal(storage.store[key].exactChannelMatch, true);
  assert.equal(runtime.toggle.getAttribute('aria-checked'), 'true');
  assert.equal(hidden(runtime.cards.exact), false);
  assert.equal(hidden(runtime.cards.other), true);
  assert.equal(hidden(runtime.cards.unknown), true);

  runtime.document.dispatch('yt-navigate-start');
  navigate(runtime, 'DJ Noriken');
  runtime.document.dispatch('yt-navigate-finish');
  assert.equal(runtime.toggle.getAttribute('aria-checked'), 'true');
  assert.equal(hidden(runtime.cards.exact), true);
  assert.equal(hidden(runtime.cards.other), false);

  const reloaded = await openSearch(storage, query);
  assert.equal(reloaded.toggle.getAttribute('aria-checked'), 'true');
  assert.equal(hidden(reloaded.cards.other), true);

  storage.externalUpdate({
    ...storage.store[key],
    profiles: {
      noriken: {
        id: 'noriken', displayName: query, aliases: [], mode: 'official',
        channels: [{ canonicalPath: '/@artist', displayName: 'DJ Noriken', enabled: true }],
      },
    },
  });
  assert.equal(hidden(reloaded.cards.exact), true, 'the official mode still excludes the unregistered Topic');
  assert.equal(hidden(reloaded.cards.other), true, 'exact matching still excludes the registered non-match');
  storage.externalUpdate({ ...storage.store[key], profiles: {} });

  reloaded.toggle.click();
  await settle();
  assert.equal(storage.store[key].exactChannelMatch, false);
  assert.ok(Object.values(reloaded.cards).every(card => !hidden(card)));
}

function contentFunctions(names) {
  const source = read('content.js');
  return names.map(name => {
    const found = source.match(new RegExp(`  (?:async )?function ${name}\\([^]*?\\n  }`));
    assert.ok(found, `${name} exists in content.js`);
    return found[0];
  }).join('\n');
}

function verifyBatchTargets() {
  const names = [
    'visible', 'dimmed', 'official-hidden', 'watched-hidden', 'shorts-hidden',
    'movie-hidden', 'display-none', 'hidden-parent', 'hidden-style', 'shorts',
    'live', 'playlist', 'no-video',
  ];
  const cards = names.map(name => ({
    name,
    dataset: {
      watchedDimmed: String(name === 'dimmed'),
      watchedHidden: String(name === 'watched-hidden'),
      shortsHidden: String(name === 'shorts-hidden'),
      movieHidden: String(name === 'movie-hidden'),
    },
    style: { display: name === 'display-none' ? 'none' : '' },
    offsetParent: name === 'hidden-parent' ? null : {},
    classList: { contains: value => value === 'ywh-osf-hidden' && name === 'official-hidden' },
    querySelector: selector => selector === '.badge-style-type-live-now' && name === 'live',
    querySelectorAll: () => [],
  }));
  const context = {
    location: { pathname: '/results' },
    isChannelVideosPage: () => false,
    document: { querySelector: selector => selector === 'ytd-search' ? { querySelectorAll: () => cards } : null },
    SEARCH_WATCH_LATER_CARD_SELECTOR: 'ytd-video-renderer, yt-lockup-view-model',
    isPlaylistCard: card => card.name === 'playlist',
    getCardVideoId: card => card.name === 'no-video' ? null : card.name,
    isCardShorts: card => card.name === 'shorts',
    getComputedStyle: card => ({ visibility: card.name === 'hidden-style' ? 'hidden' : 'visible' }),
  };
  vm.runInNewContext(contentFunctions([
    'getBulkPageContext', 'getSearchWatchLaterCards', 'hasLiveBadge',
    'isSearchWatchLaterVisible', 'findWatchLaterableCards',
  ]), context);
  assert.equal(context.getBulkPageContext(), null, 'search does not enable the queue');
  const search = context.getBulkPageContext({ includeSearch: true });
  assert.equal(search, 'search');
  assert.deepEqual([...context.findWatchLaterableCards(search)].map(card => card.name), ['visible', 'dimmed']);
}

async function verifySearchActions() {
  const makeButton = () => ({
    style: {}, setAttribute() {},
    addEventListener(name, listener) { this[name] = listener; },
    remove() { this.isConnected = false; },
  });
  const added = [];
  let menuCard;
  let pauseMenu;
  const cards = ['first', 'second'].map(id => ({
    id, dataset: {}, style: {}, isConnected: true, offsetParent: {},
    classList: { contains: () => false },
    querySelector: selector => selector.includes('More actions')
      ? { click() { menuCard = id; } }
      : null,
    querySelectorAll: () => [],
    appendChild(button) { button.isConnected = true; },
  }));
  const anchor = {
    parentNode: {
      insertBefore(button) { button.parentNode = this; button.nextSibling = anchor; button.isConnected = true; },
    },
  };
  const menuItem = {
    textContent: 'Save to Watch later',
    getClientRects: () => [1],
    querySelector: () => null,
    click() { added.push(menuCard); menuCard = null; },
  };
  const scope = {
    location: { pathname: '/results' },
    document: {
      addEventListener() {}, removeEventListener() {},
      body: { contains: button => button.isConnected },
      querySelector: selector => selector === 'ytd-search' ? { querySelectorAll: () => cards } : anchor,
      querySelectorAll: () => menuCard ? [menuItem] : [],
      createElement: makeButton,
    },
    contextInvalidated: false,
    isChannelVideosPage: () => false,
    isPlaylistCard: () => false,
    isCardShorts: () => false,
    getComputedStyle: () => ({ visibility: 'visible' }),
    getCardVideoId: card => card.id,
    capturePageState: () => ({ pathname: scope.location.pathname }),
    isPageStateCurrent: page => page.pathname === scope.location.pathname,
    isCardPageCurrent: (card, id, page) => scope.isPageStateCurrent(page) && card.isConnected && card.id === id,
    confirm: () => true,
    sleep: () => pauseMenu || Promise.resolve(),
    watchLaterSaves: Promise.resolve(), waitForYouTubeToast: async () => 'saved', isYouTubeErrorToast: () => false,
    setTimeout() {}, clearTimeout() {},
    MutationObserver: class { observe() {} disconnect() {} },
    contentMessage(key, fallback) {
      if (key.startsWith('content_searchWatchLater')) {
        for (const lang of ['ja', 'en']) assert.ok(JSON.parse(read(`_locales/${lang}/messages.json`))[key]?.message);
      }
      return fallback;
    },
  };
  require('./action_button_harness').install(scope, read('content.js'));
  const labels = read('content.js').match(/  const searchWatchLaterLabels = \{[^]*?\n  \};/)?.[0];
  assert.ok(labels, 'localized card labels exist');
  vm.runInNewContext(`
    const SEARCH_WATCH_LATER_CARD_SELECTOR = 'ytd-video-renderer, yt-lockup-view-model';
    const SEARCH_WATCH_LATER_BUTTON_CLASS = 'ywh-search-watch-later-card';
    const WATCH_LATER_BADGE_HOST = '#meta, .yt-lockup-view-model__metadata, .yt-lockup-view-model-wiz__metadata';
    const watchLaterBadgeEnabled = false;
    const searchWatchLaterCardButtons = new Map();
    let watchLaterResult = null, searchWatchLaterSingleInProgress = 0, searchWatchLaterRefreshTimer = null;
    let pageNavigating = false, bulkButtonBar = null;
    let queueRunGeneration = 0, queueAbort = false, queueInProgress = false;
    let watchLaterBtn = null, watchLaterButtonContext = null, watchLaterBtnObserver = null;
    let watchLaterRunGeneration = 0, watchLaterAbort = false, watchLaterInProgress = false;
    ${labels}
    ${contentFunctions([
      'getBulkPageContext', 'findBulkActionAnchor', 'getSearchWatchLaterCards',
      'hasLiveBadge', 'isSearchWatchLaterVisible', 'findWatchLaterableCards', 'insertBulkButton',
      'removeBulkButtonBarIfEmpty', 'removeWatchLaterButton', 'removeSearchWatchLaterCardButtons',
      'ensureSearchWatchLaterCardButtons', 'ensureWatchLaterButton', 'updateWatchLaterButtonLabel', 'updateSearchWatchLaterMembership',
      'onWatchLaterBtnMutation', 'onWatchLaterClick', 'isShownMenuItem', 'watchLaterOneCard', 'saveToWatchLater',
      'buildBulkConfirmMessage', 'cancelBulkOperations',
    ])}
    const BULK_LARGE_COUNT_THRESHOLD = 100;
    function cardButton(card) { return searchWatchLaterCardButtons.get(card)?.button; }
    function bulkButton() { return watchLaterBtn; }
  `, scope);

  scope.ensureWatchLaterButton();
  const first = scope.cardButton(cards[0]);
  const second = scope.cardButton(cards[1]);
  const bulk = scope.bulkButton();
  assert.equal(first.type, 'button');
  assert.equal(first.textContent, '後で見る');
  assert.match(bulk.textContent, / 2$/);
  scope.ensureWatchLaterButton();
  assert.equal(scope.cardButton(cards[0]), first);

  const events = [];
  await first.click({
    isTrusted: true,
    preventDefault: () => events.push('default prevented'),
    stopPropagation: () => events.push('propagation stopped'),
  });
  assert.deepEqual(events, ['default prevented', 'propagation stopped']);
  assert.deepEqual(added, ['first']);
  assert.equal(first.disabled, true);

  cards[0].id = 'recycled';
  cards[0].style.display = 'none';
  scope.ensureWatchLaterButton();
  const replacement = scope.cardButton(cards[0]);
  assert.notEqual(replacement, first);
  assert.equal(first.isConnected, false);
  assert.equal(replacement.textContent, '後で見る');
  assert.match(bulk.textContent, / 1$/);
  await bulk.click({ isTrusted: true });
  assert.deepEqual(added, ['first', 'second']);

  let release;
  pauseMenu = new Promise(resolve => { release = resolve; });
  const pending = bulk.click({ isTrusted: true });
  assert.match(bulk.textContent, /1\/1.*中止/);
  await bulk.click({ isTrusted: true });
  assert.match(bulk.textContent, /中止中/);
  pauseMenu = null;
  release();
  await pending;
  assert.deepEqual(added, ['first', 'second']);

  scope.location.pathname = '/watch';
  scope.cancelBulkOperations();
  assert.ok([replacement, second, bulk].every(button => !button.isConnected));
}

async function main() {
  const checks = [
    ['1', () => {
      assert.equal(core.matchesExactChannelName(variant, query), true);
      assert.equal(core.matchesExactChannelName('DJ Noriken', query), false);
      assert.equal(core.matchesExactChannelName('', '　'), false);
    }],
    ['2–3', verifyFilter],
    ['4', verifyBatchTargets],
    ['4 (操作)', verifySearchActions],
  ];
  for (const [requirements, run] of checks) {
    try {
      await run();
      console.log(`PASS REQ-${requirements}`);
    } catch (error) {
      console.error(`FAIL REQ-${requirements}: ${error.message}`);
      process.exitCode = 1;
    }
  }
}

void main();
