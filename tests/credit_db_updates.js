// Run: node tests/credit_db_updates.js
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const CT = require('../credit_target.js');
const fixture = fs.readFileSync(path.join(__dirname, 'verify_credit_repair.js'), 'utf8');
const makeFake = new Function(fixture.slice(fixture.indexOf('const clone ='), fixture.indexOf('function loadWatchedDb('))
  + '\nreturn makeFake;')();
const source = fs.readFileSync(path.join(__dirname, '..', 'db.js'), 'utf8');

function setup(records) {
  const { idb, stores } = makeFake(records);
  const db = new Function('indexedDB', 'globalThis', source + '\nreturn WatchedDB;')(idb, { CreditTarget: CT });
  return { db, get: id => stores.watchedVideos.get(id) };
}

async function repairedCreditMerge() {
  const before = { videoId: 'repair-fixture', composer: 'https://fixture.invalid/misread',
    creditRoleSources: { composer: 'topic' }, watchedAt: 1 };
  const { db, get } = setup([before]);
  const preview = await db.repairInvalidCredits({ dryRun: true });
  assert.equal(preview.values, 1);
  await db.repairInvalidCredits({ dryRun: false, expectedValues: 1, expectedFingerprint: preview.fingerprint });
  const saved = get(before.videoId);
  assert.equal(saved.composer, '');
  assert.equal(saved.creditsRepairLog[0].before, before.composer);
  await db.mergeImport([{ ...before, lyricist: 'LyricFixture', playCount: 5 }]);
  const merged = get(before.videoId);
  assert.equal(merged.composer, '');
  assert.equal(merged.creditRoleSources?.composer, undefined);
  assert.deepEqual(merged.creditsRepairLog, saved.creditsRepairLog);
  assert.equal(merged.lyricist, 'LyricFixture');
  assert.equal(merged.playCount, 5);
  await db.mergeImport([{ ...before, composer: 'ComposerFixture' }]);
  assert.equal(get(before.videoId).composer, 'ComposerFixture');
  assert.equal(get(before.videoId).creditRoleSources.composer, 'topic');
}

async function checkedEmptyParticipantsMerge() {
  const participants = [{ name: 'PlayerFixture', role: 'Drums arrange' }];
  const before = { videoId: 'checked-fixture', participants, participantsCheckedAt: Date.now() - 40 * 86400000 };
  const { db, get } = setup([before, { videoId: 'legacy-fixture' }]);
  await db.updateCredits(before.videoId, { participants: [] });
  const checked = get(before.videoId).participantsCheckedAt;
  assert.ok(checked > before.participantsCheckedAt);
  for (const stamp of [before.participantsCheckedAt, checked, undefined]) {
    await db.mergeImport([{ ...before, participantsCheckedAt: stamp }]);
    const merged = get(before.videoId);
    assert.deepEqual(merged.participants, []);
    assert.equal(merged.participantsCheckedAt, checked);
    assert.equal(CT.isParticipantCreditsTarget(merged, { skipChecked: true }), false);
  }
  await db.mergeImport([{ ...before, participantsCheckedAt: checked + 1 },
    { videoId: 'legacy-fixture', participants }]);
  assert.deepEqual(get(before.videoId).participants, participants);
  assert.equal(get(before.videoId).participantsCheckedAt, checked + 1);
  assert.deepEqual(get('legacy-fixture').participants, participants);
}

(async () => {
  for (const test of [repairedCreditMerge, checkedEmptyParticipantsMerge]) {
    try {
      await test();
      console.log('PASS', test.name);
    } catch (error) {
      console.error('FAIL', test.name, error);
      process.exitCode = 1;
    }
  }
})();
