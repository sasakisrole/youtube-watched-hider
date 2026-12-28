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
const REVISION = Number(/const CREDITS_PARSER_REVISION = (\d+);/.exec(bg)[1]);
const parse = new Function('self', between(bg, 'function cleanCreditLine', '// Bump manually whenever') + '\nreturn parseCreditsFromDescription;')(
  { CreditTarget: CT, CreditMaintenance: require('../credit_corrections') });
const describe = line => `Provided to YouTube by Label\n\n${line}\n\nAlbum`;
const analyzer = read('analyzer.js');
const api = new Function('window', 'addDurationStat', 'document', 'scriptMessage', 'runFixCredits', 'sortByCountThenName',
  between(analyzer, '  function buildChannelCount(', '  const NATIVE_NAMES_KEY')
  + between(analyzer, '  // Songs whose performer', '  let artistView')
  + '\nfunction splitCreditField(s) { return window.CreditTarget.splitCreditField(s); }'
  + '\nreturn { buildArtistCount, buildMusicCount, renderReleaseSplit, sortArtists };');
const run = (document, runFixCredits) => api({ CreditTarget: CT }, () => {}, document, (_key, fallback) => fallback, runFixCredits, (a, b) => b[1].count - a[1].count);
const release = (videoId, creditsRaw, extra) => ({ videoId, channel: 'Release - Topic', creditsRaw, ...extra });

