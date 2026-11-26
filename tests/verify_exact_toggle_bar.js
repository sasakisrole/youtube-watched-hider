'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const read = file => fs.readFileSync(path.join(__dirname, '..', file), 'utf8');
const helpers = read('tests/verify_official_search_filter_settings.js')
  .split('\nasync function main() {')[0];
const { createStorageStub, loadRuntime, createCard, settle, MutationObserverStub } = new Function(
  'require', '__dirname', `${helpers}\nreturn { createStorageStub, loadRuntime, createCard, settle, MutationObserverStub };`
)(require, __dirname);

const content = read('content.js');
const id = 'yt-watched-hider-search-exact-match';
const settingsKey = 'officialSearchFilter';
const hiddenClass = 'ywh-osf-hidden';
const contentFunctions = names => names.map(name => {
  const found = content.match(new RegExp(`  (?:async )?function ${name}\\([^]*?\\n  }`));
  assert.ok(found, `${name} exists`);
  return found[0];
}).join('\n');

async function openSearch({ showSearchFilter, exactChannelMatch, hideOtherGlobal = false, language = 'ja' }) {
  const r = loadRuntime();
  const { document, context } = r;
  const storage = createStorageStub({ schemaVersion: 1, exactChannelMatch, hideOtherGlobal });
  storage.store.showSearchFilter = showSearchFilter;
  const messages = JSON.parse(read(`_locales/${language}/messages.json`));
  context.chrome = storage.chrome;
  let storageListener;
  const addStorageListener = context.chrome.storage.onChanged.addListener;
  context.chrome.storage.onChanged.addListener = listener => {
    storageListener = listener;
    addStorageListener(listener);
  };
  context.chrome.i18n = {
    getMessage(key, args = []) {
      return messages[key]?.message.replace(/\$(\d+)/g, (_, position) => args[position - 1]) || '';
    },
  };
  context.YWHOfficialProfileStore = require('../official_profile_store.js');
  r.location.href = 'https://www.youtube.com/results?search_query=Target';

  const proto = Object.getPrototypeOf(document.body);
  Object.defineProperties(proto, {
    nextSibling: { configurable: true, get() { return this.parentNode?.children[this.parentNode.children.indexOf(this) + 1] || null; } },
    offsetParent: { configurable: true, get() { return this.parentNode; } },
  });
  proto.insertBefore = function (node, reference) {
    node.remove();
    node.parentNode = this;
    this.children.splice(this.children.indexOf(reference), 0, node);
  };
  proto.matches = function (selector) {
    return this.parentNode?.querySelectorAll(selector).includes(this) || false;
  };
  proto.closest = function (selector) {
    return this.matches(selector) ? this : this.parentNode?.closest(selector) || null;
  };
  document.querySelector = selector => document.querySelectorAll(selector)[0] || null;
  const results = document.createElement('ytd-search');
  const section = document.createElement('ytd-section-list-renderer');
  document.body.appendChild(results);
  results.appendChild(section);
  const cards = {
    match: createCard(document, 'match', '/@target', 'Target'),
    other: createCard(document, 'other', '/@other', 'Other'),
    unknown: createCard(document, 'unknown', '', ''),
  };
  for (const card of Object.values(cards)) section.appendChild(card);

  const pending = new Map();
  let timer = 0;
  Object.assign(context, {
    setTimeout(callback) { pending.set(++timer, callback); return timer; },
    clearTimeout(timerId) { pending.delete(timerId); },
    contextInvalidated: false,
    pageNavigating: false,
    watchedDisplaySettings: {},
    getCardVideoId: card => card.querySelector('a[href*="/watch?v="]')?.getAttribute('href').split('=')[1],
    isPlaylistCard: () => false,
    isCardShorts: () => false,
    getComputedStyle: () => ({ visibility: 'visible' }),
    ensureSearchWatchLaterCardButtons() {},
    onQueueAllClick() {},
    onWatchLaterClick() {},
  });
  require('./action_button_harness').install(context, content);
  const observerSource = content.slice(content.indexOf('  observer = new MutationObserver((mutations) => {'),
    content.indexOf('\n  refreshContentObservation();', content.indexOf('  observer = new MutationObserver((mutations) => {')));
  vm.runInNewContext(`
    const SEARCH_WATCH_LATER_CARD_SELECTOR = 'ytd-video-renderer, yt-lockup-view-model';
    const ALL_CARD_SELECTORS = SEARCH_WATCH_LATER_CARD_SELECTOR;
    const RELEVANT_ADDED_SELECTORS = ALL_CARD_SELECTORS;
    let bulkButtonBar = null, searchWatchLaterRefreshTimer = null, observer;
    let queueAllBtn = null, queueInProgress = false, queueButtonContext = null, queueBtnObserver = null;
    let watchLaterBtn = null, watchLaterInProgress = false, watchLaterButtonContext = null, watchLaterBtnObserver = null;
    ${contentFunctions([
      'contentMessage', 'getBulkPageContext', 'findBulkActionAnchor', 'insertBulkButton',
      'removeBulkButtonBarIfEmpty', 'ensureQueueAllButton', 'onQueueBtnMutation', 'ensureSearchLoadAllButton',
      'searchLoadAllLabel', 'bindSearchLoadAllButton', 'updateQueueButtonLabel', 'findQueueableCards',
      'ensureWatchLaterButton', 'onWatchLaterBtnMutation', 'updateWatchLaterButtonLabel', 'findWatchLaterableCards',
      'getSearchWatchLaterCards', 'isSearchWatchLaterVisible', 'hasLiveBadge', 'isSearchWatchLaterMutation',
    ])}
    ${observerSource}
    observer.observe(document.body, { attributes: true, subtree: true });
  `, context);
  const [contentObserver] = MutationObserverStub.instances;
  r.run();
  await settle();
  context.ensureQueueAllButton();
  context.ensureWatchLaterButton();
  return {
    ...r, storage, cards, results, section,
    button: () => document.getElementById(id),
    panel: () => document.getExtensionElementById('ywh-osf-panel'),
    hidden: () => Object.entries(cards).filter(([, card]) => card.classList.contains(hiddenClass)).map(([key]) => key),
    advance() {
      for (const [timerId, callback] of [...pending]) {
        if (pending.delete(timerId)) callback();
      }
    },
    async changeFilter(action) {
      const previous = new Map(Object.values(cards).map(card => [card, card.className]));
      action();
      await settle();
      const changes = [...previous].filter(([card, className]) => card.className !== className)
        .map(([target]) => ({ target, type: 'attributes', attributeName: 'class', addedNodes: [] }));
      if (changes.length) contentObserver.emit(changes);
      this.advance();
    },
    click(button) {
      assert.ok(button, 'exact match switch exists');
      return this.changeFilter(() => button.click());
    },
    setPanelVisibility(value) {
      return this.changeFilter(() => {
        storage.store.showSearchFilter = value;
        storageListener({ showSearchFilter: { newValue: value } }, 'local');
      });
    },
    assertBulkCount(count) {
      for (const buttonId of ['yt-watched-hider-queue-all', 'yt-watched-hider-watch-later']) {
        const button = document.getElementById(buttonId);
        assert.ok(button.textContent.endsWith(` ${count}`), button.textContent);
        assert.equal(button.disabled, count === 0);
      }
    },
    cleanup() { context._ywhOfficialSearchFilter.cleanup(); },
  };
}

