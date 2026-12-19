#!/usr/bin/env node
'use strict';

// 「使い方と更新情報」画面の腐り検出。
//
// 守りたいこと:
//   1. 更新履歴は CHANGELOG.md が唯一の正本で、生成物が古いままにならない
//   2. 手書きの使い方ガイドが、実在しないUIを指したままにならない
//   3. 画面のエントリポイントが配布物から漏れない

const { execFileSync } = require('child_process');
const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');
const guide = require('../whatsnew.js');

let passed = 0;
let failed = 0;

function check(name, condition, detail) {
  if (condition) {
    passed += 1;
    console.log(`  PASS ${name}`);
  } else {
    failed += 1;
    console.log(`  FAIL ${name}${detail ? ' — ' + detail : ''}`);
  }
}

function read(rel) {
  return fs.readFileSync(path.join(ROOT, rel), 'utf8');
}


// Render the real release function in a small DOM; checking summary || points in
// test code alone would miss a regression in compact rendering.
function releaseRenderer(source, language) {
  class Element {
    constructor(tag) { this.tag = tag; this.children = []; this.ownText = ''; }
    appendChild(child) { this.children.push(child); return child; }
    set textContent(value) { this.ownText = String(value); this.children = []; }
    get textContent() { return this.ownText + this.children.map(c => c.textContent).join(''); }
  }
  const context = {
    module: { exports: {} },
    document: { createElement: tag => new Element(tag) },
    chrome: { i18n: { getUILanguage: () => language } },
  };
  require('vm').runInNewContext(source, context);
  return (entry, compact) => context.renderRelease(entry, compact);
}

