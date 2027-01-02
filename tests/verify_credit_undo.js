// Run with node tests/verify_credit_undo.js
// Add --profiles for the pending regression in official_profile_store.js.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const store = require('../official_profile_store.js');

async function concurrentProfiles() {
  const registration = {
    confirmed: true, profileName: 'Test Nebula',
    channel: { channelId: 'UC_Test', canonicalPath: '/channel/UC_Test', displayName: 'Test Nebula - Topic' },
  };
  for (const order of ['register', 'exclude', 'parallel']) {
    const state = {};
    const area = {
      async get() { return structuredClone(state); },
      async set(values) { Object.assign(state, structuredClone(values)); },
    };
    const register = () => store.registerConfirmed(registration, area);
    const exclude = () => store.updateCandidateExclusion('Test Orbit', true, area);
    const [profile, exclusion] = order === 'parallel' ? await Promise.all([register(), exclude()])
      : order === 'register' ? [await register(), await exclude()] : [await exclude(), await register()].reverse();
    assert.ok(profile.saved && exclusion.saved);
    const settings = state[store.STORAGE_KEY];
    assert.deepEqual(settings.candidateExclusions, ['Test Orbit']);
    assert.ok(settings.profiles[profile.profileId], order + ' lost profile');
  }
}

async function batchUndo() {
  const win = { CreditTarget: require('../credit_target.js') };
  const source = fs.readFileSync(path.join(__dirname, '../credit_review.js'), 'utf8');
  new Function('window', 'document', source)(win, { getElementById: () => null });
  const records = ['testa', 'testb', 'testc'].map(videoId => ({ videoId, composer: '' }));
  const candidates = records.map(({ videoId }) => ({
    videoId, composer: 'Test-' + videoId, source: 'rule', selected: true,
  }));
  const writes = [];
  const review = win.CreditReview.create({
    getRecords: () => records, getMaterials: () => ({ candidates }),
    async saveCreditRole(request) {
      writes.push(request.videoId);
      return {
        updated: true, previous: { value: request.expectedCurrent, source: request.expectedSource },
        post: { value: request.value, source: request.value ? 'manual' : '' },
      };
    },
  });
  assert.deepEqual(await review.adoptAll(), { targets: 3, adopted: 3, failed: 0 });
  assert.ok((await review.undo('testa', 'composer')).updated);
  assert.ok((await review.adopt('testa', 'composer')).updated);
  assert.ok((await review.undo('testc', 'composer')).updated);
  assert.equal(review.lastBatch.length, 1);
  writes.length = 0;
  const summary = await review.undoBatch();
  assert.deepEqual(records.map(record => record.composer), ['Test-testa', '', '']);
  assert.deepEqual(writes, ['testb']);
  assert.deepEqual(summary, { targets: 1, undone: 1, failed: 0 });
  assert.ok((await review.undo('testa', 'composer')).updated);
  assert.equal(records[0].composer, '');
}

async function remixChecks() {
  const CreditTarget = require('../credit_target.js');
  const win = { CreditTarget };
  const doc = { getElementById: () => null, addEventListener() {}, querySelectorAll: () => [] };
  const source = fs.readFileSync(require.resolve('../enrich_credits.js'), 'utf8');
  new Function('window', 'document', 'chrome', source)(win, doc, {
    runtime: { sendMessage() { throw new Error('unexpected request'); } },
  });
  const hooks = win.EnrichCreditsTestHooks;
  function checkVersion(a, b, expected, crossChannel = false) {
    const target = { videoId: 'fiction-target', title: '雲粒譜 ' + a, channel: '架空雲粒室',
      durationSec: 200, creditsRaw: crossChannel ? '架空音符係' : '' };
    const donor = { videoId: 'fiction-source', title: '雲粒譜 ' + b,
      channel: crossChannel ? '架空雲粒分室' : target.channel, durationSec: 204, arranger: '架空音符係' };
    const index = hooks.createSameSongDonorIndex([target, donor]);
    const selected = hooks.collectSameSongDonorCandidates([target], index)
      .map(entry => entry.candidate).filter(c => c.selected).map(c => c.arranger);
    assert.deepEqual(selected, expected ? [donor.arranger] : [], a + ' / ' + b);
    if (!crossChannel) {
      const review = CreditTarget.getCreditReviewStates(target, { donorIndex: index });
      assert.deepEqual(review.arranger.candidates.map(c => c.value), selected);
    }
  }
  checkVersion('(A Remix)', '(B Remix)', false);
  checkVersion('', '(A Remix)', false);
  checkVersion('【甲リミックス】', '[乙リミックス]', false, true);
  checkVersion('(A Remix)', '（Ａ REMIX） [Official MV]', true);
  checkVersion('【甲リミックス】', '[甲リミックス]', true, true);
  checkVersion('', '(Official MV)', true);
  console.log('PASS remix arranger');
}

