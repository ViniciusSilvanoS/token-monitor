'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const root = path.join(__dirname, '../../src/electron');
const read = (file) => fs.readFileSync(path.join(root, file), 'utf8').replace(/\r\n/g, '\n');

test('the handle tint is an opt-in setting that reaches the dock page', () => {
  assert.match(read('settings/defaults.mts'), /edgeDockHandleTint: false/);
  assert.match(read('settings/desktopSurfaces.mts'), /edgeDockHandleTint: parseBoolean\(patch\.edgeDockHandleTint \?\? current\.edgeDockHandleTint, false\)/);
  assert.match(read('main.js'), /edgeDockHandleTint: source\.edgeDockHandleTint === true/);
  assert.match(read('renderer/index.html'), /id="edgeDockHandleTintInput" type="checkbox"/);
  assert.match(read('renderer/app.js'), /saveSettings\(\{ edgeDockHandleTint: els\.edgeDockHandleTintInput\.checked \}\)/);
});

test('waiting outranks finished, and running alone leaves the handle plain', () => {
  const source = read('renderer/edgeDock/dock.js');
  const start = source.indexOf('function statusTint(');
  const fn = source.slice(start, source.indexOf('\n}\n', start) + 2);
  const tint = (enabled, status) => new Function(`${fn}; return statusTint;`)()(status, enabled, status.some(({ counts }) => counts.finished > 0));
  const counts = (waiting, running, finished) => ({ provider: 'codex', counts: { waiting, running, finished } });
  assert.equal(tint(true, [counts(0, 0, 1), counts(1, 0, 0)]), 'waiting');
  assert.equal(tint(true, [counts(0, 2, 1)]), 'finished');
  assert.equal(tint(true, [counts(0, 3, 0)]), '');
  assert.equal(tint(false, [counts(1, 0, 1)]), '');
});

test('every language names the setting', () => {
  const i18n = read('renderer/i18n.js');
  assert.equal(i18n.match(/settings\.edgeDock\.handleTint['"]:/g).length, 7);
  assert.equal(i18n.match(/settings\.edgeDock\.handleTintHint['"]:/g).length, 7);
});

test('acknowledged completions do not keep the dock green', () => {
  const source = read('renderer/edgeDock/dock.js');
  const start = source.indexOf('function statusTint(');
  const fn = source.slice(start, source.indexOf('\n}\n', start) + 2);
  const tint = new Function(`${fn}; return statusTint;`)();
  assert.equal(tint([{ counts: { waiting: 0, finished: 2 } }], true, false), '');
  assert.equal(tint([{ counts: { waiting: 0, finished: 2 } }], true, true), 'finished');
});
