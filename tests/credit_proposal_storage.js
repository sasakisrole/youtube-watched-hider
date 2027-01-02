'use strict';

(async function proposalTabs() {
  const assert = require('node:assert/strict');
  const {boot, row, success} = require('./verify_credit_recheck_copy');
  const key = 'creditRecheckProposalsV1';
  const settle = () => new Promise(resolve => setImmediate(resolve));
  const rows = [row('testcloud01'), row('testcloud02')];
  let queue = Promise.resolve(), requests = 0;
  const locks = {request(name, run) {
    assert.equal(name, key);
    requests++;
    const result = queue.then(run);
    queue = result.catch(() => {});
    return result;
  }};
  async function tab(storage) {
    const ui = boot('ja', 'success', 'success', 'ja', true, storage, locks);
    ui.setRecords(structuredClone(rows));
    ui.setSave(async () => ({updated: true}));
    await ui.review.restoreProposals();
    return ui;
  }
  function scan(ui, index) {
    const records = structuredClone(rows);
    const port = ui.start(records);
    ui.progress(port, records[index], success('Composer: Cloud Writer'));
    ui.done(port);
  }
  const ids = storage => storage[key].map(p => p.videoId).sort();
  const storage = {}, first = await tab(storage);
  scan(first, 0);
  await settle();
  const second = await tab(storage);
  scan(second, 1);
  await settle();
  assert.deepEqual(ids(storage), rows.map(r => r.videoId));
  await first.click('creditRecheckAdoptAll');
  await settle();
  assert.deepEqual(ids(storage), [rows[1].videoId], 'adopting video 1 must keep video 2');
  assert.equal((await tab(storage)).review.reviewList.totalCount, 1);
  await second.review.adopt(rows[1].videoId, 'composer');
  await settle();
  assert.deepEqual(ids(storage), [], 'a stale screen must not restore video 1');
  await first.click('creditRecheckUndoAll');
  await settle();
  assert.deepEqual(ids(storage), [rows[0].videoId], 'undo restores only the chosen proposal');
  assert.equal(first.elements.creditRecheckCopyStatus.textContent.includes('できません'), false);
  console.log('PASS adoption, reload, deletion and undo');

  const simultaneous = {}, left = await tab(simultaneous), right = await tab(simultaneous);
  scan(left, 0);
  scan(right, 1);
  await settle();
  assert.deepEqual(ids(simultaneous), rows.map(r => r.videoId));
  assert.ok(requests >= 2);
  console.log('PASS simultaneous proposal updates');

  const frozen = structuredClone(simultaneous[key]);
  const ignored = {get [key]() { return frozen; }, set [key](value) {}};
  const broken = await tab(ignored);
  await broken.click('creditRecheckAdoptAll');
  await settle();
  assert.match(broken.elements.creditRecheckCopyStatus.textContent, /保存.*できません/);
  assert.notEqual(broken.review.messages.get(rows[0].videoId + ':composer')?.tone, 'success');
  assert.equal(broken.review.feedback.hidden, true);
  console.log('PASS no success message after an unconfirmed write');
})().catch(error => { console.error(error); process.exitCode = 1; });

