'use strict';
const assert = require('node:assert/strict');
const { test } = require('node:test');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const root = process.env.YWH_TEST_ROOT || path.join(__dirname, '..');
const source = fs.readFileSync(path.join(root, 'content.js'), 'utf8');
const fn = name => source.match(new RegExp(`  (?:async )?function ${name}\\([^]*?\\n  }`))?.[0] || '';
function deferred() {
  let resolve;
  const promise = new Promise(done => { resolve = done; });
  return { promise, resolve };
}
function card(id) {
  return { id, isConnected: true, querySelector: () => ({ click() {} }) };
}
function button() { return { isConnected: true, style: {}, dataset: {}, textContent: 'ready' }; }
function boot(cards) {
  const actions = [], scope = {
    console, URL, location: { pathname: '/watch', href: 'https://www.youtube.com/watch?v=current' },
    DBClient: { contextInvalidated: false },
    getCurrentVideoId: () => 'current', getCardVideoId: c => c.id, isPlaylistCard: () => false,
    getBulkPageContext: () => scope.context,
    findQueueableCards: () => cards, findWatchLaterableCards: () => cards,
    refreshPlaylistWatchedState: async () => {},
    seedQueueWithCurrentVideo: async () => ({ ok: true }),
    queueOneCard: async c => { actions.push(c.id); return { ok: true }; },
    watchLaterOneCard: async c => { actions.push(c.id); return { ok: true }; },
    context: 'channel', confirm: () => true, buildBulkConfirmMessage: () => 'confirm',
    sleep: async () => {}, setTimeout: () => 1, contentMessage: (_key, fallback) => fallback,
    updateQueueButtonLabel() {}, updateWatchLaterButtonLabel() {},
    clearTimeout() {}, searchWatchLaterRefreshTimer: null, watchLaterButtonContext: null,
    removeSearchWatchLaterCardButtons() {},
    queueAllBtn: button(), watchLaterBtn: button(),
    queueInProgress: false, watchLaterInProgress: false, queueAbort: false, watchLaterAbort: false,
    queueRunGeneration: 0, watchLaterRunGeneration: 0, watchLaterResult: null, searchWatchLaterSingleInProgress: 0,
    document: { querySelectorAll: () => [], body: { click() {} }, addEventListener() {}, removeEventListener() {} },
  };
  vm.createContext(scope);
  require('./action_button_harness').install(scope, source);
  const lifecycle = source.match(/  \/\/ Page response lifecycle: begin[^]*?  \/\/ Page response lifecycle: end/);
  vm.runInContext(lifecycle ? lifecycle[0] : 'let pageGeneration = 0;', scope);
  vm.runInContext(fn('cancelBulkOperations') + fn('onQueueAllClick') + fn('onWatchLaterClick'), scope);
  scope.navigate = () => {
    vm.runInContext('pageGeneration++', scope);
    if (scope.cancelBulkOperations) scope.cancelBulkOperations();
    else { scope.queueInProgress = scope.watchLaterInProgress = false; }
  };
  return { scope, actions };
}
for (const kind of ['queue', 'watchLater']) {
  const entry = kind === 'queue' ? 'onQueueAllClick' : 'onWatchLaterClick';
  const action = kind === 'queue' ? 'queueOneCard' : 'watchLaterOneCard';
  const buttonKey = kind === 'queue' ? 'queueAllBtn' : 'watchLaterBtn';
  const flag = kind + 'InProgress';
  for (const change of ['same-url-navigation', 'url-before-event', 'button-replacement']) {
    test(`${kind} stops the old batch after ${change}`, async () => {
      const cards = [card('one'), card('two')], h = boot(cards);
      h.scope[action] = async c => {
        h.actions.push(c.id);
        if (change === 'url-before-event') h.scope.location.href += '&next=1';
        else h.scope.navigate();
        if (change === 'button-replacement') h.scope[buttonKey] = button();
        return { ok: true };
      };
      await h.scope[entry]();
      assert.deepEqual(h.actions, ['one']);
      if (change === 'button-replacement') assert.equal(h.scope[buttonKey].textContent, 'ready');
    });
  }
  test(`${kind} never acts on the recycled second card`, async () => {
    const cards = [card('one'), card('two')], h = boot(cards);
    h.scope[action] = async c => { h.actions.push(c.id); cards[1].id = 'replacement'; return { ok: true }; };
    await h.scope[entry](); assert.deepEqual(h.actions, ['one']);
  });
  test(`${kind} cannot continue after navigation while playlist status is pending`, async () => {
    const h = boot([card('one')]), pending = deferred();
    h.scope.context = 'playlist'; h.scope.refreshPlaylistWatchedState = () => pending.promise;
    const work = h.scope[entry](); h.scope.navigate(); pending.resolve(); await work;
    assert.deepEqual(h.actions, []);
  });
  test(`${kind} old completion cannot unlock or relabel a new batch`, async () => {
    const h = boot([card('one')]), old = deferred(), next = deferred();
    h.scope[action] = () => old.promise;
    const first = h.scope[entry](); await new Promise(done => setImmediate(done));
    h.scope.navigate(); h.scope[buttonKey] = button();
    h.scope[action] = () => next.promise;
    const second = h.scope[entry](); await new Promise(done => setImmediate(done));
    assert.equal(h.scope[flag], true);
    const text = h.scope[buttonKey].textContent;
    old.resolve({ ok: true }); await first;
    assert.equal(h.scope[flag], true); assert.equal(h.scope[buttonKey].textContent, text);
    next.resolve({ ok: true }); await second; assert.equal(h.scope[flag], false);
  });
  for (const reason of ['empty', 'declined']) {
    test(`${kind} ${reason} before start preserves the button and does not claim completion`, async () => {
      const h = boot(reason === 'empty' ? [] : [card('one')]);
      h.scope.confirm = () => false;
      h.scope[buttonKey].style.background = 'original';
      await h.scope[entry]();
      assert.deepEqual(h.actions, []);
      assert.equal(h.scope[flag], false);
      assert.equal(h.scope[buttonKey].textContent, 'ready');
      assert.equal(h.scope[buttonKey].style.background, 'original');
    });
  }
  test(`${kind} normal batching and explicit stop still work`, async () => {
    const h = boot([card('one'), card('two')]);
    await h.scope[entry](); assert.deepEqual(h.actions, ['one', 'two']);
    h.actions.length = 0;
    h.scope[action] = async c => { h.actions.push(c.id); h.scope[kind + 'Abort'] = true; return { ok: true }; };
    await h.scope[entry](); assert.deepEqual(h.actions, ['one']);
  });
}
test('watchLater stops and says so when YouTube does not reply', async () => {
  const h = boot([card('one'), card('two'), card('three')]);
  h.scope.watchLaterOneCard = async c => {
    h.actions.push(c.id);
    return c.id === 'two' ? { ok: false, reason: 'no-reply' } : { ok: true };
  };
  await h.scope.onWatchLaterClick();
  assert.deepEqual(h.actions, ['one', 'two']);
  assert.equal(h.scope.watchLaterBtn.dataset.ywhActionState, 'failed');
  assert.match(h.scope.watchLaterBtn.textContent, /1件追加 \/ YouTubeの返事がなく停止/);
});
test('watchLater keeps its result on screen until it was seen', async () => {
  const h = boot([card('one'), card('two')]), timers = [];
  let shown = null;
  h.scope.setTimeout = fn => timers.push(fn);
  h.scope.clearTimeout = id => { if (id) timers[id - 1] = () => {}; };
  h.scope.document.addEventListener = (_type, fn) => { shown = fn; };
  vm.runInContext(fn('updateWatchLaterButtonLabel'), h.scope);
  h.scope.watchLaterOneCard = async () => {
    h.scope.watchLaterBtn = button(); // redrawn while waiting
    return { ok: false, reason: 'no-reply' };
  };
  await h.scope.onWatchLaterClick();
  const shows = pattern => { h.scope.updateWatchLaterButtonLabel(); assert.match(h.scope.watchLaterBtn.textContent, pattern); };
  shows(/返事がなく停止/);
  h.scope.watchLaterBtn = button();
  shows(/返事がなく停止/);
  h.scope.document.hidden = true; shown(); timers[0]();
  shows(/返事がなく停止/);
  h.scope.document.hidden = false; shown(); timers[1]();
  shows(/^後で見る 2$/);
  // The timer of an earlier run leaves the next result alone.
  h.scope.watchLaterOneCard = async () => ({ ok: true });
  await h.scope.onWatchLaterClick();
  const early = timers.at(-1);
  h.scope.watchLaterOneCard = async () => ({ ok: false });
  await h.scope.onWatchLaterClick(); early();
  shows(/2件失敗/);
});
test('watchLater reports a failure that arrives after the list was redrawn', async () => {
  const h = boot([card('one'), card('two'), card('three')]);
  h.scope.watchLaterOneCard = async c => {
    h.actions.push(c.id);
    if (c.id === 'one') return { ok: true };
    h.scope.watchLaterBtn = button();
    return { ok: false, reason: 'youtube-error' };
  };
  await h.scope.onWatchLaterClick();
  assert.deepEqual(h.actions, ['one', 'two']);
  assert.match(h.scope.watchLaterBtn.textContent, /1件追加 \/ 1件失敗/);
});
test('watchLater drops the earlier result when the next run is declined', async () => {
  const h = boot([card('one')]);
  vm.runInContext(fn('updateWatchLaterButtonLabel'), h.scope);
  await h.scope.onWatchLaterClick();
  assert.match(h.scope.watchLaterBtn.textContent, /完了/);
  h.scope.confirm = () => false;
  await h.scope.onWatchLaterClick();
  assert.equal(h.scope.watchLaterBtn.textContent, '後で見る 1');
});
test('only the whole name Watch Later counts as its toast', () => {
  const scope = vm.createContext({});
  vm.runInContext(fn('isWatchLaterToast'), scope);
  // The first two are YouTube's own words, read on 2026-12-30.
  for (const text of ['[後で見る] に保存しました', 'Saved to Watch later', '「後で見る」に保存しました', '[後で見る]に追加しました', '後で見るに保存しました', '後で見る に追加しました',
    'Saved to "Watch later"', 'Added to Watch Later.', 'Saved to Watch laterChange'])
    assert(scope.isWatchLaterToast(text), text);
  for (const text of ['後で見る から削除しました', '「後で見る候補」に保存しました', '「音楽 後で見る」に保存しました', '「音楽・後で見る」に保存しました', '「映画を後で見る」に保存しました',
    'Saved to Music Watch Later', 'Saved to Kyoto Watch Later', 'Saved to Watch Later!', 'Saved to Watch Later Music'])
    assert(!scope.isWatchLaterToast(text), text);
});
test('watchLater can be stopped while buttons pressed one by one are still waiting', async () => {
  const h = boot([card('one')]);
  h.scope.searchWatchLaterSingleInProgress = 1;
  h.scope.sleep = async () => { h.scope.watchLaterAbort = true; };
  await h.scope.onWatchLaterClick();
  assert.deepEqual(h.actions, []);
  assert.equal(h.scope.watchLaterInProgress, false);
  assert.doesNotMatch(h.scope.watchLaterBtn.textContent, /失敗/);
});
test('watchLater labels the button YouTube redrew during the run', async () => {
  const h = boot([card('one'), card('two')]);
  let labelled = null;
  h.scope.updateWatchLaterButtonLabel = () => { labelled = h.scope.watchLaterBtn; };
  h.scope.watchLaterOneCard = async () => { h.scope.watchLaterBtn = button(); return { ok: true }; };
  await h.scope.onWatchLaterClick();
  assert.equal(labelled, h.scope.watchLaterBtn);
});
for (const name of ['queueOneCard', 'watchLaterOneCard', 'seedQueueWithCurrentVideo']) {
  for (const change of ['navigation', 'card-reuse', 'cancel']) {
    if (name === 'seedQueueWithCurrentVideo' && change === 'card-reuse') continue;
    test(`${name} rechecks identity before clicking a delayed menu item (${change})`, async () => {
      const c = card('one'), h = boot([c]);
      let clicks = 0, allowed = true, waits = 0;
      const item = { textContent: name === 'watchLaterOneCard' ? 'Save to Watch later' : 'Add to queue',
        getClientRects: () => [{}], querySelector: () => null, click() { clicks++; } };
      h.scope.document.querySelectorAll = () => [item];
      h.scope.document.querySelector = () => ({ click() {} });
      h.scope.sleep = async () => {
        if (++waits !== 1) return;
        if (change === 'navigation') h.scope.navigate();
        if (change === 'card-reuse') c.id = 'replacement';
        if (change === 'cancel') allowed = false;
      };
      h.scope.watchLaterSaves = Promise.resolve();
      vm.runInContext(fn('isShownMenuItem') + fn(name) + fn('saveToWatchLater'), h.scope);
      const result = name === 'seedQueueWithCurrentVideo'
        ? await h.scope[name]('current', undefined, () => allowed)
        : await h.scope[name](c, 'one', undefined, () => allowed);
      assert.equal(clicks, 0); assert.equal(result.ok, false);
    });
  }
}
