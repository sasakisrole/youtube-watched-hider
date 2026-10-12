const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
if (!process.argv.includes('--child')) {
  const result = spawnSync(process.execPath, [__filename, '--child'], { encoding: 'utf8', timeout: 3000 });
  assert.ifError(result.error);
  assert.equal(result.status, 0, result.stderr || result.stdout);
  process.stdout.write(result.stdout);
} else {
  const source = fs.readFileSync(path.join(__dirname, '..', 'background.js'), 'utf8');
  const block = source.slice(source.indexOf('function cleanCreditLine'), source.indexOf('async function fetchCreditsFromWatch'));
  const api = new Function('self', block + '\nreturn { parse: parseCreditsFromDescription, token: CREDIT_LABEL_TOKEN_RE, known: CREDIT_KNOWN_LABEL_RE };')({ CreditTarget: require('../credit_target.js') });
  const input = 'composer,'.repeat(24) + 'X';
  for (const [name, run] of [['known', () => api.known.test(input)], ['token', () => { api.token.lastIndex = 0; return api.token.test(input); }], ['parser', () => api.parse(input)]]) {
    const start = performance.now();
    const result = run();
    const elapsed = performance.now() - start;
    assert.ok(elapsed < 50, `${name}: ${elapsed.toFixed(3)}ms >= 50ms`);
    if (name === 'parser') assert.equal(result.composer + result.lyricist + result.arranger, '');
    else assert.equal(result, false);
    console.log(`PASS ${name}: ${elapsed.toFixed(3)}ms`);
  }
  for (const label of ['composer,writer', 'composer,writer,arranger', 'composer, Vocal', 'composer,composer', 'Composer, Double Bass']) assert.equal(api.parse(label + ': Alice').composer, 'Alice', label);
}