function verifyReleaseContent(entries, source) {
  const body = entry => [entry.summary, ...entry.points];
  const japaneseMissing = entries.filter(entry =>
    !/[\u3040-\u30ff\u3400-\u9fff]/.test(body(entry).join('\n')));
  check('REQ-5.1 every release body contains Japanese',
    entries.length > 0 && japaneseMissing.length === 0,
    japaneseMissing.map(entry => entry.version).join(', '));

  const headings = entries.filter(entry => body(entry).some(text => /^## /m.test(text)));
  check('REQ-5.2 non-version headings never appear in release bodies',
    headings.length === 0, headings.map(entry => entry.version).join(', '));

  const empty = [];
  for (const language of ['ja', 'en']) {
    const render = releaseRenderer(source, language);
    for (const entry of entries) {
      for (const compact of [false, true]) {
        // Exclude version/date: a heading alone is not a release body.
        const prose = render(entry, compact).children.slice(1).map(n => n.textContent).join('');
        if (!prose.trim()) empty.push(`${entry.version}/${language}/${compact ? 'compact' : 'full'}`);
      }
    }
  }
  check('REQ-5.3 every full and compact release renders a nonempty body',
    entries.length > 0 && empty.length === 0, empty.join(', '));

  const internalMemo = /\bPENDING\b|\bid\s*:\s*[a-z0-9]+|wrap[-_]?up|work[-_]?log|session[-_]?log|HANDOFF|\bPR[1-9]\d*[a-z]?\b|Codex|Claude|ChatGPT|OpenAI|Gemini|Copilot|\b[HMLCR][1-9]\d*[a-z]?\b|\b(?:2gkw|7jos|9ni6|qdo5|l1cm|ffkt|cnd7|7kyr)\b/i;
  const leaks = entries.filter(entry => body(entry).some(text => internalMemo.test(text)));
  check('REQ-5.4 release bodies contain no internal work memos',
    leaks.length === 0, leaks.map(entry => entry.version).join(', '));
}

// Execute either generator in memory, using the supplied changelog. No checkout,
// stash, generated-file replacement or temporary repository is needed.
function parseWithGenerator(markdown, generator = read('tools/build_whatsnew.py')) {
  const program = [
    'import json, sys',
    'payload = json.load(sys.stdin)',
    "scope = {'__name__': 'whatsnew_test', '__file__': sys.argv[1]}",
    "exec(compile(payload['generator'], sys.argv[1], 'exec'), scope)",
    "print(json.dumps(scope['parse_changelog'](payload['markdown']), ensure_ascii=True))",
  ].join('\n');
  let lastError;
  for (const exe of ['python3', 'python', 'py']) {
    try {
      return JSON.parse(execFileSync(exe,
        ['-c', program, path.join(ROOT, 'tools', 'build_whatsnew.py')], {
          cwd: ROOT, encoding: 'utf8', stdio: ['pipe', 'pipe', 'pipe'],
          input: JSON.stringify({ generator, markdown }), maxBuffer: 4 * 1024 * 1024,
        }));
    } catch (error) { lastError = error; }
  }
  throw lastError;
}

if (process.argv.includes('--baseline')) {
  const original = name => execFileSync('git', ['show', `HEAD:${name}`],
    { cwd: ROOT, encoding: 'utf8', maxBuffer: 4 * 1024 * 1024 });
  verifyReleaseContent(parseWithGenerator(original('CHANGELOG.md'),
    original('tools/build_whatsnew.py')), original('whatsnew.js'));
  console.log(`\nResult: ${passed} passed, ${failed} failed (HEAD baseline)`);
  process.exit(failed ? 1 : 0);
}

console.log('generated release notes stay in sync with CHANGELOG.md');
// python の実行ファイル名は環境で違う（この環境では python3 が bash の shim なので
// node から解決できない）。候補を順に試し、どれも無ければ「検査できなかった」として
// 落とす（黙って skip すると同期ずれを見逃す）。
let syncOk = false;
let syncDetail = 'python が見つかりません（python3 / python / py をすべて試行）';
for (const exe of ['python3', 'python', 'py']) {
  try {
    execFileSync(exe, [path.join(ROOT, 'tools', 'build_whatsnew.py'), '--check'], {
      cwd: ROOT,
      stdio: 'pipe',
      encoding: 'utf8',
    });
    syncOk = true;
    syncDetail = '';
    break;
  } catch (error) {
    // build_whatsnew.py が実際に走って落ちた場合だけ結果として採用する
    // （0=一致 / 1=不一致 / 2=入力不備）。それ以外は python 側が動かなかったとみなし
    // 次の候補へ進む。Windows の python3 は Microsoft Store のスタブに解決されて
    // ENOENT ではない非ゼロで落ちることがある（この環境で実測）。
    if ([1, 2].includes(error.status)) {
      syncOk = false;
      syncDetail = String(error.stderr || error.message).trim().split('\n').pop();
      break;
    }
  }
}
check('whatsnew_data.js is regenerated from the current CHANGELOG.md', syncOk, syncDetail);

const dataSrc = read('whatsnew_data.js');
check('the generated data declares the shared global the page reads',
  dataSrc.includes('globalThis.YWH_WHATSNEW'));
check('the generated data warns against hand editing',
  dataSrc.includes('自動生成'));

const manifestVersion = JSON.parse(read('manifest.json')).version;
const releases = JSON.parse(dataSrc.slice(dataSrc.indexOf('['), dataSrc.lastIndexOf(']') + 1));

verifyReleaseContent(releases, read('whatsnew.js'));

const parsedFixture = parseWithGenerator([
  '# Changelog', '## v2.0.0 (2026-10-12)', '- 最初の変更', '- 次の変更',
  '## Unreleased', '未公開の要約', '- 未公開の変更',
  '## v1.17.0 以前', '古い版の案内', '- 古い版の項目',
  '## vnot.a.version', '- 不正な版番号',
  '## v1.0.0', '以前の要約', '- 以前の変更', '- Test: 開発用記録',
].join('\n'));
check('parser separates non-version sections and resumes at a valid release',
  JSON.stringify(parsedFixture) === JSON.stringify([
    { version: '2.0.0', date: '2026-10-12', summary: '', points: ['最初の変更', '次の変更'] },
    { version: '1.0.0', date: '', summary: '以前の要約', points: ['以前の変更'] },
  ]));
const renderFixture = releaseRenderer(read('whatsnew.js'), 'ja');
const bulletsOnly = { version: '1.0.0', date: '', summary: '', points: ['最初の変更', '次の変更'] };
const compact = renderFixture(bulletsOnly, true);
check('compact bullet-only release shows exactly its first point',
  compact.children.length === 2 && compact.children[1].textContent === '最初の変更');
const full = renderFixture(bulletsOnly, false);
check('full bullet-only release keeps both points without duplicating the first',
  full.children.length === 2 && full.children[1].tag === 'ul' &&
  full.children[1].children.map(n => n.textContent).join('|') === '最初の変更|次の変更');
const withSummary = renderFixture({ ...bulletsOnly, summary: '独立した要約' }, true);
check('compact release prefers an explicit summary',
  withSummary.children.length === 2 && withSummary.children[1].textContent === '独立した要約');

check('the newest release note matches the shipped manifest version',
  releases[0] && releases[0].version === manifestVersion,
  `manifest=${manifestVersion} newest=${releases[0] && releases[0].version}`);
check('the newest release has English notes, and no English note contains Japanese',
  releases[0].en?.length > 0 && releases.every((entry) =>
    !/[\u3040-\u30ff\u3400-\u9fff]/.test((entry.en || []).join(''))));
check('release notes carry no emoji (house rule: no emoji in UI)',
  !releases.some((entry) =>
    [entry.summary, ...entry.points, ...(entry.en || [])].some((text) => /[⚠✅⭐❌]/.test(text))));

// CHANGELOG は開発の記録も兼ねているが、この画面は利用者が読む面。テスト本数・感応性・
// 実機スモークの確認観点は、読んでも利用者の行動が変わらない（しかも「未検証です」だけ
// 伝えて対処のしようがない）ので、生成の時点で落としている。落とし過ぎ・落とし漏れの
// どちらもここで見る。
const allPoints = releases.flatMap((entry) => entry.points);
const devLeaks = allPoints.filter((text) => /^Test\s*[(（:：]/.test(text));
check('開発向けのテスト記録が更新情報の画面に出ていない', devLeaks.length === 0, devLeaks[0]);
const smokeLeaks = allPoints.filter((text) => /^(注意[:：]|実機スモーク)/.test(text)
  && /実機スモーク|確認観点/.test(text));
check('実機スモークの確認観点が更新情報の画面に出ていない', smokeLeaks.length === 0, smokeLeaks[0]);

// 落とすのは画面だけで、記録そのものは CHANGELOG に残っている必要がある
// （生成側のフィルタが「そもそも書かなくてよい」に読み替えられるのを防ぐ）。
const changelog = read('CHANGELOG.md');
check('落とした記録は CHANGELOG.md 側に残っている',
  /^- Test: /m.test(changelog) && /^- 注意: .*実機スモーク/m.test(changelog));

// 注意書きは開発メモと利用者向け警告が混ざっている。後者まで落とすと、
// 「登録し直しが必要」のような、読まないと困る警告が画面から消える。
check('利用者向けの警告は落としていない',
  allPoints.some((text) => text.includes('登録済みの公式プロファイル') && text.includes('登録し直しが必要')));

console.log('the hand written guide points at UI that actually exists');
const uiSources = [
  read('popup.html'),
  read('history.html'),
  read('official_search_filter.js'),
  read('analyze_official_profiles.js'),
  read('analyzer.js'),
  read('popup.js'),
].join('\n');
const dangling = [];
for (const item of guide.GUIDE) {
  for (const label of item.uiText) {
    if (!uiSources.includes(label)) dangling.push(`${item.task} -> ${label}`);
  }
}
check('every UI label quoted by the guide is present in the shipped UI',
  dangling.length === 0, dangling.join(' / '));
check('every guide entry says where it is and what to do',
  guide.GUIDE.length > 0 &&
  guide.GUIDE.every((item) => item.task && item.where && item.steps.length > 0));

const englishMessages = JSON.parse(read('_locales/en/messages.json'));
// Only existing product labels count; guide-specific messages cannot validate themselves.
const englishLabels = new Set(Object.entries(englishMessages)
  .filter(([key]) => !key.startsWith('whatsnew_')).map(([, value]) => value.message));
const danglingEnglish = [];
for (const item of guide.GUIDE_EN) {
  for (const label of item.uiText) {
    if (!englishLabels.has(label)) danglingEnglish.push(`${item.task} -> ${label}`);
  }
}
check('every English UI label is an exact existing English product message',
  danglingEnglish.length === 0, danglingEnglish.join(' / '));
check('English guide covers the same tasks and steps as Japanese',
  guide.GUIDE_EN.length === guide.GUIDE.length && guide.GUIDE_EN.every((item, i) =>
    item.task && item.where && item.steps.length === guide.GUIDE[i].steps.length &&
    Boolean(item.caution) === Boolean(guide.GUIDE[i].caution)));

console.log('the page ships with the extension');
// build_dist.py は scripts/ 配下＝このリポジトリでは .gitignore 対象のローカルツール。
// 手元にあるときだけ登録漏れを検査し、無い環境では「検査できなかった」と明示する
// （黙って PASS にすると、配布物への同梱漏れを見逃す）。
const distPath = path.join(ROOT, 'scripts', 'build_dist.py');
if (fs.existsSync(distPath)) {
  check('whatsnew.html is registered as an html entry point',
    fs.readFileSync(distPath, 'utf8').includes('whatsnew.html'));
} else {
  console.log('  SKIP whatsnew.html entry point — scripts/build_dist.py がこの環境にありません');
}
const page = read('whatsnew.html');
check('the page loads both the generated data and the renderer',
  page.includes('whatsnew_data.js') && page.includes('whatsnew.js'));
check('the popup offers a way to reach the page',
  read('popup.js').includes('whatsnew.html') || read('popup.html').includes('whatsnew.html'));

console.log(`\nResult: ${passed} passed, ${failed} failed`);
if (failed) process.exit(1);
