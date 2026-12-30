// Japanese names for romanized artists: which MusicBrainz artist is accepted,
// and how the analysis view looks names up, resumes and shows them.
// Run: node tests/verify_native_names.js
const assert = require('assert/strict');
const fs = require('fs');
const path = require('path');
const CreditTarget = require(path.join(__dirname, '..', 'credit_target.js'));
const read = name => fs.readFileSync(path.join(__dirname, '..', name), 'utf8');

let passed = 0, failed = 0;
async function check(name, fn) {
  try { await fn(); passed++; console.log('PASS ' + name); } catch (error) { failed++; console.error('FAIL ' + name + '\n' + error.stack); }
}

const background = read('background.js');
const between = (source, from, to) => source.slice(source.indexOf(from), source.indexOf(to));
function backend(mbGet) {
  return new Function('mbGet', between(background, 'function mbResponseArray', 'async function getMbRecordingRoles')
    + between(background, 'const JAPANESE_SCRIPT_RE', 'function collectMbRole')
    + '\nreturn { pickMbNativeName, lookupMbNativeNames };')(mbGet);
}
const mizuki = { id: '1', name: '水樹奈々', 'sort-name': 'Mizuki, Nana' };
const kanno = { id: '2', name: '菅野よう子', 'sort-name': 'Kanno, Yōko' };

function view({ rows, music = [], show = 'topic', stored = {}, respond, onWait }) {
  const waits = [], statuses = [];
  const source = read('analyzer.js');
  const block = between(source, '  function artistKey', '  // Like buildChannelCount') + between(source, '  const NATIVE_NAMES_KEY', '  let currentChannelSort');
  const el = () => ({ value: '', checked: true, textContent: '', rows: [], hidden: null });
  const els = { azArtistFilter: el(), azNativeNames: el(), azNativeNamesStatus: el(),
    azArtistsTable: { classList: { toggle: (_name, on) => { els.hidden = on; } } } };
  const sent = [];
  const chrome = {
    runtime: { lastError: null, sendMessage: (message, callback) => { sent.push(message.names); setImmediate(() => callback(respond(message.names, sent.length))); } },
    storage: { local: { get: async () => structuredClone(stored), set: async values => { Object.assign(stored, structuredClone(values)); } } },
  };
  const tbody = { set textContent(_v) { this.rows = []; }, rows: [], appendChild(frag) { this.rows = frag.rows; } };
  const document = { getElementById: id => els[id], querySelector: () => tbody,
    createDocumentFragment: () => ({ rows: [], appendChild(tr) { this.rows.push(tr.cells); } }), createElement: () => ({ cells: [] }) };
  const api = new Function('window', 'document', 'chrome', 'appendCell', 'appendLink', 'sortByCountThenName', 'historyMessage', 'setTimeout',
    block + `\nartistView = '${show}';` + '\nreturn { renderArtists, loadNativeNames, toggleNativeNameLookup };')(
    { CreditTarget }, document, chrome, (tr, value) => { tr.cells.push(String(value)); return {}; }, () => {},
    (a, b) => b[1].count - a[1].count, (_key, fallback) => fallback,
    (fn, ms) => { waits.push(ms); statuses.push(els.azNativeNamesStatus.textContent); onWait?.(waits.length); setImmediate(fn); });
  const toMap = list => new Map(list.map(([name, n]) => [name, { count: n }]));
  const count = { all: toMap(rows), music: toMap(music) };
  return { api, els, sent, stored, count, waits, statuses, table: () => tbody.rows.map(cells => cells.slice(1, 4)) };
}

