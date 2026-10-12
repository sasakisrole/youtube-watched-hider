const assert = require('node:assert/strict');
const fs = require('node:fs');
const CM = require('../credit_corrections');
const CT = require('../credit_target');
const {boot, success} = require('./verify_credit_recheck_copy');
const read = file => fs.readFileSync(require.resolve('../' + file), 'utf8');
let passed = 0, failed = 0;
async function check(name, fn) {
  try { await fn(); passed++; console.log('PASS ' + name); }
  catch (e) { failed++; console.error('FAIL ' + name + ': ' + e.stack); }
}
(async () => {
  await check('report evidence remains bounded across batches while counts are retained', async () => {
    const ui = boot();
    const rows = Array.from({length: 500}, (_, i) => ({videoId: 'id' + String(i).padStart(9, '0'), title: 'Alpha', composer: 'Alice', creditsSource: 'general'}));
    const lines = Array.from({length: 64}, () => 'e'.repeat(64));
    const result = {ok: true, maintenance: {credits: {composer: 'Alice'}, evidence: {}, candidateLines: {composer: lines, lyricist: lines, arranger: lines}}};
    const port = ui.start(rows, 'all', '500');
    for (const row of rows) ui.progress(port, row, result);
    ui.done(port);
    const report = await ui.report();
    assert.equal(report.counts.checked, rows.length);
    assert.equal(report.items.length, rows.length);
    const size = report.items.reduce((sum, item) => sum + Object.values(item.roles).reduce((n, role) => n + role.evidence.join('').length, 0), 0);
    assert(size <= 2097152, `retained evidence: ${size}`);
    assert(report.items.some(item => item.evidenceTruncated));
  });
  await check('source-only adoption explains changed provenance without a spelling change', async () => {
    assert.deepEqual(CM.changeSummary('Alice', {value: 'Alice', source: 'description-recheck'}), {kind: 'source'});
    for (const locale of ['en', 'ja']) {
      const ui = boot(locale, 'success', 'success', 'ja', true, {});
      const rows = [{videoId: 'sampleVid01', title: 'Alpha', composer: 'Alice', creditsSource: 'manual'}];
      ui.setRecords(rows); await ui.review.restoreProposals();
      const port = ui.start(rows); ui.progress(port, rows[0], success('Composer: Alice')); ui.done(port);
      const text = ui.elements.creditReviewList.textContent;
      assert.match(text, locale === 'en' ? /manually confirmed to rechecked/ : /手動確定から再確認済み/);
      assert.doesNotMatch(text, locale === 'en' ? /Changes how the same name/ : /同じ名前の書き方/);
    }
  });
  await check('preceding names ending in an instrument do not remove the next arranger', () => {
    const bg = read('background.js');
    const parse = new Function('self', bg.slice(bg.indexOf('function cleanCreditLine'), bg.indexOf('async function fetchCreditsFromWatch')) + '\nreturn parseCreditsFromDescription;')({CreditTarget: CT, CreditMaintenance: CM});
    for (const separator of [' / ', ' | ', '; ', ' ／ ', ' ']) {
      const result = parse('Composer: Alice Bass' + separator + 'Arrangement: Bob Smith', 'Alpha');
      assert.equal(result.arranger, 'Bob Smith', separator);
    }
    assert.equal(parse('Strings Arrangement: Bob Smith', 'Alpha').arranger, '');
    assert.equal(parse('Composer: Alice / Strings Arrangement: Bob Smith', 'Alpha').arranger, '');
  });
  await check('unticking continuation during its delay prevents a new batch', () => {
    const source = read('credit_maintenance.js');
    const block = source.slice(source.indexOf('    function continueRun()'), source.indexOf('    function runBatch()'));
    let callback, batches = 0;
    const continueBox = {checked: true};
    const run = new Function('root', 'continueBox', 'runBatch',
      "let stopRequested=false, port=null, scope={value:'all'}, scanned=new Set(), includeStamped=false; const scanRecords=()=>[],mbOn=()=>false,reviewIds=()=>new Set();\n" + block + '\nreturn continueRun;')(
      {CreditMaintenance: {targets: () => [{}]}, CreditTarget: CT, setTimeout(fn) {callback = fn;}}, continueBox, () => {batches++;});
    run(); assert.equal(typeof callback, 'function');
    continueBox.checked = false; callback(); assert.equal(batches, 0);
    continueBox.checked = true; run(); callback(); assert.equal(batches, 1);
  });
  await check('Remix-named artists stay valid while remix titles remain invalid', () => {
    for (const artist of ['Bob Remix Crew', 'リミックス楽団']) {
      assert.equal(CT.isValidCreditValue(artist, artist + ' - Song'), true);
      const record = {videoId: 'sampleVid01', title: artist + ' - Song', composer: artist, creditsSource: 'general'};
      assert.equal(CT.planCreditRepair(record).length, 0);
    }
    assert.equal(CT.isValidCreditValue('Song (Bob Remix)', 'Song (Bob Remix) - Bob'), false);
    assert.equal(CT.isValidCreditValue('Song (Bob Remix)/Song translation', 'Song (Bob Remix)'), false);
  });
  console.log(`RESULT: ${passed} passed / ${failed} failed`);
  process.exitCode = failed ? 1 : 0;
})();
