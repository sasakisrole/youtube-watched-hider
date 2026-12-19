#!/usr/bin/env node
'use strict';
// While the offscreen document is loading, getContexts() already lists it. A DB request
// must wait for createDocument() instead of messaging a page with no listener yet.
const assert = require('assert');
const fs = require('fs');
const path = require('path');
const source = fs.readFileSync(path.join(__dirname, '..', 'background.js'), 'utf8').replace(/\r\n/g, '\n');
const start = source.indexOf('async function ensureOffscreenDocument()');
const body = source.slice(start, source.indexOf('\n}\n', start) + 3);

(async () => {
  let finishLoading;
  let listed = false;
  let created = 0;
  const chrome = {
    runtime: { getURL: file => file, getContexts: async () => (listed ? [{}] : []) },
    offscreen: { createDocument: () => { created++; listed = true; return new Promise(resolve => { finishLoading = resolve; }); } },
  };
  const ensure = new Function('chrome', 'OFFSCREEN_DOCUMENT_PATH',
    'let creatingOffscreenDocument = null;\n' + body + '\nreturn ensureOffscreenDocument;')(chrome, 'offscreen.html');
  const tick = () => new Promise(resolve => setImmediate(resolve));
  const first = ensure();
  await tick();
  let ready = false;
  const second = ensure().then(() => { ready = true; });
  await tick();
  assert.strictEqual(ready, false, 'request did not wait for the loading document');
  finishLoading();
  await Promise.all([first, second]);
  await ensure();
  assert.strictEqual(created, 1);
  console.log('PASS offscreen startup waits for the loading document');
})().catch(error => { console.error(error); process.exit(1); });
