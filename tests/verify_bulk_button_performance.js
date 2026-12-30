'use strict';
// Run directly with node. YWH_TEST_ROOT selects the unchanged source for the red run.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const root = process.env.YWH_TEST_ROOT || path.join(__dirname, '..');
const source = fs.readFileSync(path.join(root, 'content.js'), 'utf8');
const fn = name => source.match(new RegExp(`  (?:async )?function ${name}\\([^]*?\\n  }`))?.[0] || '';

function boot() {
  let now = 0, generation = 0, serial = 0;
  const events = [], intervals = new Map(), timeouts = new Map(), observers = [];
  const metrics = { reads: 0, scans: 0, labels: 0, inserts: 0 };
  class Element {
    constructor(tag = 'div') {
      this.tagName = tag.toUpperCase(); this.children = []; this.parentNode = null;
      this.dataset = {}; this.visible = true; this._text = ''; this._disabled = false;
      this.style = new Proxy({}, { set: (object, key, value) => {
        if (this.tagName === 'BUTTON') { metrics.labels++; events.push('write'); }
        object[key] = value; return true;
      } });
    }
    get isConnected() { return this === body || !!this.parentNode?.isConnected; }
    get offsetParent() { now += this.readDelay || 0; metrics.reads++; events.push('read'); return this.visible && this.style.display !== 'none' ? this.parentNode : null; }
    get nextSibling() { return this.parentNode?.children[this.parentNode.children.indexOf(this) + 1] || null; }
    get previousElementSibling() { return this.parentNode?.children[this.parentNode.children.indexOf(this) - 1] || null; }
    get firstChild() { return this.children[0] || null; }
    get firstElementChild() { return this.firstChild; }
    get lastElementChild() { return this.children.at(-1) || null; }
    get textContent() { return this._text; }
    set textContent(value) { this._text = value; metrics.labels++; events.push('write'); }
    get disabled() { return this._disabled; }
    set disabled(value) { this._disabled = value; metrics.labels++; events.push('write'); }
    contains(node) { return node === this || this.children.some(child => child.contains(node)); }
    remove() {
      if (this.parentNode) this.parentNode.children.splice(this.parentNode.children.indexOf(this), 1);
      this.parentNode = null;
    }
    insertBefore(node, anchor) {
      node.remove();
      this.children.splice(anchor ? this.children.indexOf(anchor) : this.children.length, 0, node);
      node.parentNode = this; metrics.inserts++; events.push('write'); return node;
    }
    appendChild(node) { return this.insertBefore(node, null); }
    addEventListener() {}
    setAttribute() {}
    querySelector(selector) {
      if (selector === 'a[href*="/watch?v="]') return this.id ? { href: `https://www.youtube.com/watch?v=${this.id}` } : null;
      if (selector === 'a[href*="/shorts/"]') return this.shorts ? {} : null;
      if (selector === '.badge-style-type-live-now') return this.live ? {} : null;
      return null;
    }
    querySelectorAll() { return []; }
  }
  const body = new Element(), related = new Element(); body.appendChild(related);
  const cards = [];
  const scope = {
    console, Map, URL, URLSearchParams, Date: { now: () => now },
    contextInvalidated: false, recoInterval: null, location: { pathname: '/watch', href: 'https://www.youtube.com/watch?v=current' },
    refreshWatchLaterBadges() {},
    queueAllBtn: null, watchLaterBtn: null, queueBtnObserver: null, watchLaterBtnObserver: null,
    queueButtonContext: null, watchLaterButtonContext: null, bulkButtonBar: null, playlistHideToggle: null,
    syncPlaylistHideToggle() {}, onPlaylistHideToggleClick() {},
    queueInProgress: false, watchLaterInProgress: false, watchLaterResult: null,
    getBulkPageContext: () => scope.context, context: 'watch',
    getCurrentVideoId: () => 'current', getVideoIdFromHref: href => new URL(href).searchParams.get('v'),
    RELATED_CARD_SELECTORS: '#related yt-lockup-view-model',
    getCurrentPlaylistId: () => 'PL', findChannelBulkActionCards: () => cards.filter(c => c.isConnected),
    findPlaylistUnwatchedCards: () => cards.filter(c => c.isConnected), refreshPlaylistWatchedState() {},
    findChannelBulkAnchor: () => related.firstChild, findPlaylistBulkAnchor: () => cards.find(c => c.isConnected),
    checkRecommendations() {}, onQueueAllClick() {}, onWatchLaterClick() {},
    capturePageState: () => ({ generation, href: scope.location.href }),
    isPageStateCurrent: page => page.generation === generation && page.href === scope.location.href,
    contentMessage: (_key, fallback) => fallback,
    document: {
      hidden: false, body, createElement: tag => new Element(tag),
      querySelectorAll() { metrics.scans++; return cards.filter(c => c.isConnected); },
    },
    MutationObserver: class {
      constructor(callback) { this.callback = callback; observers.push(this); }
      observe(target) { this.target = target; this.active = true; }
      disconnect() { this.active = false; }
    },
    setInterval(callback) { intervals.set(++serial, callback); return serial; }, clearInterval: id => intervals.delete(id),
    setTimeout(callback, delay) { timeouts.set(++serial, { callback, at: now + delay }); return serial; },
    clearTimeout: id => timeouts.delete(id),
  };
  vm.createContext(scope);
  require('./action_button_harness').install(scope, source);
  const names = ['hasLiveBadge', 'findQueueableCards', 'findWatchLaterableCards', 'findWatchLaterAnchor',
    'getWatchBulkButtonSnapshot', 'findBulkActionAnchor', 'isChipBarHost',
    'ensureChannelBulkButtonBar', 'insertBulkButton', 'placePlaylistHideToggle', 'removeBulkButtonBarIfEmpty',
    'removeQueueAllButton', 'removeWatchLaterButton', 'updateQueueButtonLabel', 'updateWatchLaterButtonLabel',
    'ensureQueueAllButton', 'ensureWatchLaterButton', 'onQueueBtnMutation', 'onWatchLaterBtnMutation',
    'startRecoPolling', 'stopRecoPolling', 'onBulkButtonsVisibilityChange'];
  vm.runInContext('let watchBulkButtonSnapshot = null;\n' + names.map(fn).join('\n'), scope);
  function advance(ms) {
    const end = now + ms;
    for (;;) {
      const due = [...timeouts].filter(([, t]) => t.at <= end).sort((a, b) => a[1].at - b[1].at)[0];
      if (!due) break;
      timeouts.delete(due[0]); now = due[1].at; due[1].callback();
    }
    now = end;
  }
  return {
    scope, cards, related, body, metrics, events, observers, advance,
    add(id, options = {}) {
      const card = new Element('yt-lockup-view-model'); card.id = id;
      Object.assign(card, options); related.appendChild(card); cards.push(card); return card;
    },
    reset() { Object.keys(metrics).forEach(key => { metrics[key] = 0; }); events.length = 0; },
    tick() { advance(1000); for (const callback of intervals.values()) callback(); },
    ensure() { scope.ensureQueueAllButton(); scope.ensureWatchLaterButton(); },
    navigate(sameUrl = false) { generation++; if (!sameUrl) scope.location.href += '&next=1'; },
    removeButton(key) {
      const button = scope[key], parent = button.parentNode;
      button.remove();
      for (const observer of observers.filter(o => o.active && o.target === parent)) {
        observer.callback([{ removedNodes: [button], addedNodes: [] }]);
      }
    },
  };
}

