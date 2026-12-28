#!/usr/bin/env node
'use strict';
// Every Japanese string in background.js must be a backgroundMessage() fallback that
// equals the ja locale text, or be one of the patterns used to read YouTube data.
const assert = require('assert');
const fs = require('fs');
const path = require('path');
const read = file => fs.readFileSync(path.join(__dirname, '..', file), 'utf8');
const ja = JSON.parse(read('_locales/ja/messages.json'));
const en = JSON.parse(read('_locales/en/messages.json'));
const japanese = /[\u3040-\u30fa\u30fc-\u30ff\u3400-\u9fff]/; // excludes the "・" separator
let source = read('background.js');
let sites = 0;

// Substitution expressions differ between code and locale; compare the fixed text only.
const codeShape = text => text.replace(/\$\{(?:[^{}]|\{[^{}]*\})*\}/g, '#');
const localeShape = entry => entry.message
  .replace(/\$(\w+)\$/g, (all, name) => (entry.placeholders?.[name.toLowerCase()] ? '#' : all))
  .replace(/\$\d/g, '#');
const call = /backgroundMessage\((progress\.done === 1 \? '(\w+)' : )?'(\w+)', (?:'([^']*)'( \+ e\.message)?|`([^`]*)`)/g;
source = source.replace(call, (all, _plural, one, key, plain, appended, template) => {
  const fallback = plain === undefined ? codeShape(template) : plain + (appended ? '#' : '');
  for (const name of [one, key].filter(Boolean)) {
    assert(ja[name] && en[name], `missing locale key: ${name}`);
    assert(!japanese.test(en[name].message), `Japanese in English message: ${name}`);
    // The first progress message passes literal zeros.
    assert.strictEqual(fallback.replace(/0/g, '#'), localeShape(ja[name]), `fallback differs: ${name}`);
  }
  sites++;
  return '';
});
assert(sites >= 40, `too few localized sites: ${sites}`);

// Exact allowances: text matched against YouTube or MusicBrainz data, and console diagnostics.
const data = [
  /\.replace\(\//, /^\s*\/.*\/[a-z]*,$/, /pattern: \//, /const pairs = /, /console\.warn\(/,
  /(?:作曲|作詞|編曲)(?:家|者)/, /作詞\|作詩/, /ストリングス/, /arrange\|編曲/, /channel\|公式\|チャンネル/, /作編曲\|作曲/, /歌\|絵/,
];
const leaks = source.split('\n').map((line, i) => [i + 1, line.replace(/(^|\s)\/\/.*$/, '')])
  .filter(([, line]) => japanese.test(line) && !data.some(rule => rule.test(line)));
assert.deepStrictEqual(leaks, [], 'Japanese text bypasses backgroundMessage()');

// The history page must pick the sentence, not a diagnostic code, in both languages.
const pattern = /res\.errors\.find\(e => (\/.*?\/)\.test\(e\)\)/.exec(read('history.js'));
const sentence = new Function(`return ${pattern[1]}`)();
const errorKeys = Object.keys(ja).filter(name => name.startsWith('bg_err_'));
assert(errorKeys.length >= 8);
for (const key of errorKeys) {
  assert(sentence.test(ja[key].message) && sentence.test(en[key].message), key);
}
for (const code of ['html: no-ytInitialData', 'init-browse: unknown', 'page-3: empty-page']) {
  assert(!sentence.test(code), code);
}
console.log(`PASS background i18n: ${sites} localized sites`);
