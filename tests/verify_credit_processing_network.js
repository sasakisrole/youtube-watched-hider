const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const source = fs.readFileSync(require.resolve('../background.js'), 'utf8');
const CT = require('../credit_target');
const lookupBlock = source.slice(source.indexOf('function getEnrichMbUserAgent'), source.indexOf('// Generate backup filename'))
  .replace(/async function mbGet\(path, params\) \{[\s\S]*?\n\}(?=\n\nfunction collectMbRole)/,
    'async function mbGet(path, params) { return mock(path, params); }');
const recording = {id: 'recording-id', title: 'Morning', score: 100, 'artist-credit': [{name: 'Artist', artist: {name: 'Artist'}}]};
function lookup(mock, artist = 'Artist') {
  const run = new Function('self', 'chrome', 'mock', lookupBlock + '\nreturn enrichCreditsLookupMb;')(
    {CreditTarget: CT}, {runtime: {getManifest: () => ({version: 'test'})}}, mock);
  return run(artist, 'Morning');
}
function retry(responses) {
  let now = 100000, calls = 0;
  const sleeps = [];
  const context = {AbortController, Date: {now: () => now}, clearTimeout() {},
    setTimeout(fn, ms) { if (ms !== 30000) {sleeps.push(ms); now += ms; fn();} return 1; },
    async fetch() {
      calls++;
      const response = responses.shift();
      now += response.duration || 0;
      return {ok: response.status === 200, status: response.status, headers: {get: () => response.after}, text: async () => 'ok'};
    }};
  vm.runInNewContext(source.slice(source.indexOf('const ENRICH_RATE_LIMIT_MS'), source.indexOf('function decodeHtmlEntities')), context);
  return {sleeps, run: () => context.fetchEnrichText('mb', 'mock'), get calls() {return calls;}};
}
let passed = 0, failed = 0;
async function check(name, fn) {
  try { await fn(); passed++; console.log('PASS ' + name); }
  catch (e) { failed++; console.error('FAIL ' + name + ': ' + e.message); }
}
(async () => {
  await check('incomplete recording searches do not become permanent negative results', async () => {
    for (const payload of [{}, {recordings: null}, {recordings: {}}, {recordings: [null]}, {recordings: [{}]}]) {
      await assert.rejects(lookup(async () => payload), /Invalid MusicBrainz/);
    }
    let queries = 0;
    await assert.rejects(lookup(async () => ++queries === 1 ? {recordings: []} : {}), /Invalid MusicBrainz/);
    queries = 0;
    await assert.rejects(lookup(async () => ++queries === 1 ? {recordings: []} : {}, 'Artist Official'), /Invalid MusicBrainz/);
    const empty = await lookup(async () => ({recordings: []}));
    assert.equal(empty.success, true); assert.equal(empty.reason, 'no-recording');
  });
  await check('incomplete recording and work details remain retryable errors', async () => {
    for (const broken of [{}, {relations: null}, {relations: {}}]) {
      await assert.rejects(lookup(async path => path === 'recording/' ? {recordings: [recording]} : broken), /Invalid MusicBrainz/);
      await assert.rejects(lookup(async path => path === 'recording/' ? {recordings: [recording]}
        : path.startsWith('recording/') ? {relations: [{type: 'performance', work: {id: 'work-id'}}]} : broken), /Invalid MusicBrainz/);
    }
    const empty = await lookup(async path => path === 'recording/' ? {recordings: [recording]} : {relations: []});
    assert.equal(empty.success, true); assert.equal(empty.reason, 'no-roles');
  });
  await check('Retry-After cannot stall or overflow the queue timer', async () => {
    for (const after of ['2147483', '9'.repeat(400), 'Infinity', '-1', '5']) {
      const test = retry([{status: 429, after}, {status: 200}]);
      assert.equal((await test.run()).text, 'ok');
      assert.equal(test.calls, 2);
      assert(test.sleeps.every(ms => Number.isFinite(ms) && ms >= 1100 && ms <= 10000));
      if (after === '5') assert.equal(test.sleeps[0], 5000);
    }
  });
  await check('retry deadline prevents another wait after a long failed request', async () => {
    const test = retry([{status: 503, after: '10', duration: 85000}, {status: 200}]);
    await assert.rejects(test.run(), /retry deadline/);
    assert.deepEqual(test.sleeps, []); assert.equal(test.calls, 1);
  });
  console.log(`RESULT: ${passed} passed / ${failed} failed`);
  process.exitCode = failed ? 1 : 0;
})();
