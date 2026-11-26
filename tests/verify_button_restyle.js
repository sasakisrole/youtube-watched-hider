'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { element, renderHarness } = require('./action_button_harness');
const read = file => fs.readFileSync(path.join(__dirname, '..', file), 'utf8');
const content = read('content.js');
const exact = read('official_search_filter.js');
const css = read('content.css');
const fn = name => {
  const match = content.match(new RegExp(`  function ${name}\\([^]*?\\n  }`));
  assert.ok(match, `${name} exists`);
  return match[0];
};

const rules = new Map([...css.matchAll(/([^{}]+)\{([^{}]+)\}/g)].map(([, selector, body]) =>
  [selector.trim(), body]));

function checkColors(selector, colors) {
  const rule = rules.get(selector);
  assert.ok(rule, selector);
  for (const [index, property] of ['bg', 'fg', 'border'].entries()) {
    assert.match(rule, new RegExp(`--ywh-action-${property}: ${colors[index]};`), selector);
  }
}

const requirements = [
  ['REQ-1', () => {
    const { styleActionButton } = renderHarness(content);
    for (const context of ['search', 'watch', 'channel', 'playlist']) {
      for (const kind of ['queue', 'watch-later']) {
        const button = element('button');
        styleActionButton(button, kind, context);
        assert.ok(button.className.split(' ').includes(`ywh-action--${kind}`));
        assert.equal(button.dataset.ywhActionContext, context);
      }
    }
    assert.match(content, /styleActionButton\(queueAllBtn, 'queue', context\)/);
    assert.match(content, /styleActionButton\(watchLaterBtn, 'watch-later', context\)/);
    assert.match(content, /styleActionButton\(button, 'load-all', 'search'\)/);
    assert.match(content, /styleActionButton\(button, 'watch-later', 'search'\);\s+button.classList.add\(SEARCH_WATCH_LATER_BUTTON_CLASS\)/);
    assert.match(content, /SEARCH_WATCH_LATER_BUTTON_CLASS = 'ywh-search-watch-later-card'/);
    assert.match(exact, /ywh-action--exact/);
    assert.doesNotMatch(content + exact, /#(?:ff4444|1565c0|555)\b/i);
  }],
  ['REQ-2', () => {
    const palettes = [
      ['.ywh-action', ['#f2f2f2', '#0f0f0f', '#e0e0e0'], ['#272727', '#f1f1f1', '#3a3a3a']],
      ['.ywh-action--exact[aria-checked="true"]', ['#2f5aa8', '#fff', '#2f5aa8'], ['#8fb0ea', '#0f1a30', '#8fb0ea']],
      ['.ywh-action--queue', ['#fbeaea', '#a12a2a', '#f0c9c9'], ['#3a2020', '#f2b8b8', '#5a2e2e']],
      ['.ywh-action--watch-later', ['#e8eff9', '#1f4f96', '#c8d8f0'], ['#1c2a44', '#b5cdf3', '#2c4168']],
      ['.ywh-action[data-ywh-action-state="progress"]', ['#f2f2f2', '#0f0f0f', '#e0e0e0'], ['#272727', '#f1f1f1', '#3a3a3a']],
      ['.ywh-action[data-ywh-action-state="stopping"]', ['#e8eff9', '#1f4f96', '#c8d8f0'], ['#1c2a44', '#b5cdf3', '#2c4168']],
      ['.ywh-action[data-ywh-action-state="done"]', ['#e7f4ea', '#256b35', '#c4e3cc'], ['#1f3326', '#a8dcb5', '#2e5038']],
      ['.ywh-action[data-ywh-action-state="failed"]', ['#fbeaea', '#a12a2a', '#f0c9c9'], ['#3a2020', '#f2b8b8', '#5a2e2e']],
    ];
    for (const [selector, light, dark] of palettes) {
      checkColors(selector, light);
      checkColors(`html[dark] ${selector}`, dark);
    }
    const button = rules.get('.ywh-action');
    assert.match(button, /height: 36px;/);
    assert.match(button, /border-radius: 8px;/);
    assert.match(button, /border: 1px solid/);
    assert.match(button, /font-size: 13px;/);
    assert.match(button, /transition: background-color [^,;]+;/);
    assert.match(rules.get('.ywh-search-watch-later-card'), /height: 28px;[^]*font-size: 12px;/);
    assert.match(rules.get('.ywh-action__icon'), /width: 16px;[^]*height: 16px;/);
    assert.match(rules.get('.ywh-search-watch-later-card .ywh-action__icon'), /width: 14px;[^]*height: 14px;/);
    assert.match(rules.get('.ywh-action:not(:disabled):hover'), /background-color: color-mix\(in srgb, var\(--ywh-action-bg\) 92%, black\);/);
    assert.match(rules.get('.ywh-action:focus-visible'), /outline: 2px solid currentColor;[^]*outline-offset: 2px;/);
    assert.match(rules.get('.ywh-action__count'), /opacity: (?:0)?\.75;/);
  }],
  ['REQ-3', () => {
    const keys = ['content_queueLabel', 'content_queueUnwatchedLabel', 'content_watchLaterLabel',
      'content_watchLaterUnwatchedLabel', 'officialExactToggleOn'];
    for (const language of ['ja', 'en']) {
      const locale = JSON.parse(read(`_locales/${language}/messages.json`));
      for (const key of keys) {
        assert.match(locale[key].message, /\$1/);
        assert.doesNotMatch(locale[key].message, /[()（）\p{Extended_Pictographic}]/u, key);
      }
      for (const key of ['officialExactToggleOff', 'content_searchLoadAll', 'content_searchLoadAllProgress',
        'content_searchWatchLaterCard', 'content_searchWatchLaterAdded', 'content_searchWatchLaterFailed']) {
        assert.doesNotMatch(locale[key].message, /\p{Extended_Pictographic}/u, key);
      }
    }
    const { setActionButtonLabel } = renderHarness(content);
    const button = element('button');
    setActionButtonLabel(button, 'list-plus', 'キューに追加 42', { counted: true });
    assert.equal(button.textContent, 'キューに追加 42');
    assert.equal(button.children[1].children[1].className, 'ywh-action__count');
    assert.equal(button.children[1].children[1].textContent, '42');
  }],
  ['REQ-4', () => {
    const { setActionButtonLabel } = renderHarness(content);
    const button = element('button');
    for (const icon of ['filter', 'chevrons-down', 'list-plus', 'clock', 'check']) {
      setActionButtonLabel(button, icon, 'Label');
      const svg = button.children[0];
      assert.equal(svg.tag, 'svg');
      assert.equal(svg.namespace, 'http://www.w3.org/2000/svg');
      assert.equal(svg.attributes['aria-hidden'], 'true');
      assert.equal(svg.attributes.stroke, 'currentColor');
      assert.ok(svg.children.length > 0);
    }
    assert.doesNotMatch(fn('createActionButtonIcon') + fn('setActionButtonLabel'), /innerHTML/);
  }],
];

for (const [requirement, verify] of requirements) {
  try {
    verify();
    console.log(`PASS ${requirement}`);
  } catch (error) {
    console.error(`FAIL ${requirement} ${error.message}`);
    process.exitCode = 1;
  }
}
