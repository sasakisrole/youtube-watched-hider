// Run: node tests/official_profile_updates.js
'use strict';

const assert = require('node:assert/strict');
const store = require('../official_profile_store.js');
const analyze = require('../analyze_official_profiles.js');

const name = 'F572 Fiction';
const topic = name + ' - Topic';
function registration(sourceChannelName, path) {
  return {
    confirmed: true, profileName: name, query: name, bindQuery: true,
    channel: { sourceChannelName, displayName: name, canonicalPath: path },
  };
}

function fakeStorage() {
  let data = {};
  return {
    async get() { return structuredClone(data); },
    async set(update) {
      await Promise.resolve();
      data = structuredClone(update);
    },
  };
}

async function concurrentProfileEdits() {
  for (const registerFirst of [true, false]) {
    const area = fakeStorage();
    const register = () => store.registerConfirmed(registration(topic, '/@testtopic'), area);
    const exclude = () => store.updateCandidateExclusion('F572 Other', true, area);
    const [saved, excluded] = registerFirst
      ? await Promise.all([register(), exclude()])
      : (await Promise.all([exclude(), register()])).reverse();
    assert.ok(saved.saved && excluded.saved);
    const settings = await store.loadSettings(area);
    assert.ok(settings.profiles[saved.profileId], 'registration lost');
    assert.equal(settings.queryBindings[name.toLowerCase()], saved.profileId);
    assert.deepEqual(settings.candidateExclusions, ['F572 Other']);
    assert.equal((await exclude()).reason, 'unchanged');
    assert.equal((await register()).reason, 'already-registered');
    assert.ok((await store.updateCandidateExclusion('F572 Other', false, area)).saved);
    assert.deepEqual((await store.loadSettings(area)).candidateExclusions, []);
  }
  const area = fakeStorage();
  const set = area.set;
  area.set = async data => {
    area.set = set;
    throw new Error('simulated failure');
  };
  const failed = store.registerConfirmed(registration(topic, '/@testtopic'), area);
  const next = store.updateCandidateExclusion('F572 Other', true, area);
  await assert.rejects(failed, /simulated failure/);
  assert.ok((await next).saved);
  assert.deepEqual((await store.loadSettings(area)).profiles, {});
}

async function concurrentProfileTabs() {
  const area = fakeStorage();
  const savedNavigator = Object.getOwnPropertyDescriptor(globalThis, 'navigator');
  let pending = Promise.resolve();
  const locks = {
    request(key, operation) {
      assert.equal(key, store.STORAGE_KEY);
      pending = pending.then(operation);
      return pending;
    },
  };
  Object.defineProperty(globalThis, 'navigator', { configurable: true, value: { locks } });
  try {
    delete require.cache[require.resolve('../official_profile_store.js')];
    const secondTab = require('../official_profile_store.js');
    const [saved, excluded] = await Promise.all([
      store.registerConfirmed(registration(topic, '/@testtopic'), area),
      secondTab.updateCandidateExclusion('F572 Other', true, area),
    ]);
    assert.ok(saved.saved && excluded.saved);
    const settings = await secondTab.loadSettings(area);
    assert.ok(settings.profiles[saved.profileId]);
    assert.equal(settings.queryBindings[name.toLowerCase()], saved.profileId);
    assert.deepEqual(settings.candidateExclusions, ['F572 Other']);
  } finally {
    if (savedNavigator) Object.defineProperty(globalThis, 'navigator', savedNavigator);
    else delete globalThis.navigator;
  }
}

function distinctChannelCandidates() {
  const candidates = analyze.buildCandidates([
    { channel: topic },
    ...Array.from({ length: 5 }, () => ({ channel: name, composer: 'F572 Test' })),
  ]);
  for (const [first, second] of [[topic, name], [name, topic]]) {
    const initial = store.mutateConfirmedRegistration(
      store.createDefaultSettings(), registration(first, '/@testone'));
    const parts = analyze.partitionCandidates(candidates, initial.settings, store);
    assert.deepEqual(parts.visible.map(c => c.channelName), [second]);
    assert.deepEqual(parts.registered.map(c => c.channelName), [first]);
    const duplicate = store.mutateConfirmedRegistration(
      initial.settings, registration(second, '/@testone'));
    assert.equal(duplicate.reason, 'already-registered');
    const added = store.mutateConfirmedRegistration(
      initial.settings, registration(second, '/@testtwo'));
    assert.ok(added.createdProfile);
    assert.equal(analyze.partitionCandidates(candidates, added.settings, store).registered.length, 2);
    const legacy = initial.settings.profiles[initial.profileId].channels[0];
    delete legacy.sourceChannelName;
    legacy.displayName = 'F572 Renamed';
    assert.equal(store.findRegisteredProfileId(initial.settings, {
      channelName: first, profileName: name,
    }), initial.profileId);
  }
}

(async () => {
  for (const test of [concurrentProfileEdits, concurrentProfileTabs, distinctChannelCandidates]) {
    try {
      await test();
      console.log('PASS', test.name);
    } catch (error) {
      console.error('FAIL', test.name, error);
      process.exitCode = 1;
    }
  }
})();