(async () => {
  const { pickMbNativeName } = backend();
  await check('reversed reading, alias and long vowel marks identify the artist', () => {
    assert.equal(pickMbNativeName('Nana Mizuki', [mizuki, kanno]), '水樹奈々');
    assert.equal(pickMbNativeName('Yoko Kanno', [mizuki, kanno]), '菅野よう子');
    assert.equal(pickMbNativeName('Team Shanghai Alice',
      [{ name: '上海アリス幻樂団', 'sort-name': 'Shanghai Alice Gengakudan', aliases: [{ name: 'Team Shanghai Alice' }] }]), '上海アリス幻樂団');
  });
  await check('an artist really named that way, a homonym or a partial match stays blank', () => {
    assert.equal(pickMbNativeName('ZUN', [{ name: 'ずん', 'sort-name': 'zun' }, { name: 'ZUN', 'sort-name': 'ZUN' }]), '');
    assert.equal(pickMbNativeName('Nana Mizuki', [mizuki, { name: '水木ナナ', 'sort-name': 'Mizuki, Nana' }]), '');
    assert.equal(pickMbNativeName('Nana', [mizuki]), '');
  });
  await check('among same-reading artists only a far higher ranked one is taken', () => {
    const fukui = (first, second) => [{ name: '福井峻', 'sort-name': 'Fukui, Ryo', score: second }, { name: '福居良', 'sort-name': 'Fukui, Ryo', score: first }];
    assert.equal(pickMbNativeName('Ryo Fukui', fukui(99, 65)), '福居良');
    assert.equal(pickMbNativeName('Ryo Fukui', fukui(80, 65)), '');
    assert.equal(pickMbNativeName('Ryo Fukui', [...fukui(99, 65), { name: 'Ryo Fukui', 'sort-name': 'Fukui, Ryo', score: 40 }]), '');
  });
  await check('the All view looks up music names only', async () => {
    const rows = [['78 moco', 9], ['Nana Mizuki - Topic', 5], ['Toby Fox', 3]], music = [['Nana Mizuki', 5], ['Toby Fox', 3], ['Offscreen Composer', 2]];
    const v = view({ rows, music, show: 'all', respond: names => ({ success: true, names: Object.fromEntries(names.map(n => [n, n === 'Nana Mizuki' ? '水樹奈々' : ''])) }) });
    await v.api.toggleNativeNameLookup(v.count);
    assert.deepEqual(v.sent, [['Nana Mizuki', 'Toby Fox']]);
    assert.deepEqual(v.table().map(row => row.slice(0, 2)), [['78 moco', ''], ['Nana Mizuki - Topic', '水樹奈々'], ['Toby Fox', '']]);
  });
  await check('names share one request and a truncated result decides nothing', async () => {
    const queries = [];
    const full = backend(async (_path, params) => { queries.push(params.query); return { count: 2, artists: [mizuki, kanno] }; });
    assert.deepEqual(await full.lookupMbNativeNames(['Nana Mizuki', 'Yoko Kanno']), { 'Nana Mizuki': '水樹奈々', 'Yoko Kanno': '菅野よう子' });
    assert.equal(queries.length, 1);
    const long = backend(async () => ({ count: 101, artists: [mizuki] }));
    assert.equal(await long.lookupMbNativeNames(['Nana Mizuki', 'Release']), null);
    assert.deepEqual(await long.lookupMbNativeNames(['Nana Mizuki']), { 'Nana Mizuki': '' });
    await assert.rejects(backend(async () => ({})).lookupMbNativeNames(['A']));
  });

  const rows = [['Nana Mizuki - Topic', 9], ['Toby Fox - Topic', 5], ['水樹奈々 - Topic', 3], ['Some Vlog', 2]];
  const answer = names => ({ success: true, names: Object.fromEntries(names.map(n => [n, n === 'Nana Mizuki' ? '水樹奈々' : ''])) });
  await check('the column sits between artist and count, is saved, and can be searched', async () => {
    const v = view({ rows, respond: answer });
    v.api.renderArtists(v.count);
    assert.equal(v.els.hidden, true, 'an empty column stays hidden');
    await v.api.toggleNativeNameLookup(v.count);
    assert.deepEqual(v.sent, [['Nana Mizuki', 'Toby Fox']], 'only listed romanized names are sent');
    assert.equal(v.els.hidden, false);
    assert.deepEqual(v.table()[0], ['Nana Mizuki - Topic', '水樹奈々', '9']);
    await v.api.toggleNativeNameLookup(v.count);
    assert.equal(v.sent.length, 1, 'known results are not requested again');
    const reopened = view({ rows, stored: v.stored, respond: answer });
    await reopened.api.loadNativeNames();
    reopened.els.azArtistFilter.value = '水樹';
    reopened.api.renderArtists(reopened.count);
    assert.deepEqual(reopened.table().map(r => r[0]), ['Nana Mizuki - Topic', '水樹奈々 - Topic']);
  });
  await check('names saved by another tab while this one is open are kept', async () => {
    const v = view({ rows, respond: answer });
    await v.api.loadNativeNames();
    v.stored.artistNativeNamesV1 = { 'Yoko Kanno': { name: '菅野よう子', checkedAt: 1 } };
    await v.api.toggleNativeNameLookup(v.count);
    assert.deepEqual(Object.keys(v.stored.artistNativeNamesV1).sort(), ['Nana Mizuki', 'Toby Fox', 'Yoko Kanno']);
  });
  await check('names that leave the list during the lookup are not sent', async () => {
    const v = view({ rows, respond: (names, n) => {
      if (n > 1) return answer(names);
      v.els.azArtistFilter.value = 'toby';
      return { success: true, tooMany: true };
    } });
    await v.api.toggleNativeNameLookup(v.count);
    assert.deepEqual(v.sent.slice(1), [['Toby Fox']]);
    assert.match(v.els.azNativeNamesStatus.textContent, /^1組を調べ/);
    const restored = [['Restored Artist - Topic', 1]];
    const redrawn = view({ rows, respond: names => {
      redrawn.api.renderArtists({ all: new Map(restored.map(([k, count]) => [k, { count }])), music: new Map() });
      return answer(names);
    } });
    await redrawn.api.toggleNativeNameLookup(redrawn.count);
    assert.deepEqual(redrawn.table().map(r => r[0]), ['Restored Artist - Topic'], 'the newer list stays');
  });
  await check('busy replies are retried, long results are split, and repeated failure stops', async () => {
    const v = view({ rows, respond: (names, n) => n === 1 ? { success: false, error: 'HTTP 503' } : n === 2 ? { success: true, tooMany: true } : answer(names) });
    await v.api.toggleNativeNameLookup(v.count);
    assert.deepEqual(v.sent.slice(2), [['Nana Mizuki'], ['Toby Fox']]);
    assert.equal(v.table()[0][1], '水樹奈々');
    assert.equal(v.waits.length, 5, 'waits 5 seconds after the first failure');
    assert.match(v.statuses[0], /待機中/);
    const recovers = view({ rows, respond: (names, n) => n <= 8 ? { success: false, error: 'Failed to fetch' } : answer(names) });
    await recovers.api.toggleNativeNameLookup(recovers.count);
    assert.equal(recovers.table()[0][1], '水樹奈々', 'continues by itself after Chrome lifts its block');
    assert.equal(recovers.waits.length, 5 + 10 + 20 + 40 + 80 + 160 + 180 + 180);
    const stopping = view({ rows, respond: () => ({ success: false, error: 'HTTP 503' }), onWait: n => { if (n === 2) stopping.api.toggleNativeNameLookup(stopping.count); } });
    await stopping.api.toggleNativeNameLookup(stopping.count);
    assert.equal(stopping.waits.length, 2, 'stop works while waiting');
    assert.match(stopping.els.azNativeNamesStatus.textContent, /中止しました/);
    const down = view({ rows, respond: () => ({ success: false, error: 'HTTP 503' }) });
    await down.api.toggleNativeNameLookup(down.count);
    assert.equal(down.sent.length, 12);
    assert.deepEqual(down.stored, {}, 'a failure is not saved as "none found"');
    assert.match(down.els.azNativeNamesStatus.textContent, /503/);
  });
  console.log(`RESULT: ${passed} passed / ${failed} failed / 0 skipped`);
  process.exitCode = failed ? 1 : 0;
})();
