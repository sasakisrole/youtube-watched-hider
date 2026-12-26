// "Release - Topic" is YouTube's shared shelf for artists without a Topic channel:
// the performer is read from the description and ranked as an artist of its own.
// Run: node tests/verify_release_artists.js
const assert = require('assert/strict');
const fs = require('fs');
const path = require('path');
const CT = require('../credit_target.js');
const read = name => fs.readFileSync(path.join(__dirname, '..', name), 'utf8');
const between = (source, from, to) => source.slice(source.indexOf(from), source.indexOf(to));

let passed = 0, failed = 0;
const checks = [];
function check(name, fn) { checks.push([name, fn]); }
async function runCheck(name, fn) {
  try { await fn(); passed++; console.log('PASS ' + name); } catch (error) { failed++; console.error('FAIL ' + name + '\n' + error.stack); }
}

const bg = read('background.js');
const parse = new Function('self', between(bg, 'function cleanCreditLine', '// Bump manually whenever') + '\nreturn parseCreditsFromDescription;')(
  { CreditTarget: CT, CreditMaintenance: require('../credit_corrections') });
const describe = line => `Provided to YouTube by Label\n\n${line}\n\nAlbum`;
const analyzer = read('analyzer.js');
const api = new Function('window', 'addDurationStat', 'document', 'scriptMessage', 'runFixCredits', 'sortByCountThenName',
  between(analyzer, '  function buildChannelCount(', '  const NATIVE_NAMES_KEY')
  + between(analyzer, '  // Songs whose performer', '  function listArtists(')
  + '\nreturn { buildArtistCount, renderReleaseSplit, sortArtists };');
const run = (document, runFixCredits) => api({ CreditTarget: CT }, () => {}, document, (_key, fallback) => fallback, runFixCredits, (a, b) => b[1].count - a[1].count);
const release = (videoId, creditsRaw, extra) => ({ videoId, channel: 'Release - Topic', creditsRaw, ...extra });

check('a lone performer is saved for Release songs only', () => {
  assert.equal(parse(describe('Song · Alice'), 'Song', 'Release - Topic').creditsRaw, 'Alice');
  assert.equal(parse(describe('Song · Alice'), 'Song', 'Alice - Topic').creditsRaw, '');
  assert.equal(parse(describe('Song · Alice · Bob'), 'Song', 'Release - Topic').creditsRaw, 'Alice · Bob');
  assert.equal(parse('no such line', 'Song', 'Release - Topic').creditsRaw, '');
});
check('a song that has since moved to its own channel still gets its performer', async () => {
  const html = 'ytInitialPlayerResponse "videoDetails":' + JSON.stringify({ videoId: 'v', title: 'Song', shortDescription: describe('Song · Alice'), author: 'Alice - Topic' });
  const load = between(bg, 'function cleanCreditLine', '// One-time pass to clean URL/Twitter pollution') + between(bg, 'async function fixCreditsBatch', 'function registerJobPort').replace(/\/\/[^\n]*$/u, '');
  const saved = [];
  const batch = new Function('self', 'fetchWatchHtmlQueued', 'decodeJsonStringLiteral', 'sendToOffscreenDb', 'runCreditsCleanupOnce', 'WATCH_HTML_CONCURRENCY',
    load.slice(0, load.indexOf('\n}\n', load.indexOf('async function fixCreditsBatch')) + 3) + '\nreturn fixCreditsBatch;')(
    { CreditTarget: CT, CreditMaintenance: require('../credit_corrections') }, async () => ({ ok: true, html }), text => JSON.parse('"' + text + '"'),
    async (op, message) => { saved.push([op, message.videoId, message.credits?.creditsRaw, message.creditsParserRevision]); return true; }, async () => {}, 1);
  await batch(['moved', 'own'], {}, false, null, null, false, ['moved']);
  assert.deepEqual(saved, [['UPDATE_CREDITS', 'moved', 'Alice', 3], ['MARK_CREDITS_CHECKED', 'own', undefined, 3]]);
});
check('songs count under the performer, join an existing channel and fold spacing', () => {
  const count = run().buildArtistCount([
    { channel: 'MAYA AKAI - Topic' }, release('a', 'Maya Akai'), release('b', '中河 健 · Label'), release('c', '中河健'),
    release('d', ''), { channel: 'Release Party - Topic' }, { channel: 'Some Vlog' }, { title: 'no channel' },
  ]);
  assert.deepEqual([...count].map(([name, stat]) => [name, stat.count]), [
    ['MAYA AKAI - Topic', 2], ['中河 健 - Topic', 2], ['Release - Topic', 1], ['Release Party - Topic', 1], ['Some Vlog', 1]]);
});
check('songs without a known performer rank last', () => {
  const rows = [['Release - Topic', { count: 900 }], ['A - Topic', { count: 1 }], ['B - Topic', { count: 2 }]];
  assert.deepEqual(rows.sort(run().sortArtists).map(r => r[0]), ['B - Topic', 'A - Topic', 'Release - Topic']);
});
check('the button fetches only songs not read yet and hides when none remain', () => {
  const button = {}, calls = [];
  const view = run({ getElementById: () => button }, (...args) => calls.push(args));
  view.renderReleaseSplit([release('new', ''), release('credited', '', { composer: 'X', lyricist: 'X', arranger: 'X', creditsParserRevision: 1 }),
    release('known', 'Alice'), release('read', '', { creditsParserRevision: 3 }), release('gone', '', { creditsFetchFailReason: 'no-videoDetails' }),
    { videoId: 'other', channel: 'A - Topic' }]);
  assert.equal(button.hidden, false);
  assert.match(button.textContent, /2本/);
  button.onclick();
  assert.deepEqual(calls[0].slice(0, 2), [['new', 'credited'], { new: 'topic', credited: 'topic' }]);
  view.renderReleaseSplit([release('known', 'Alice')]);
  assert.equal(button.hidden, true);
});
check('a lone performer is not offered as an unknown role', () => {
  assert.equal(CT.rawCreditKind('Alice', release('a', 'Alice')), 'performer');
  assert.equal(CT.rawCreditKind('Alice', release('a', 'Alice · Bob')), 'unknown');
});
(async () => {
  for (const [name, fn] of checks) await runCheck(name, fn);
  console.log(`RESULT: ${passed} passed / ${failed} failed / 0 skipped`);
  process.exitCode = failed ? 1 : 0;
})();
