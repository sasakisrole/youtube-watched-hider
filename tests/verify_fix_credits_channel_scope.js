// Run: node tests/verify_fix_credits_channel_scope.js
const assert = require('assert');
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const CreditTarget = require('../credit_target');
const read = name => fs.readFileSync(path.join(__dirname, '..', name), 'utf8');
const source = read('history.js');
const start = source.lastIndexOf("const fixCreditsBtn = document.getElementById('fixCredits');");
const handler = source.slice(start, source.indexOf('function sendHistoryDbRpc', start));
const now = Date.now();
const records = [
  { videoId: 'recent', channel: 'Artist', composer: 'Composer', creditsCheckedAt: now, creditsEmptyCount: 4 },
  { videoId: 'trimmed', channel: ' Artist ', lyricist: 'Lyricist', arranger: 'Arranger' },
  { videoId: 'partial', channel: 'Artist Live' },
  { videoId: 'case', channel: 'artist' },
  { videoId: 'full', channel: 'Artist', composer: 'Composer', lyricist: 'Lyricist', arranger: 'Arranger' },
  { videoId: 'topic', channel: 'Artist - Topic', creditsCheckedAt: now, creditsEmptyCount: 1 },
  { videoId: 'oldTopic', channel: 'Other - Topic' },
  { videoId: 'missingChannel' },
];
function select(channel, skip = true, general = false, participants = false) {
  let result, click;
  const elements = {
    fixCredits: { dataset: {}, addEventListener(type, callback) { click = callback; } },
    fixCreditsChannel: { value: channel },
    skipCreditsChecked: { checked: skip },
    includeGeneralCredits: { checked: general },
    participantsOnly: { checked: participants },
  };
  vm.runInNewContext(handler, {
    document: { getElementById: id => elements[id] }, allData: records,
    window: { CreditTarget }, Date: class extends Date { static now() { return now; } },
    hasRunningMaintenance: () => false,
    historyMessage: (key, fallback) => fallback,
    runFixCredits: (ids, sources, label, held, participantsOnly) => {
      result = { ids: Array.from(ids), sources: { ...sources }, label, held, participantsOnly };
    },
  });
  click();
  return result;
}
const scoped = select('  Artist  ');
assert.deepStrictEqual(scoped.ids, ['recent', 'trimmed'], 'REQ-1/2/3: exact channel, missing roles, no cooldown or general gate');
assert.strictEqual(scoped.held, 0);
assert.deepStrictEqual(scoped.sources, { recent: 'general', trimmed: 'general' });
assert.deepStrictEqual(select('Artist - Topic').ids, ['topic'], 'REQ-1: recent Topic video');
assert.deepStrictEqual(select('Unknown').ids, [], 'REQ-3: unknown channel never falls back to all videos');
assert.deepStrictEqual(select('Artist', false, true).ids, scoped.ids);
const participantScope = select('Artist', true, false, true);
assert.deepStrictEqual(participantScope.ids, scoped.ids);
assert.strictEqual(participantScope.participantsOnly, true, 'preserve fetch mode');
for (const blank of ['', '   ', '\t\n']) {
  for (const skip of [false, true]) for (const general of [false, true]) for (const participants of [false, true]) {
    const isTarget = participants ? CreditTarget.isParticipantCreditsTarget : CreditTarget.isFixCreditsTarget;
    const inScope = records.filter(v => v.channel && (CreditTarget.isTopicChannelName(v.channel) || general));
    const expected = inScope.filter(v => isTarget(v, { skipChecked: skip, now })).map(v => v.videoId);
    const held = skip ? inScope.filter(v => (participants || CreditTarget.hasMissingCreditRole(v)) && !isTarget(v, { skipChecked: true, now })).length : 0;
    const actual = select(blank, skip, general, participants);
    assert.deepStrictEqual(actual.ids, expected, 'REQ-4: legacy selection for blank scope');
    assert.strictEqual(actual.held, held, 'REQ-4: legacy held count');
  }
}
console.log('PASS REQ-1/2/3/4: shipping click handler channel scope and blank-scope parity');
