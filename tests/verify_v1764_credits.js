// Run with node tests/verify_v1764_credits.js. No browser, network or storage.
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const CreditTarget = require('../credit_target.js');
const read = file => fs.readFileSync(path.join(__dirname, '..', file), 'utf8');
const bg = read('background.js');
function section(source, from, to) {
  const start = source.indexOf(from);
  const end = source.indexOf(to, start);
  assert.ok(start >= 0 && end > start, from);
  return source.slice(start, end);
}

// Only advance the virtual clock after both workers have had a chance to
// enqueue more work, including any promise continuations after a response.
const flush = () => new Promise(resolve => setImmediate(resolve));
function watchQueue(send) {
  const timers = [];
  const load = new Function('sendToYouTubeTab', 'setTimeout', 'Math',
    section(bg, 'const WATCH_HTML_CONCURRENCY', '// --- Offscreen DB owner') +
    '\nreturn fetchWatchHtmlQueued;');
  const math = Object.create(Math);
  math.random = () => 0.999;
  const fetch = load(send, (resume, ms) => timers.push({ resume, ms }), math);
  return { fetch, timers };
}

test('batch_gap', async () => {
  const starts = [];
  const { fetch, timers } = watchQueue(async ({ videoId }) => {
    starts.push(videoId);
    return { success: true, html: 'ok' };
  });
  async function worker(prefix) {
    for (let i = 0; i < 3; i++) assert.ok((await fetch(prefix + i, 'fix-credits')).ok);
  }
  const done = Promise.all([worker('a'), worker('b')]);
  for (let round = 1; round <= 2; round++) {
    await flush();
    assert.equal(starts.length, round * 2);
    assert.deepEqual(timers.map(t => t.ms), [699, 699]);
    timers.shift().resume();
    await flush();
    assert.equal(starts.length, round * 2 + 1);
    timers.shift().resume();
  }
  await done;
  assert.equal(starts.length, 6);
});

test('batch_stop', async () => {
  const starts = [];
  const { fetch, timers } = watchQueue(async ({ videoId }) => {
    starts.push(videoId);
    return { success: false, reason: 'sorry-redirect' };
  });
  const results = await Promise.all(['a', 'b', 'c'].map(id => fetch(id, 'fix-credits')));
  assert.deepEqual(starts, ['a', 'b']);
  assert.ok(results.every(r => !r.ok && r.reason === 'sorry-redirect'));
  assert.equal(timers.length, 0);
  assert.equal((await fetch('d', 'fix-credits', { aborted: true })).aborted, true);
  assert.equal(starts.length, 2);
});

const win = { CreditTarget };
new Function('window', read('enrich_credits.js'))(win);
const hooks = win.EnrichCreditsTestHooks;
function releasePair(artist, otherArtist, extra = {}, donorChannel = 'Release - Topic') {
  const song = { title: 'Home', channel: 'Release - Topic', durationSec: 180 };
  const target = { ...song, videoId: 'target00001', creditsRaw: artist, ...extra };
  const donor = { ...song, channel: donorChannel, videoId: 'other000002', durationSec: 185, creditsRaw: otherArtist,
    composer: 'UnitB', lyricist: 'UnitL' };
  const index = hooks.createSameSongDonorIndex([target, donor]);
  const entries = hooks.collectSameSongDonorCandidates([target], index);
  const review = CreditTarget.getCreditReviewStates(target, { donorIndex: index });
  return { entries, review };
}

test('release_different', () => {
  for (const pair of [['Band-A', 'Band-B'], ['Band-A', 'BandA'], ['', 'Band-B'],
    ['Band-A', undefined], ['', ''], ['Band-A · UnitB', 'Band-B · UnitB']]) {
    const { entries, review } = releasePair(...pair);
    assert.deepEqual(entries, [], JSON.stringify(pair));
    assert.equal(review.composer.state, 'unresolved');
  }
});

test('release_cross', () => {
  // A shared contributor alone must not bypass the performer check via the title index.
  const raw = 'Band-A · UnitB';
  assert.deepEqual(releasePair(raw, 'Band-B', {}, 'Release - トピック').entries, []);
  assert.deepEqual(releasePair(raw, '', {}, 'Band-B - Topic').entries, []);
  const { entries } = releasePair(raw, '', {}, 'Band-A - Topic');
  assert.equal(entries.length, 1);
  assert.equal(entries[0].candidate.composer, 'UnitB');
  assert.equal(entries[0].candidate.lyricist, '');
});

