'use strict';

const assert = require('node:assert/strict');
const test = require('node:test');
const CreditTarget = require('../credit_target.js');
const win = { CreditTarget };
const doc = { getElementById: () => null, addEventListener() {}, querySelectorAll: () => [] };
const source = require('node:fs').readFileSync(require.resolve('../enrich_credits.js'), 'utf8');
new Function('window', 'document', 'chrome', source)(win, doc, {
  runtime: { sendMessage() { throw new Error('unexpected request'); } },
});
const hooks = win.EnrichCreditsTestHooks;

function compare(a, b, same, crossChannel = false) {
  test(a + ' / ' + b + (crossChannel ? ' (cross-channel)' : ''), () => {
    const target = { videoId: 'cloud-a', title: '雲粒譜 ' + a, channel: '架空雲粒室',
      durationSec: 200, creditsRaw: crossChannel ? '架空音符係' : '' };
    const donor = { videoId: 'cloud-b', title: '雲粒譜 ' + b, durationSec: 204,
      channel: crossChannel ? '架空雲粒分室' : target.channel, arranger: '架空音符係' };
    const index = hooks.createSameSongDonorIndex([target, donor]);
    const selected = hooks.collectSameSongDonorCandidates([target], index)
      .filter(entry => entry.candidate.selected).map(entry => entry.candidate.arranger);
    const expected = same ? [donor.arranger] : [];
    const review = CreditTarget.getCreditReviewStates(target, { donorIndex: index });
    assert.deepEqual({ selected, review: review.arranger.candidates.map(c => c.value) },
      { selected: expected, review: crossChannel ? [] : expected });
  });
}

compare('(Live [2025] Piano Arrangement)', '(Live [2025] Brass Arrangement)', false);
compare('【星 (甲 [春])】', '【星 (乙 [春])】', false);
compare('[A+B]', '[AB]', false, true);
compare('(第1稿)', '(第2稿)', false);
compare('(Live [2025] Piano Arrangement)', '（LIVE ［2025］ Piano Arrangement） [MV]', true);
compare('(Official [2025] Edition)', '[2024] (MV)', true);
compare('[Official Music Video]', '(2025)', true, true);
for (const label of ['(Official Video)', '(Official Lyric Video)', '(公式MV)', '【公式ミュージックビデオ】']) compare(label, '[MV]', true);
compare('(Official Video)', '(Piano Video)', false);