async function verifySwitch() {
  const r = await openSearch({ showSearchFilter: false });
  try {
    const button = r.button();
    assert.ok(button, 'the top row contains an exact match switch');
    assert.deepEqual(r.results.children.map(child => child.id), [
      id, 'yt-watched-hider-search-load-all', 'yt-watched-hider-queue-all', 'yt-watched-hider-watch-later', '',
    ]);
    assert.equal(button.getAttribute('role'), 'switch');
    assert.equal(button.getAttribute('aria-checked'), 'false');
    assert.equal(button.textContent, '完全一致: オフ');
    await r.click(button);
    assert.equal(r.storage.store[settingsKey].exactChannelMatch, true);
    assert.equal(button.getAttribute('aria-checked'), 'true');
    assert.equal(button.textContent, '完全一致: オン 2件非表示');
    r.assertBulkCount(1);
    await r.click(button);
    assert.equal(r.storage.store[settingsKey].exactChannelMatch, false);
    assert.equal(button.getAttribute('aria-checked'), 'false');
    assert.equal(button.textContent, '完全一致: オフ');
    r.assertBulkCount(3);
  } finally { r.cleanup(); }
}

async function verifyWithoutPanel(exactChannelMatch, expectedHidden) {
  const r = await openSearch({ showSearchFilter: false, exactChannelMatch, hideOtherGlobal: true });
  try {
    assert.equal(r.panel(), null);
    assert.deepEqual(r.hidden(), expectedHidden);
    assert.equal(r.document.body.getAttribute('data-ywh-osf-active'), String(exactChannelMatch));
    r.assertBulkCount(3 - expectedHidden.length);
    if (exactChannelMatch) {
      await r.setPanelVisibility(true);
      assert.ok(r.panel());
      assert.deepEqual(r.hidden(), ['match', 'other', 'unknown'], 'official mode also hides the matching unregistered card');
      r.assertBulkCount(0);
      await r.setPanelVisibility(false);
      assert.equal(r.panel(), null);
      assert.deepEqual(r.hidden(), expectedHidden);
      assert.equal(r.button().textContent, '完全一致: オン 2件非表示');
      r.assertBulkCount(1);
    }
  } finally { r.cleanup(); }
}

async function verifySync() {
  const r = await openSearch({ showSearchFilter: true, language: 'en' });
  try {
    const panel = r.panel();
    const panelSwitch = panel.querySelector('[data-exact-channel-match]');
    const count = panel.querySelector('[data-exact-hidden-count]');
    await r.click(panelSwitch);
    assert.equal(r.button()?.getAttribute('aria-checked'), 'true');
    assert.equal(r.button().textContent, 'Exact match: On 2 hidden');
    assert.equal(count.hidden, false);
    assert.equal(count.querySelector('dd').textContent, '2');
    r.assertBulkCount(1);
    await r.click(r.button());
    assert.equal(panelSwitch.getAttribute('aria-checked'), 'false');
    assert.equal(r.button().textContent, 'Exact match: Off');
    assert.equal(count.hidden, true);
    r.assertBulkCount(3);
  } finally { r.cleanup(); }
}

(async () => {
  for (const [req, verify] of [
    [1, verifySwitch],
    [2, () => verifyWithoutPanel(true, ['other', 'unknown'])],
    [3, () => verifyWithoutPanel(false, [])],
    [4, verifySync],
  ]) {
    try {
      await verify();
      console.log(`PASS REQ-${req}`);
    } catch (error) {
      console.error(`FAIL REQ-${req}: ${error.stack}`);
      process.exitCode = 1;
    }
  }
})();