async function rolesChecks() {
  const {boot, success} = require('./verify_credit_recheck_copy');
  const settle = () => new Promise(resolve => setImmediate(resolve));
  const key = 'creditRecheckProposalsV1';
  const row = () => ({videoId: 'testxyz0001', title: '雲星の仮曲573', channel: '架空の雲星室573',
    composer: 'Zumopi Fuwaxa', creditsSource: 'manual'});
  async function tab(storage, record) {
    const ui = boot('ja', 'success', 'success', 'ja', true, storage);
    ui.setRecords([record]);
    ui.setSave(async () => ({updated: true}));
    await ui.review.restoreProposals();
    return ui;
  }
  async function reading(composer, expected, visual, source = 'manual') {
    const storage = {}, record = {...row(), creditsSource: source};
    const ui = await tab(storage, record);
    ui.runtime.mbResponse = {success:true, candidate:{stage:'strict', composer, lyricist:'浮輪沙図模比',
      sortNames:{'浮輪沙図模比':'Fuwaxa, Zumopi', '浮輪沙図萌比':'Fuwaxa, Zumopi', '浮輪沙図藻比':'Fuwaxa, Zumopi'}}};
    ui.elements.creditRecheckMb.checked = true;
    const port = ui.start([record]);
    ui.progress(port, record, success('架空の説明573'));
    ui.done(port);
    await settle(); await settle();
    await ui.click('creditRecheckAdoptAll');
    await settle();
    assert.equal(record.composer, expected || row().composer);
    assert.equal(ui.saves, expected ? 1 : 0);
    assert.equal(ui.confirms.length, expected ? 1 : 0);
    assert.equal(ui.review.reviewList.counts.visual, visual);
    if (visual) {
      const other = await tab(storage, record);
      assert.equal(other.review.reviewList.counts.visual, 1);
      assert.equal(other.elements.creditRecheckAdoptAll.disabled, true);
    }
  }
  async function savedReading() {
    const record = row(), storage = {[key]: [{videoId:record.videoId, role:'composer', from:record.composer,
      to:'浮輪沙図模比', kind:'reading', value:'浮輪沙図模比', source:'musicbrainz-reading', savedValue:record.composer,
      savedSource:'manual', rev:require('../credit_corrections').PROPOSAL_REVISION}]};
    const ui = await tab(storage, record);
    await ui.click('creditRecheckAdoptAll');
    assert.equal(ui.saves, 0);
    assert.equal(ui.review.reviewList.counts.visual, 1);
  }
  async function scopeChange() {
    const storage = {}, a = {...row(), creditsSource:'general'}, b = {...a};
    const first = await tab(storage, a), second = await tab(storage, b);
    await settle();
    const port = first.start([a]);
    first.progress(port, a, success('Composer: Zomexa Fuwaxa'));
    first.done(port); await settle();
    assert.equal(storage[key].length, 1);
    for (const scope of ['remix', 'all']) {
      second.elements.creditRecheckScope.value = scope;
      await second.elements.creditRecheckScope.trigger('change');
      await settle();
      assert.equal(storage[key].length, 1);
      assert.equal(second.saves, 0);
    }
    second.review.open(); await settle();
    assert.equal(storage[key].length, 1);
    await first.click('creditRecheckAdoptAll'); await settle();
    assert.equal(storage[key].length, 0);
    await first.click('creditRecheckUndoAll'); await settle();
    assert.equal(storage[key].length, 1);
  }

  for (const [name, check] of [
    ['role-specific manual reading', () => reading('浮輪沙図萌比', '浮輪沙図萌比', 0)],
    ['unrelated role only', () => reading('', '', 0)],
    ['ambiguous composer', () => reading('浮輪沙図萌比・浮輪沙図藻比', '', 1)],
    ['automatic reading', () => reading('浮輪沙図萌比', '浮輪沙図萌比', 0, 'general')],
    ['saved reading without role check', savedReading],
    ['ambiguous automatic composer', () => reading('浮輪沙図萌比・浮輪沙図藻比', '', 1, 'general')],
    ['scope preserves proposals across tabs', scopeChange],
  ]) {
    try { await check(); console.log('PASS', name); }
    catch (e) { console.error('FAIL', name, e); process.exitCode = 1; }
  }
}