check('a lone performer is saved for Release songs only', () => {
  assert.equal(parse(describe('Song · Alice'), 'Song', 'Release - Topic').creditsRaw, 'Alice');
  assert.equal(parse(describe('Song · Alice'), 'Song', 'Alice - Topic').creditsRaw, '');
  assert.equal(parse(describe('Song · Alice · Bob'), 'Song', 'Release - Topic').creditsRaw, 'Alice · Bob');
  assert.equal(parse('no such line', 'Song', 'Release - Topic').creditsRaw, '');
});
check('a song that has since moved to its own channel still gets its performer', async () => {
  const html = videoId => 'ytInitialPlayerResponse "videoDetails":' + JSON.stringify({ videoId, title: 'Song', shortDescription: describe('Song · Alice'), author: 'Alice - Topic' });
  const load = between(bg, 'function cleanCreditLine', '// One-time pass to clean URL/Twitter pollution') + between(bg, 'async function fixCreditsBatch', 'function registerJobPort').replace(/\/\/[^\n]*$/u, '');
  const saved = [];
  const batch = new Function('self', 'fetchWatchHtmlQueued', 'decodeJsonStringLiteral', 'sendToOffscreenDb', 'runCreditsCleanupOnce', 'WATCH_HTML_CONCURRENCY',
    load.slice(0, load.indexOf('\n}\n', load.indexOf('async function fixCreditsBatch')) + 3) + '\nreturn fixCreditsBatch;')(
    { CreditTarget: CT, CreditMaintenance: require('../credit_corrections') }, async videoId => ({ ok: true, html: html(videoId) }), text => JSON.parse('"' + text + '"'),
    async (op, message) => { saved.push([op, message.videoId, message.credits?.creditsRaw, message.creditsParserRevision]); return true; }, async () => {}, 1);
  await batch(['moved', 'own'], {}, false, null, null, false, ['moved']);
  assert.deepEqual(saved, [['UPDATE_CREDITS', 'moved', 'Alice', REVISION], ['MARK_CREDITS_CHECKED', 'own', undefined, REVISION]]);
});
check('songs count under the performer, join an existing channel and fold spacing', () => {
  const count = run().buildArtistCount([
    { channel: 'MAYA AKAI - Topic' }, release('a', 'Maya Akai'), release('b', '中河 健 · Label'), release('c', '中河健'),
    release('d', ''), { channel: 'Release Party - Topic' }, { channel: 'Some Vlog' }, { title: 'no channel' },
  ]);
  assert.deepEqual([...count].map(([name, stat]) => [name, stat.count]), [
    ['MAYA AKAI - Topic', 2], ['中河 健 - Topic', 2], ['Release - Topic', 1], ['Release Party - Topic', 1], ['Some Vlog', 1]]);
});
check('the music view adds credited channels and merges them with Topic', () => {
  const many = (n, row) => Array.from({ length: n }, () => row);
  const count = run().buildMusicCount([
    { channel: 'Toby Fox - Topic' }, ...many(5, { channel: 'Toby Fox', composer: 'Toby Fox' }),
    ...many(6, { channel: 'Camellia Official', composer: 'Camellia' }), { channel: 'かめりあ - Topic' },
    ...many(3, { channel: 'Trio', composer: 'A' }), ...many(2, { channel: 'Trio', arranger: 'B' }), ...many(10, { channel: 'Trio' }),
    ...many(5, { channel: 'Talk', composer: 'A' }), ...many(12, { channel: 'Talk' }),
    ...many(4, { channel: 'Few', composer: 'A' }),
    release('a', 'Alice'), release('b', ''),
    { channel: 'OpenTracks (formerly DOVA-SYNDROME)', composer: 'Alice' }, { channel: 'DOVA-SYNDROME YouTube Official', composer: '風可＆葉羽' },
    { channel: 'OpenTracks (formerly DOVA-SYNDROME)' }, { channel: 'OpenTracksuit', composer: 'A' }, { title: 'no channel' },
  ]);
  assert.deepEqual(Object.fromEntries([...count].map(([name, stat]) => [name, stat.count])), {
    'Toby Fox': 6, 'Camellia': 6, 'かめりあ': 1, 'Trio': 15, 'Alice': 2, 'Release - Topic': 1,
    '風可': 1, '葉羽': 1, 'OpenTracks (formerly DOVA-SYNDROME)': 1 });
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
check('an all-caps name ending in .JP is saved while addresses are not', () => {
  assert.equal(parse('フリーBGM「Song」／作（編）曲 ： SAKURA BEATZ.JP', 'Song', 'OpenTracks').composer, 'SAKURA BEATZ.JP');
  for (const value of ['EXAMPLE.JP', 'example.jp', 'Alice example.jp', 'ALICE EXAMPLE.COM', 'ALICE WWW.EXAMPLE.JP']) assert.equal(CT.isValidCreditValue(value, ''), false, value);
});
check('a collaboration banner above the credit is not another song', () => {
  const credit = 'フリーBGM「Song」／作（編）曲 ： Alice';
  assert.equal(parse('**** Maker × OpenTracks Collaboration ****\n' + credit, 'Song｜OpenTracks', 'OpenTracks').composer, 'Alice');
  assert.equal(parse('**** Another Song ****\n' + credit, 'Song｜OpenTracks', 'OpenTracks').composer, '');
});
check('only uncredited songs of music channels not read by this parser are read again', () => {
  const credited = Array.from({ length: 5 }, (_, i) => ({ videoId: 'c' + i, channel: 'Band', composer: 'A' }));
  const targets = CT.creditRereadTargets([...credited, { videoId: 'old', channel: 'Band', creditsParserRevision: 1 }, { videoId: 'never', channel: 'Band' },
    { videoId: 'read', channel: 'Band', creditsParserRevision: 4 }, { videoId: 'gone', channel: 'Band', creditsFetchFailReason: 'no-videoDetails' },
    { videoId: 'lyric', channel: 'Band', lyricist: 'A' }, { videoId: 'library', channel: 'OpenTracks (formerly DOVA-SYNDROME)' },
    { videoId: 'talk', channel: 'Talk' }, { videoId: 'topic', channel: 'Band - Topic' }, { videoId: 'none' }], 4);
  assert.deepEqual(targets.map(v => v.videoId), ['old', 'never', 'library']);
});
check('the reread button shows its count, starts the job and hides at zero', async () => {
  const source = read('history.js').replace(/\r\n/g, '\n');
  const button = { on: {}, addEventListener(type, fn) { this.on[type] = fn; } }, toggle = { on: {}, addEventListener(type, fn) { this.on[type] = fn; } };
  const panel = { hidden: true }, jobs = [], listeners = {};
  const allData = [{ videoId: 'x', channel: 'OpenTracks' }];
  new Function('document', 'window', 'chrome', 'allData', 'repairPanel', 'repairToggle', 'runFixCredits', 'historyMessage',
    between(source, 'function requestCreditsParserRevision', '// Refetch one channel') + between(source, '// Songs on music channels that', 'function sendHistoryDbRpc'))(
    { getElementById: () => button }, { CreditTarget: CT, addEventListener: (type, fn) => { listeners[type] = fn; } },
    { runtime: { sendMessage: (_message, reply) => reply({ success: true, revision: 4 }) } }, allData, panel, toggle, (...args) => jobs.push(args), (_key, fallback) => fallback);
  await listeners['history-data-loaded']();
  assert.equal(button.textContent, undefined);
  panel.hidden = false;
  await toggle.on.click();
  assert.equal(button.hidden, false);
  assert.match(button.textContent, /1本/);
  button.on.click();
  assert.deepEqual(jobs[0].slice(0, 2), [['x'], { x: 'general' }]);
  allData[0].creditsParserRevision = 4;
  await listeners['history-data-loaded']();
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
