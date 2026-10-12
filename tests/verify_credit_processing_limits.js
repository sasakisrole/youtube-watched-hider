const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const CT = require('../credit_target');
const CM = require('../credit_corrections');
const read = name => fs.readFileSync(require.resolve('../' + name), 'utf8');
const bg = read('background.js');
const parser = new Function('self', bg.slice(bg.indexOf('function cleanCreditLine'), bg.indexOf('async function fetchCreditsFromWatch')) + '\nreturn {extractCreditSegments, cleanCreditLine};')({CreditTarget: CT, CreditMaintenance: CM});
let passed = 0, failed = 0;
function check(name, run) {
  try { run(); passed++; console.log('PASS ' + name); }
  catch (e) { failed++; console.error('FAIL ' + name + ': ' + e.message); }
}
check('repeated headings produce bounded report evidence', () => {
  const description = 'Song: ' + 'a'.repeat(4500) + '\n' + 'music\n'.repeat(1000);
  const result = CM.analyze(description, 'Alpha', parser.extractCreditSegments, parser.cleanCreditLine, CT);
  assert(result.candidateLines.composer.length <= 64);
  assert(result.candidateLines.composer.every(line => line.length <= 512));
  assert(result.candidateLines.composer.join('').length <= 4096);
  assert(JSON.stringify(result).length < 20000);
  const regular = CM.analyze('Song: Alpha\nComposer: Alice\nComposer: Bob', 'Alpha', parser.extractCreditSegments, parser.cleanCreditLine, CT);
  assert.equal(regular.credits.composer, 'Alice, Bob');
  assert.deepEqual(regular.candidateLines.composer, ['Song: Alpha', 'Composer: Alice', 'Composer: Bob']);
});
check('participant normalization bounds imported and legacy records', () => {
  let reads = 0;
  const people = Array.from({length: 4000}, (_, i) => ({get name() { reads++; return 'Person ' + i; }, role: 'Guitar'}));
  const normalized = CT.normalizeParticipants(people);
  assert.equal(normalized.length, 256);
  assert(reads < 2000, 'normalization must not visit the unbounded tail');
});
check('participant analysis indexes roles without rescanning names', () => {
  let keys = 0;
  const target = {...CT, creditNameKey(name) { keys++; return CT.creditNameKey(name); }};
  const az = read('analyzer.js');
  const analyze = new Function('window', 'addDurationStat', az.slice(az.indexOf('  function splitCreditField'), az.indexOf('  let currentCreditField')) + '\nreturn buildCreditCount;')({CreditTarget: target}, () => {});
  const participants = Array.from({length: 180}, (_, i) => ({name: 'Person ' + i, role: 'Guitar'}));
  participants.push({name: 'Person 0', role: 'Piano'});
  const result = analyze([{participants}], 'participants', 'all');
  assert.equal(result.size, 180);
  assert.deepEqual([...result.get('Person 0').roles], ['Guitar', 'Piano']);
  assert(keys < participants.length * 5, `name comparisons: ${keys}`);
});
check('unmatched raw-credit parentheses do not rescan suffixes', () => {
  vm.runInNewContext("assert.equal(CT.rawCreditKind('('.repeat(100000), {}), 'unknown')", {CT, assert}, {timeout: 1000});
  assert.equal(CT.rawCreditKind('Alice (Example Records)', {}), 'unknown');
  assert.equal(CT.rawCreditKind('Example Records', {}), 'label');
  assert.equal(CT.rawCreditKind('Alice (CV Bob)', {}), 'performer');
});
check('oversized contributor strings are not expanded into sorted name arrays', () => {
  const saved = 'A,'.repeat(50000) + 'B';
  const sort = Array.prototype.sort;
  let largest = 0;
  try {
    Array.prototype.sort = function (...args) { largest = Math.max(largest, this.length); return sort.apply(this, args); };
    assert.equal(CM.sameContributors(saved, 'Alice'), false);
    assert.equal(CM.sameContributors(saved, saved), true);
  } finally { Array.prototype.sort = sort; }
  assert(largest <= 4096, `expanded ${largest} names`);
  const candidates = CM.candidates({videoId: 'sampleVid01', composer: saved, creditsSource: 'general'},
    {ok: true, maintenance: {credits: {composer: 'Alice'}, evidence: {}, candidateLines: {composer: []}}}, CT);
  assert.deepEqual(candidates, []);
  assert.equal(CM.sameContributors('Alice, Bob', 'Bob, Alice'), true);
});
check('same-song normalization handles unmatched brackets in both callers', () => {
  const source = read('enrich_credits.js');
  const block = source.slice(source.indexOf('  const SAME_SONG_DECORATOR_RE'), source.indexOf('  function normalizeSameSongChannel'));
  const normalize = new Function('window', block + '\nreturn normalizeSameSongTitle;')({CreditTarget: CT});
  vm.runInNewContext("assert.equal(normalize('('.repeat(300000)), '')", {normalize, assert}, {timeout: 1000});
  assert.equal(normalize('Song (Live) [Official]'), 'song');
  const targetSource = read('credit_target.js');
  const reviewBlock = targetSource.slice(targetSource.indexOf('  var REVIEW_SAME_SONG_DECORATOR_RE'), targetSource.indexOf('  function reviewSameSongChannel'));
  const review = new Function('stripBracketedText', reviewBlock + '\nreturn reviewSameSongTitle;')(CT.stripBracketedText);
  vm.runInNewContext("assert.equal(review('['.repeat(300000)), '')", {review, assert}, {timeout: 1000});
  assert.equal(review('Song (Live) [Official]'), 'song');
});
console.log(`RESULT: ${passed} passed / ${failed} failed`);
process.exitCode = failed ? 1 : 0;