async function searchChecks() {
  const source = fs.readFileSync(path.join(__dirname, 'verify_official_search_filter_settings.js'), 'utf8');
  const { createStorageStub, boundSettings, validSettings, loadRuntime, createCard, panel, settle } =
    new Function('require', '__dirname', source.slice(0, source.lastIndexOf('\nasync function main() {')) +
      '\nreturn { createStorageStub, boundSettings, validSettings, loadRuntime, createCard, panel, settle };'
    )(require, __dirname);

  async function searchPage(storage, names) {
    const runtime = loadRuntime();
    runtime.context.chrome = storage.chrome;
    runtime.context.YWHOfficialProfileStore = store;
    const cards = names.map((name, i) => {
      const card = createCard(runtime.document, 'test-video' + i, '/@test-' + i, name);
      runtime.document.body.appendChild(card);
      return card;
    });
    runtime.run();
    await settle();
    return {
      visible: () => cards.map(card => !card.classList.contains('ywh-osf-hidden')),
      find: selector => panel(runtime).querySelector(selector),
      close: () => runtime.context._ywhOfficialSearchFilter.cleanup(),
    };
  }

  async function r67_1_settingsRecovery() {
    for (const [initialFailure, stillFailed] of [[true, false], [true, true], [false, false]]) {
      const behavior = { readLastError: initialFailure };
      const saved = { ...boundSettings(), candidateExclusions: ['Test-Nebel'] };
      const storage = createStorageStub(saved, behavior);
      const page = await searchPage(storage, ['Test-Fog']);
      behavior.readLastError = stillFailed;
      page.find('[data-global-hide]').click();
      await settle();
      const actual = storage.store.officialSearchFilter;
      assert.deepEqual(actual.profiles, saved.profiles);
      assert.deepEqual(actual.queryBindings, saved.queryBindings);
      assert.deepEqual(actual.candidateExclusions, saved.candidateExclusions);
      assert.equal(actual.hideOtherGlobal, !stillFailed);
      assert.equal(page.find('#ywh-osf-management-status').dataset.status, stillFailed ? 'error' : 'success');
      page.close();
    }
  }

  async function r67_7_previewFallback() {
    for (const fail of [true, false]) {
      const storage = createStorageStub(boundSettings('official'));
      let preview = false;
      let reads = 0;
      storage.chrome.runtime.sendMessage = (message, reply) => {
        if (message.type === 'DB_RPC') {
          reads++;
          return reply(preview && fail ? { success: false, error: 'offline' } : { success: true, result: {} });
        }
        assert.equal(message.type, 'PREVIEW_VIDEO_CREDITS');
        preview = true;
        reply({ ok: true, results: {
          'test-video0': { credits: { composer: 'Artist' } },
          'test-video1': { credits: { composer: 'Test-Fog' } },
          'test-video2': { status: 'error', credits: { composer: '', lyricist: '', arranger: '', creditsRaw: '' } },
        } });
      };
      const page = await searchPage(storage, ['Zoru', 'Dazu', 'Bofu'].map(n => n + ' - Topic'));
      assert.deepEqual(page.visible(), [false, false, false]);
      page.find('[data-preview-credits-start]').click();
      await settle();
      assert.deepEqual(page.visible(), [true, false, fail]);
      assert.equal(page.find('[data-count="credit-related"]').textContent, '1');
      assert.equal(page.find('#ywh-osf-management-status').dataset.status === 'error', fail);
      assert.equal(reads, 2);
      page.close();
    }
  }

  async function r67_8_topicSuffix() {
    const storage = createStorageStub({ ...validSettings(), hideOtherGlobal: true });
    const page = await searchPage(storage, ['Xyzu - Topic', 'Xyzu - トピック', 'Xyzu - トピック集', 'Xyzuトピック']);
    assert.deepEqual(page.visible(), [true, true, false, false]);
    page.close();
  }


  for (const test of [r67_1_settingsRecovery, r67_7_previewFallback, r67_8_topicSuffix]) {
    try {
      await test();
      console.log('PASS', test.name);
    } catch (error) {
      console.error('FAIL', test.name, error);
      process.exitCode = 1;
    }
  }
}

async function main() {
  if (process.argv.includes('--profiles')) return concurrentProfiles();
  await searchChecks();
  await rolesChecks();
  await remixChecks();
  await batchUndo();
  console.log('PASS batchUndo');
}
main().catch(error => { console.error(error); process.exitCode = 1; });
