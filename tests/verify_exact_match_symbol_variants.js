'use strict';
// Exact channel-name match treats quote / middle-dot / dash variants as the same name.
const assert = require('node:assert/strict');
const path = require('node:path');
const fs = require('node:fs');
const vm = require('node:vm');

const source = fs.readFileSync(path.join(__dirname, '..', 'official_search_filter_core.js'), 'utf8');
const context = {};
context.globalThis = context;
vm.createContext(context);
vm.runInContext(source, context);
const core = context.YWHOfficialSearchFilterCore;
assert.ok(core && typeof core.matchesExactChannelName === 'function', 'core loaded');
const m = core.matchesExactChannelName;

const same = [
  ["Pe'z - Topic", 'PE’Z - Topic'],
  ['Pe‘z - Topic', "pe'z - topic"],
  ['A・B - Topic', 'A·B - Topic'],
  ['A･B - Topic', 'A•B - Topic'],
  ['DJ Noriken - Topic', 'DJ Noriken – Topic'],
  ['DJ Noriken - Topic', 'DJ Noriken — Topic'],
  ['“Q” - Topic', '"Q" - Topic'],
];
for (const [query, channel] of same) assert.equal(m(channel, query), true, `${channel} should match ${query}`);

const different = [
  ['DJ Noriken - Topic', 'DJ Noriken'],
  ['DJ Noriken - Topic', 'HARDCORE TANO*C、DJ Noriken'],
  ['ABC - Topic', 'ABCD - Topic'],
  ['ラーメン', 'ラ-メン'],
  ['', 'anything'],
];
for (const [query, channel] of different) assert.equal(m(channel, query), false, `${channel} should not match ${query}`);

console.log(`Result: ${same.length + different.length} passed, 0 failed`);
