'use strict';
// Run directly with node. YWH_TEST_ROOT selects the unchanged source for the red run.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const root = process.env.YWH_TEST_ROOT || path.join(__dirname, '..');
const read = name => fs.readFileSync(path.join(root, name), 'utf8');
const fn = (source, name) => source.match(new RegExp(`  (?:async )?function ${name}\\([^]*?\\n  }`))?.[0] || '';

function load(file, names) {
  const counter = { urls: 0 };
  class CountingURL extends URL {
    constructor(...args) { super(...args); counter.urls++; }
  }
  const scope = vm.createContext({ URL: CountingURL, location: { origin: 'https://www.youtube.com' } });
  const source = read(file);
  vm.runInContext('var videoIdByHref = new Map();\n' + names.map(name => fn(source, name)).join('\n'), scope);
  return { scope, counter };
}
function card(hrefs) {
  return { querySelectorAll: () => hrefs.map(href => ({ getAttribute: () => href })) };
}

let passed = 0, failed = 0;
function test(name, run) {
  try { run(); passed++; console.log('PASS', name); }
  catch (error) { failed++; console.error('FAIL', name, error.message); }
}

test('content: video IDs are unchanged for normal, list, Shorts, missing and malformed links', () => {
  const { scope } = load('content.js', ['getVideoIdFromHref']);
  const cases = [['/watch?v=abc123', 'abc123'], ['https://www.youtube.com/watch?v=xyz&list=PL1', 'xyz'],
    ['/shorts/s1', null], ['/watch?list=PL1', null], ['http://[', null]];
  for (let round = 0; round < 2; round++) {
    for (const [href, expected] of cases) assert.equal(scope.getVideoIdFromHref(href), expected, href);
  }
});
test('content: repeated scans parse each href once', () => {
  const { scope, counter } = load('content.js', ['getVideoIdFromHref']);
  for (let i = 0; i < 100; i++) scope.getVideoIdFromHref(`/watch?v=v${i % 10}`);
  assert.equal(counter.urls, 10);
});
test('content: the cache stays bounded', () => {
  const { scope } = load('content.js', ['getVideoIdFromHref']);
  for (let i = 0; i < 2500; i++) scope.getVideoIdFromHref(`/watch?v=v${i}`);
  assert(vm.runInContext('videoIdByHref.size', scope) <= 2000);
});
test('search filter: first non-empty ID wins, malformed links are skipped', () => {
  const { scope } = load('official_search_filter.js', ['getVideoIdFromHref', 'getVideoIdFromCard']);
  for (let round = 0; round < 2; round++) {
    assert.equal(scope.getVideoIdFromCard(card(['/watch?v=&x=1', 'http://[', '/watch?v=good', '/watch?v=other'])), 'good');
    assert.equal(scope.getVideoIdFromCard(card(['/watch?v='])), '');
    assert.equal(scope.getVideoIdFromCard(card([])), '');
  }
});
test('search filter: repeated scans parse each href once and stay bounded', () => {
  const { scope, counter } = load('official_search_filter.js', ['getVideoIdFromHref', 'getVideoIdFromCard']);
  const cards = Array.from({ length: 20 }, (_, i) => card([`/watch?v=r${i}`]));
  for (let scan = 0; scan < 5; scan++) for (const c of cards) scope.getVideoIdFromCard(c);
  assert.equal(counter.urls, 20);
  for (let i = 0; i < 2500; i++) scope.getVideoIdFromCard(card([`/watch?v=b${i}`]));
  assert(vm.runInContext('videoIdByHref.size', scope) <= 2000);
});
console.log(`${passed} passed, ${failed} failed`);
process.exitCode = failed ? 1 : 0;