;(async function concurrentSearchProfiles() {
  const assert = require('node:assert/strict');
  const fs = require('node:fs');
  const path = require('node:path');
  const vm = require('node:vm');
  const source = fs.readFileSync(path.join(__dirname, 'verify_official_search_filter_settings.js'), 'utf8');
  const { createStorageStub, boundSettings, loadRuntime, panel, settle } = new Function(
    'require', '__dirname', source.slice(0, source.lastIndexOf('async function main() {')) +
    'return { createStorageStub, boundSettings, loadRuntime, panel, settle };'
  )(require, __dirname);
  const storage = createStorageStub(boundSettings());
  const local = storage.chrome.storage.local;
  let pending = Promise.resolve();
  const keys = [];
  const locks = { request(key, run) {
    keys.push(key);
    const result = pending.then(run);
    pending = result.catch(() => {});
    return result;
  } };
  function tab() {
    const runtime = loadRuntime();
    const context = runtime.context;
    context.navigator = { locks };
    vm.runInNewContext(fs.readFileSync(path.join(__dirname, '../official_profile_store.js'), 'utf8'), context);
    // Chrome gives each tab its own copies of the stored objects.
    const parse = vm.runInContext('JSON.parse', context);
    context.chrome = { ...storage.chrome, storage: { ...storage.chrome.storage, local: {
      get: (key, done) => local.get(key, data => done(parse(JSON.stringify(data)))),
      set: (values, done) => local.set(values, done),
    } } };
    runtime.run();
    return selector => panel(runtime).querySelector(selector);
  }
  function create(control, name) {
    control('[data-profile-create-input]').value = name;
    control('[data-profile-create]').click();
  }
  const status = tab => tab('#ywh-osf-management-status').dataset.status;
  const profiles = () => storage.store.officialSearchFilter.profiles;
  const a = tab(), b = tab();
  await settle();
  create(a, 'ArtistOne');
  create(b, 'ArtistTwo');
  await settle();
  assert.deepEqual(Object.keys(profiles()).sort(), ['artist', 'artistone', 'artisttwo']);
  assert.equal(status(a), 'success');
  assert.equal(status(b), 'success');
  assert.deepEqual(keys, ['officialSearchFilter', 'officialSearchFilter']);
  a('[data-profile-delete]').click();
  await settle();
  create(b, 'ArtistTwo');
  await settle();
  assert.deepEqual(Object.keys(profiles()).sort(), ['artist', 'artisttwo', 'artisttwo-2']);
  assert.equal(status(b), 'success');
  a('[data-mode="official"]').click();
  await settle();
  assert.equal(profiles().artist.mode, 'official');
  assert.ok(profiles()['artisttwo-2']);
  assert.equal(keys.at(-1), 'officialSearchFilter');
  local.set = (_, done) => done();
  create(a, 'NeverSaved');
  await settle();
  assert.equal(status(a), 'error');
  assert.equal(a('[data-profile-create-input]').value, 'NeverSaved');
  console.log('PASS concurrent search profiles, deletion, mode and readback');
})().catch(error => { console.error(error); process.exitCode = 1; });

;(function nestedRemixChecks() {
  const assert = require('node:assert/strict');
  const CT = require('../credit_target.js');
  const win = { CreditTarget: CT };
  const doc = { getElementById: () => null, addEventListener() {}, querySelectorAll: () => [] };
  const source = require('node:fs').readFileSync(require.resolve('../enrich_credits.js'), 'utf8');
  new Function('window', 'document', 'chrome', source)(win, doc, {
    runtime: { sendMessage() { throw new Error('unexpected request'); } },
  });
  const hooks = win.EnrichCreditsTestHooks;
  function compare(a, b, same) {
    const target = { videoId: 'fixture-a', title: '雲粒譜 ' + a, channel: '架空雲粒室', durationSec: 200 };
    const donor = { ...target, videoId: 'fixture-b', title: '雲粒譜 ' + b, durationSec: 204, arranger: '架空音符係' };
    const index = hooks.createSameSongDonorIndex([target, donor]);
    const selected = hooks.collectSameSongDonorCandidates([target], index)
      .filter(entry => entry.candidate.selected).map(entry => entry.candidate.arranger);
    const expected = same ? [donor.arranger] : [];
    assert.deepEqual(selected, expected, a + ' / ' + b);
    const review = CT.getCreditReviewStates(target, { donorIndex: index });
    assert.deepEqual(review.arranger.candidates.map(c => c.value), expected, a + ' / ' + b);
  }
  compare('(A Remix [2025])', '(B Remix [2025])', false);
  compare('【甲 (新 [春]) リミックス】', '【乙 (新 [春]) リミックス】', false);
  compare('(A Remix (冬))', '(B Remix (冬))', false);
  compare('(A Remix [2025])', '（Ａ REMIX ［2025］） [Official MV]', true);
  compare('【甲 (新 [春]) リミックス】', '【甲 (新 [春]) リミックス】', true);
  compare('(Official [2025] Edition)', '', true);
  assert.equal(CT.stripBracketedText('雲 (未完 [春]'), '雲 (未完 [春]');
  console.log('PASS nested remix candidates and review');
})();
