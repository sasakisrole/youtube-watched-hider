'use strict';
// Run directly with node. YWH_TEST_ROOT selects the unchanged source for the red run.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const root = process.env.YWH_TEST_ROOT || path.join(__dirname, '..');
const source = fs.readFileSync(path.join(root, 'history.js'), 'utf8');
const sortSource = source.match(/function sortData\([^]*?\n}/)[0];

const kana = 'あいうえおかきくけこアイウエオカキクケコ漢字音楽作曲ｶﾞｷﾞ';
const pick = (i, len) => Array.from({ length: len }, (_, k) => kana[(i * 31 + k * 7) % kana.length]).join('');
const records = Array.from({ length: 3000 }, (_, i) => ({
  videoId: 'v' + i,
  channel: i % 7 === 0 ? '' : i % 3 ? 'Channel ' + (i % 97) : pick(i % 97, 5),
  title: i % 11 === 0 ? '' : i % 2 ? 'Song ' + ((i * 7919) % 3000) + ' feat. A' : pick(i, 9),
  watchedAt: 1700000000000 + (i % 500) * 60000,
  playCount: i % 5,
}));

const scope = vm.createContext({ Intl });
vm.runInContext(`${sortSource}
let localeCompareCalls = 0;
const originalLocaleCompare = String.prototype.localeCompare;
String.prototype.localeCompare = function (...args) { localeCompareCalls++; return originalLocaleCompare.apply(this, args); };
globalThis.sortData = sortData;
globalThis.localeCompareCalls = () => localeCompareCalls;`, scope);

const reference = {
  channel: (a, b) => (a.channel || '').localeCompare(b.channel || '') || b.watchedAt - a.watchedAt,
  title: (a, b) => (a.title || a.videoId).localeCompare(b.title || b.videoId),
};
let passed = 0, failed = 0;
function test(name, run) {
  try { run(); passed++; console.log('PASS', name); }
  catch (error) { failed++; console.error('FAIL', name, error.message); }
}
for (const mode of ['channel', 'title']) {
  test(`${mode} order is identical to localeCompare`, () => {
    const expected = [...records].sort(reference[mode]).map(r => r.videoId);
    // Array.from copies the VM-realm result into this realm so deepEqual compares values only.
    assert.deepEqual(Array.from(scope.sortData(records, mode), r => r.videoId), expected);
  });
}
test('channel and title sorts reuse one collator instead of calling localeCompare per comparison', () => {
  const before = scope.localeCompareCalls();
  scope.sortData(records, 'channel'); scope.sortData(records, 'title');
  assert.equal(scope.localeCompareCalls() - before, 0);
});
console.log(`${passed} passed, ${failed} failed`);
process.exitCode = failed ? 1 : 0;
