'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { openSearch } = require('./verify_exact_toggle_bar');

async function verifyCountRefresh() {
  const search = await openSearch({ showSearchFilter: false });
  try {
    search.assertBulkCount(3);
    await search.click(search.button());
    assert.deepEqual(search.hidden(), ['other', 'unknown']);
    search.assertBulkCount(1);
    await search.click(search.button());
    assert.deepEqual(search.hidden(), []);
    search.assertBulkCount(3);
    assert.deepEqual(Array.from(search.contentObserver.options.attributeFilter), ['href']);
    await verifyWatchedLookup(search);
  } finally {
    search.cleanup();
  }
}

async function verifyWatchedLookup(search) {
  const { context } = search;
  const content = fs.readFileSync(path.join(__dirname, '..', 'content.js'), 'utf8');
  const functions = ['processPage', 'hideCard'].map(name =>
    content.match(new RegExp(`  (?:async )?function ${name}\\([^]*?\\n  }`))[0]);
  let resolveLookup;
  const lookup = new Promise(resolve => { resolveLookup = resolve; });
  Object.assign(context, {
    enabled: true,
    processRunning: false,
    processQueued: false,
    SELECTORS: { videoLink: 'a[href*="/watch?v="]' },
    capturePageState: () => search.location.href,
    isPageStateCurrent: page => page === search.location.href,
    isCardPageCurrent: (card, id, page) =>
      card.isConnected && context.getCardVideoId(card) === id && context.isPageStateCurrent(page),
    hideShortsCards() {},
    hideMovieCards() {},
    getVideoIdFromHref: href => new URL(href, search.location.href).searchParams.get('v'),
    getCurrentVideoId: () => null,
    hasYouTubeSeekbar: () => false,
    getCachedWatchedState: () => undefined,
    lookupWatchedForIds: () => lookup,
    rememberWatched() {},
    shouldHideOnCurrentPage: () => true,
  });
  for (const card of Object.values(search.cards)) {
    const link = card.querySelector(context.SELECTORS.videoLink);
    link.href = link.getAttribute('href');
  }
  vm.runInContext(functions.join('\n'), context);
  const processing = context.processPage();
  search.assertBulkCount(3);
  resolveLookup({ other: true });
  await processing;
  assert.equal(search.cards.other.dataset.watchedHidden, 'true');
  search.advance();
  search.assertBulkCount(2);
}

function verifySpacing() {
  const css = fs.readFileSync(path.join(__dirname, '..', 'content.css'), 'utf8');
  const declarations = selector => css.split(`${selector} {`)[1]?.split('}')[0];
  const margin = selector => declarations(selector)?.match(/\bmargin:\s*([^;]+);/)?.[1];
  assert.equal(margin('.ywh-action'), '8px 8px 12px 0');
  assert.equal(margin('.ywh-action--queue[data-ywh-action-context="search"]'), margin('.ywh-action'));
  assert.equal(margin('.ywh-action--queue'), margin('.ywh-action'));
  assert.equal(margin('.ywh-action[data-ywh-action-context="channel"]'), '0');
}

async function main() {
  for (const [req, verify] of [[1, verifyCountRefresh], [2, verifySpacing]]) {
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