let passed = 0, failed = 0;
function test(name, run) {
  try { run(); passed++; console.log('PASS', name); }
  catch (error) { failed++; console.error('FAIL', name, error.message); }
}
test('REQ-1 unchanged visible ticks perform zero label writes and zero reinsertions', () => {
  const h = boot(); h.add('one'); h.add('two'); h.scope.startRecoPolling(); h.reset();
  for (let i = 0; i < 12; i++) h.tick();
  assert.equal(h.metrics.labels, 0, 'unchanged labels must not invalidate layout');
  assert.equal(h.metrics.inserts, 0, 'queue and watch-later must not swap on every tick');
});
test('REQ-2 one card visibility read per refresh, with every read before the first write', () => {
  const h = boot(); for (let i = 0; i < 80; i++) h.add('v' + i, { visible: i >= 20 });
  h.reset(); h.ensure();
  assert.equal(h.metrics.reads, h.cards.length, 'anchor and both counts share visibility');
  const firstWrite = h.events.indexOf('write');
  assert(firstWrite >= 0); assert(!h.events.slice(firstWrite).includes('read'), 'no layout read after a button write');
  assert.equal(h.metrics.scans, 1, 'one related-list query');
});
test('REQ-2 slow first measurement is still shared by both buttons', () => {
  const h = boot();
  for (let i = 0; i < 80; i++) h.add('v' + i, { readDelay: 100 });
  h.reset(); h.ensure();
  assert.equal(h.metrics.reads, 80, 'an eight-second measurement must not expire before the second button');
  assert.equal(h.metrics.scans, 1);
  assert(!h.events.slice(h.events.indexOf('write')).includes('read'));
});
test('REQ-3 three unchanged one-second ticks do not rescan related cards', () => {
  const h = boot(); h.add('one'); h.scope.startRecoPolling(); h.reset();
  for (let i = 0; i < 3; i++) h.tick();
  assert.equal(h.metrics.reads, 0); assert.equal(h.metrics.scans, 0);
});
test('REQ-6 additions, removals, hidden sections and recycled hrefs catch up within five seconds', () => {
  const h = boot(); const one = h.add('one'); h.scope.startRecoPolling();
  function settle(queue, later) {
    for (let i = 0; i < 5; i++) h.tick();
    assert(h.scope.queueAllBtn.textContent.endsWith(` ${queue}`), `expected queue ${queue}, got ${h.scope.queueAllBtn.textContent}`);
    assert(h.scope.watchLaterBtn.textContent.endsWith(` ${later}`), `expected later ${later}, got ${h.scope.watchLaterBtn.textContent}`);
    assert.equal(h.scope.queueAllBtn.disabled, queue === 0);
    assert.equal(h.scope.watchLaterBtn.disabled, later === 0);
  }
  const two = h.add('two'); settle(2, 2);
  two.visible = false; settle(1, 1);
  one.id = 'current'; settle(1, 0); // Queue keeps its existing seed-current semantics.
  one.remove(); settle(0, 0);
  two.visible = true; settle(1, 1);
  two.live = true; settle(0, 0);
});
test('GUARD-2 counts match fresh action targets, retaining all existing exclusions and dim cards', () => {
  const h = boot(); h.add('normal'); h.add('current'); h.add('dim', { dataset: { watchedDimmed: 'true' } });
  h.add('hidden', { visible: false }); h.add('short', { shorts: true }); h.add('live', { live: true });
  h.add('watched', { dataset: { watchedHidden: 'true' } });
  h.add('shortHidden', { dataset: { shortsHidden: 'true' } });
  h.add('movieHidden', { dataset: { movieHidden: 'true' } });
  const styleHidden = h.add('styleHidden'); styleHidden.style.display = 'none'; h.add('');
  h.ensure();
  assert(h.scope.queueAllBtn.textContent.endsWith(` ${h.scope.findQueueableCards('watch').length}`));
  assert(h.scope.watchLaterBtn.textContent.endsWith(` ${h.scope.findWatchLaterableCards('watch').length}`));
  assert.equal(h.scope.findWatchLaterableCards('watch').length, 2);
  assert.equal(h.scope.findQueueableCards('watch').length, 5);
});
test('REQ-4 both removed buttons return at 100ms in queue/later/card order without layout reads', () => {
  for (const key of ['queueAllBtn', 'watchLaterBtn']) {
    const h = boot(); const card = h.add('one'); h.ensure(); h.reset(); h.removeButton(key);
    h.advance(99); assert(!h.scope[key].isConnected);
    h.advance(1); assert(h.scope[key].isConnected);
    assert(h.scope.queueAllBtn.nextSibling === h.scope.watchLaterBtn, 'queue must remain before later');
    assert.equal(h.scope.watchLaterBtn.nextSibling, card);
    assert.equal(h.metrics.reads, 0, 'button removal alone does not invalidate card visibility');
  }
});
test('REQ-5 hidden startup, timer and reinsertion callbacks do no bulk layout work', () => {
  const h = boot(); h.add('one'); h.scope.document.hidden = true; h.reset(); h.scope.startRecoPolling();
  for (let i = 0; i < 10; i++) h.tick();
  assert.deepEqual(h.metrics, { reads: 0, scans: 0, labels: 0, inserts: 0 });
  h.scope.document.hidden = false; h.tick(); assert(h.scope.queueAllBtn.isConnected);
  h.scope.document.hidden = true; h.removeButton('queueAllBtn'); h.reset(); h.advance(100); h.tick();
  assert.deepEqual(h.metrics, { reads: 0, scans: 0, labels: 0, inserts: 0 });
  h.scope.document.hidden = false; h.tick(); assert(h.scope.queueAllBtn.isConnected);
});
test('REQ-7 channel and playlist tabs opened in the background show their buttons once visible', () => {
  for (const context of ['channel', 'playlist']) {
    const h = boot(); h.scope.context = context; h.add('one'); h.scope.document.hidden = true;
    h.ensure(); assert.equal(h.scope.queueAllBtn, null, 'hidden tabs do no bulk work');
    h.scope.document.hidden = false; h.scope.onBulkButtonsVisibilityChange();
    assert(h.scope.queueAllBtn?.isConnected && h.scope.watchLaterBtn?.isConnected, `${context} buttons after showing the tab`);
  }
});
test('GUARD-3 same-URL navigation, URL changes and detached anchors invalidate the cached view', () => {
  for (const mode of ['same', 'url', 'detach']) {
    const h = boot(); const old = h.add('old'); h.ensure(); old.visible = false;
    const next = h.add('next');
    if (mode === 'detach') old.remove(); else h.navigate(mode === 'same');
    h.ensure(); assert.equal(h.scope.watchLaterBtn.nextSibling, next);
    assert(h.scope.watchLaterBtn.textContent.endsWith(' 1'));
  }
});
test('GUARD-4 channel and playlist placement/order and in-progress labels remain intact', () => {
  for (const context of ['channel', 'playlist']) {
    const h = boot(); h.scope.context = context; const card = h.add('one'); h.ensure();
    assert(h.scope.queueAllBtn.nextSibling === h.scope.watchLaterBtn, 'queue must remain before later');
    assert.equal(h.scope.bulkButtonBar.nextSibling, card);
    assert.equal(h.scope.watchLaterBtn.nextSibling, h.scope.playlistHideToggle);
    assert.equal(!!h.scope.playlistHideToggle, context === 'playlist');
    h.scope.queueInProgress = h.scope.watchLaterInProgress = true;
    h.scope.queueAllBtn.textContent = 'queue progress'; h.scope.watchLaterBtn.textContent = 'later progress';
    h.ensure(); assert.equal(h.scope.queueAllBtn.textContent, 'queue progress');
    assert.equal(h.scope.watchLaterBtn.textContent, 'later progress');
  }
});
console.log(`${passed} passed, ${failed} failed`);
process.exitCode = failed ? 1 : 0;