test('release_same', () => {
  const { entries, review } = releasePair('Band-A · Guest', 'ＢＡＮＤ-A', {
    lyricist: 'UnitManual', creditRoleSources: { lyricist: 'manual' },
  });
  assert.equal(entries.length, 1);
  assert.equal(entries[0].candidate.composer, 'UnitB');
  assert.equal(entries[0].candidate.selected, true);
  assert.equal(entries[0].candidate.lyricist, '');
  assert.equal(review.composer.state, 'auto_candidate');
  assert.equal(review.lyricist.state, 'verified');
});

const parser = new Function('self',
  section(bg, 'function cleanCreditLine', 'async function fetchCreditsFromWatch') +
  '\nreturn {extractCreditSegments, cleanCreditLine, parseCreditsFromDescription};')({ CreditTarget });
test('jp_boundary', () => {
  for (const tail of [' ／ 歌：UnitB ／ 絵：UnitC', '/絵:UnitC', ' 歌: UnitB', '｜絵：UnitC']) {
    const line = '作曲：UnitA' + tail;
    const segments = parser.extractCreditSegments(line);
    assert.equal(segments.length, 1);
    assert.equal(parser.cleanCreditLine(segments[0].value), 'UnitA');
    assert.equal(parser.parseCreditsFromDescription(line, 'Home').composer, 'UnitA');
  }
});

test('jp_repair', () => {
  for (const composer of ['UnitA／歌：UnitB／絵：UnitC', 'UnitA/絵:UnitC']) {
    const row = { composer, lyricist: 'UnitL', arranger: 'UnitR' };
    assert.equal(CreditTarget.isValidCreditValue(composer), false);
    assert.deepEqual(CreditTarget.planCreditRepair(row), [{ role: 'composer', before: composer }]);
    assert.deepEqual(CreditTarget.planCreditRepair({ ...row, creditRoleSources: { composer: 'manual' } }), []);
    assert.deepEqual(CreditTarget.planCreditRepair({ ...row, creditsSource: 'manual' }), []);
  }
});

test('jp_names', () => {
  const line = '作曲：絵里／歌音 ／ Vocal: UnitB ／ 編曲：UnitR';
  const parsed = parser.parseCreditsFromDescription(line, 'Home');
  assert.equal(parsed.composer, '絵里／歌音');
  assert.equal(parsed.arranger, 'UnitR');
  assert.deepEqual(CreditTarget.planCreditRepair(parsed), []);
});

const analyzer = read('analyzer.js');
const count = new Function('window', 'addDurationStat',
  section(analyzer, '  function splitCreditField(', '  let currentCreditField') +
  '\nreturn buildCreditCount;')(win, () => {});
test('coauthor_self', () => {
  const people = count([{ composer: 'UnitA, UnitB', arranger: 'UnitA' }], 'composer', 'all');
  assert.equal(people.get('UnitA').self, 1);
  assert.equal(people.get('UnitB').self, 0);
});
test('solo_self', () => {
  const people = count([{ composer: 'UnitA', arranger: 'UnitA' }], 'composer', 'all');
  assert.equal(people.get('UnitA').self, 1);
});

function fetchDetails(videoId, maintenance = false, extra = {}, fields = {}, savedChannel = '') {
  const videoDetails = { videoId, title: 'Home', author: 'Band-A', shortDescription: 'Composer: UnitA', ...fields };
  const html = 'ytInitialPlayerResponse = ' + JSON.stringify({ videoDetails, ...extra });
  const fetch = new Function('self', 'fetchWatchHtmlQueued',
    section(bg, 'function decodeJsonStringLiteral', 'function parseDurationFromWatchHtml') +
    section(bg, 'function cleanCreditLine', '// One-time pass to clean URL') +
    '\nreturn fetchCreditsFromWatch;')({ CreditTarget }, async () => ({ ok: true, html }));
  return fetch('target00001', null, maintenance, undefined, savedChannel);
}
test('ordinary_id', async () => {
  for (const mode of [false, true]) {
    for (const id of ['other000002', undefined]) {
      const result = await fetchDetails(id, mode, { related: { videoId: 'target00001' } });
      assert.equal(result.ok, false);
      assert.equal(result.reason, 'video-identity-mismatch');
      assert.equal(result.credits, undefined);
    }
  }
});
test('ordinary_match', async () => {
  const result = await fetchDetails('target00001');
  assert.equal(result.ok, true);
  assert.equal(result.credits.composer, 'UnitA');
  const moved = await fetchDetails('target00001', false, {}, {
    shortDescription: 'Provided to YouTube by Example\n\nHome · Band-A',
  }, 'Release - Topic');
  assert.equal(moved.credits.creditsRaw, 'Band-A');
});
