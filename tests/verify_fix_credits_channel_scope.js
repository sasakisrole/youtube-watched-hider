// Run: node tests/verify_fix_credits_channel_scope.js
const assert = require('assert');
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const CreditTarget = require('../credit_target');
const read = name => fs.readFileSync(path.join(__dirname, '..', name), 'utf8');
const source = read('history.js');
const html = read('history.html');
const start = source.lastIndexOf("const fixCreditsBtn = document.getElementById('fixCredits');");
const handler = source.slice(start, source.indexOf('function sendHistoryDbRpc', start));
const now = Date.now();
const revision = 2;
const records = [
  { videoId: 'recent', channel: 'Artist', composer: 'Composer', creditsCheckedAt: now, creditsEmptyCount: 4 },
  { videoId: 'current', channel: 'Artist', creditsParserRevision: revision },
  { videoId: 'future', channel: 'Artist', creditsParserRevision: revision + 1 },
  { videoId: 'old', channel: 'Artist', creditsParserRevision: revision - 1 },
  { videoId: 'trimmed', channel: ' Artist ', lyricist: 'Lyricist', arranger: 'Arranger' },
  { videoId: 'partial', channel: 'Artist Live' },
  { videoId: 'case', channel: 'artist' },
  { videoId: 'full', channel: 'Artist', composer: 'Composer', lyricist: 'Lyricist', arranger: 'Arranger' },
  { videoId: 'topic', channel: 'Artist - Topic', creditsCheckedAt: now, creditsEmptyCount: 1 },
  { videoId: 'oldTopic', channel: 'Other - Topic' },
  { videoId: 'missingChannel' },
];

// Boot the shipped handlers once per call; `button` picks which click to fire.
async function run(button, { channel = '', skip = true, general = false, participants = false, busy = false, revisionResponse = { success: true, revision }, runtimeError = null, busyAfterRequest = false } = {}) {
  let result = null, message = null;
  const clicks = {};
  let requestedRevision = false;
  const element = id => ({ dataset: {}, addEventListener(type, callback) { if (type === 'click') clicks[id] = callback; } });
  const elements = {
    fixCredits: element('fixCredits'),
    fixCreditsChannelRun: element('fixCreditsChannelRun'),
    fixCreditsChannel: { value: channel },
    skipCreditsChecked: { checked: skip },
    includeGeneralCredits: { checked: general },
    participantsOnly: { checked: participants },
  };
  vm.runInNewContext(handler, {
    chrome: { runtime: { lastError: runtimeError, sendMessage(message, callback) { requestedRevision = true; assert.equal(message.type, 'getCreditsParserRevision'); callback(revisionResponse); } } },
    document: { getElementById: id => elements[id] }, allData: records,
    window: { CreditTarget }, Date: class extends Date { static now() { return now; } },
    hasRunningMaintenance: () => busy || (requestedRevision && busyAfterRequest),
    showJobMessage: (text, options) => { message = { text, options }; },
    historyMessage: (key, fallback) => fallback,
    runFixCredits: (ids, sources, label, held, participantsOnly) => {
      result = { ids: Array.from(ids), sources: { ...sources }, label, held, participantsOnly };
    },
  });
  await clicks[button]();
  return { result, message };
}

(async () => {
// REQ-1/2/3: exact channel, missing roles, no cooldown or general gate.
const scoped = (await run('fixCreditsChannelRun', { channel: '  Artist  ' })).result;
assert.deepStrictEqual(scoped.ids, ['recent', 'old', 'trimmed']);
assert.strictEqual(scoped.held, 0);
assert.strictEqual(scoped.participantsOnly, false);
assert.deepStrictEqual(scoped.sources, { recent: 'general', old: 'general', trimmed: 'general' });
assert.deepStrictEqual((await run('fixCreditsChannelRun', { channel: 'Artist - Topic' })).result.ids, ['topic']);
assert.deepStrictEqual((await run('fixCreditsChannelRun', { channel: 'Unknown' })).result.ids, [], 'unknown channel never falls back to all videos');
assert.deepStrictEqual((await run('fixCreditsChannelRun', { channel: 'Artist', skip: false, general: true, participants: true })).result.ids, scoped.ids,
  'the fill-row checkboxes do not change the channel refetch');

// REQ-5: a blank channel or a running task starts nothing.
for (const blank of ['', '   ', '\t\n']) {
  const blankRun = (await run('fixCreditsChannelRun', { channel: blank }));
  assert.strictEqual(blankRun.result, null);
  assert.strictEqual(blankRun.message.options.state, 'error');
}
assert.strictEqual((await run('fixCreditsChannelRun', { channel: 'Artist', busy: true })).result, null);

// Revision lookup errors must never fall back to refetching all missing roles.
for (const revisionResponse of [null, {}, { success: true, revision: 0 }, { success: true, revision: 1.5 }]) {
  const failed = await run('fixCreditsChannelRun', { channel: 'Artist', revisionResponse });
  assert.equal(failed.result, null);
  assert.equal(failed.message.options.state, 'error');
}
assert.equal((await run('fixCreditsChannelRun', { channel: 'Artist', runtimeError: { message: 'offline' } })).result, null);
assert.equal((await run('fixCreditsChannelRun', { channel: 'Artist', busyAfterRequest: true })).result, null);

// REQ-4: the fill-row button keeps its own selection even when a channel is typed.
for (const channel of ['', 'Artist']) {
  for (const skip of [false, true]) for (const general of [false, true]) for (const participants of [false, true]) {
    const isTarget = participants ? CreditTarget.isParticipantCreditsTarget : CreditTarget.isFixCreditsTarget;
    const inScope = records.filter(v => v.channel && (CreditTarget.isTopicChannelName(v.channel) || general));
    const expected = inScope.filter(v => isTarget(v, { skipChecked: skip, now })).map(v => v.videoId);
    const held = skip ? inScope.filter(v => (participants || CreditTarget.hasMissingCreditRole(v)) && !isTarget(v, { skipChecked: true, now })).length : 0;
    const actual = (await run('fixCredits', { channel, skip, general, participants })).result;
    assert.deepStrictEqual(actual.ids, expected, 'fill-row selection');
    assert.strictEqual(actual.held, held, 'fill-row held count');
  }
}

// REQ-6: the channel field lives in Data repair, not in the fill row.
const repair = html.slice(html.indexOf('id="repairPanel"'), html.indexOf('id="repairLastRun"'));
assert.ok(repair.includes('id="fixCreditsChannel"') && repair.includes('id="fixCreditsChannelRun"') && repair.includes('history_creditsChannelNote'));
assert.strictEqual(html.split('id="fixCreditsChannel"').length, 2);
console.log('PASS REQ-1..6: channel refetch in Data repair, fill-row selection unchanged');

})().catch(error => { console.error(error); process.exitCode = 1; });
