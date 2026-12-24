'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const { endsWithQuestion } = require('../../src/shared/pendingQuestion');
const { readCodexSessionState } = require('../../src/shared/providers/codex/sessionContext');
const { applySessionMetadata } = require('../../src/shared/sessionMetadata');
const live = require('../../src/shared/sessionLive');
const presentation = require('../../src/electron/renderer/edgeDock/presentation');

const now = Date.parse('2026-10-08T12:00:00Z');
const assistant = (content, stop = 'tool_use') => ({ type: 'assistant', message: { role: 'assistant', stop_reason: stop, content } });
const say = (text) => assistant([{ type: 'text', text }], 'end_turn');
const tool = (name, input = {}, id = 't1') => assistant([{ type: 'tool_use', id, name, input }]);
const result = (id = 't1') => ({ type: 'user', message: { role: 'user', content: [{ type: 'tool_result', tool_use_id: id, content: 'ok' }] } });
const prompt = (text = 'segue') => ({ type: 'user', message: { role: 'user', content: text } });

function claude(t) {
  const home = fs.mkdtempSync(path.join(os.tmpdir(), 'claude-waiting-'));
  t.after(() => fs.rmSync(home, { recursive: true, force: true }));
  const dir = path.join(home, '.claude', 'projects', 'p');
  fs.mkdirSync(dir, { recursive: true });
  const file = path.join(dir, 'abc.jsonl');
  const read = (at, ...records) => {
    fs.appendFileSync(file, records.map((r) => JSON.stringify(r) + '\n').join(''));
    fs.utimesSync(file, new Date(now), new Date(now));
    const periods = { today: { sessions: { 'claude:abc': { client: 'claude', sessionId: 'abc', totalTokens: 1, lastUsedAt: new Date(now).toISOString() } } } };
    applySessionMetadata(periods, home, { now, env: {}, resolveProjects: false });
    return live.sessionActivityState(periods.today.sessions['claude:abc'], at);
  };
  return Object.assign((...records) => read(now, ...records), { later: (ms) => read(now + ms) });
}

test('only a closing question mark is a question', () => {
  for (const text of ['Posso publicar?', '**Quer que eu siga?**', 'Commit now? 🙂', '続けますか？']) {
    assert.equal(endsWithQuestion(text), true, text);
  }
  for (const text of ['Pronto.', 'Why? Because of the cache.', '', undefined]) {
    assert.equal(endsWithQuestion(text), false, String(text));
  }
});

test('Claude waits on a question tool until it is answered', (t) => {
  for (const name of ['AskUserQuestion', 'ExitPlanMode']) {
    const read = claude(t);
    assert.equal(read(prompt(), tool(name)), 'waiting', name);
    assert.equal(read(result()), 'running', name);
  }
});

test('Claude waits on a closing question and on a blocking next-step box until the next prompt', (t) => {
  const text = claude(t);
  assert.equal(text(prompt(), say('Quer que eu publique?')), 'waiting');
  assert.equal(text(prompt()), 'running');
  assert.equal(text(say('Publicado.')), 'ended');
  const box = claude(t);
  assert.equal(box(prompt(), tool('mcp__ccd_turn__wrap_up', { ask: 'Onde abro?', blocked: true }), result(), say('Feito.')), 'waiting');
  assert.equal(box(prompt(), tool('mcp__ccd_turn__wrap_up', { recap: 'ok' }), result(), say('Feito.')), 'ended');
});

test('an optional next-step question leaves the chat finished', (t) => {
  const read = claude(t);
  assert.equal(read(prompt(), tool('mcp__ccd_turn__wrap_up', { ask: 'Arquivar?' }), result(), say('Pronto.')), 'ended');
  // The box has the last word over a question mark in the closing message.
  assert.equal(read(say('Quer que eu arquive?')), 'ended');
});

test('only a chat that cannot go on stays amber past the activity window', (t) => {
  const late = live.RUNNING_WINDOW_MS + 1;
  const text = claude(t);
  assert.equal(text(prompt(), say('Quer que eu publique?')), 'waiting');
  assert.equal(text.later(late), 'idle');
  for (const stuck of [tool('AskUserQuestion'), tool('mcp__ccd_turn__wrap_up', { ask: 'Onde?', blocked: true })]) {
    const read = claude(t);
    read(prompt(), stuck);
    assert.equal(read.later(late), 'waiting');
    assert.equal(read.later(live.PENDING_INPUT_WINDOW_MS + 1), 'idle');
  }
});

test('Codex waits when its final message asks', (t) => {
  const home = fs.mkdtempSync(path.join(os.tmpdir(), 'codex-asks-'));
  t.after(() => fs.rmSync(home, { recursive: true, force: true }));
  const file = path.join(home, 'rollout.jsonl');
  const cache = new Map();
  const read = (type, extra = {}) => {
    fs.appendFileSync(file, JSON.stringify({ type: 'event_msg', payload: { type, ...extra } }) + '\n');
    return readCodexSessionState(file, { cache }).waitingForInput;
  };
  assert.equal(read('task_complete', { last_agent_message: 'Posso seguir?' }), true);
  assert.equal(read('task_started'), false);
  assert.equal(read('task_complete', { last_agent_message: 'Pronto.' }), false);
});

test('a pending question outranks finished and running, also inside a running group', () => {
  const saved = Date.now;
  Date.now = () => now;
  try {
    const row = (client, extra) => ({ client, lastUsedAt: new Date(now).toISOString(), ...extra });
    const group = { groupRows: [row('claude', { turnEnded: false }), row('claude', { turnEnded: true, waitingForInput: true })] };
    const cell = (provider, sessions, extra) => ({ kind: 'provider', provider, sessions, ...extra });
    const status = presentation.handleStatus([
      cell('codex', [], { finishedAt: [now] }), cell('claude', [group])
    ], now);
    const source = fs.readFileSync(path.join(__dirname, '../../src/electron/renderer/edgeDock/dock.js'), 'utf8').replace(/\r\n/g, '\n');
    const start = source.indexOf('function statusTint(');
    const statusTint = new Function(`${source.slice(start, source.indexOf('\n}\n', start) + 2)}; return statusTint;`)();
    assert.equal(statusTint(status, true, true), 'waiting');
  } finally { Date.now = saved; }
});
