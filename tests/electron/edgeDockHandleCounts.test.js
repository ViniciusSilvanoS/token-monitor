'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { handleStatus, sessionStateCounts } = require('../../src/electron/renderer/edgeDock/presentation');
const {
  EDGE_DOCK_METRICS, edgeDockHandleBounds, edgeDockPeekBounds, edgeDockRailBounds, edgeDockStatusHandleMetrics
} = require('../../src/electron/edgeDock/geometry');
const { peekCommands } = require('../../src/electron/renderer/edgeDock/shapes');
const { RUNNING_WINDOW_MS } = require('../../src/shared/sessionLive');

const now = Date.now();
const at = (ms) => new Date(now - ms).toISOString();
const running = (id) => ({ client: 'codex', sessionId: id, lastUsedAt: at(1000) });
const provider = (id, extra = {}) => ({ id, kind: 'provider', provider: id, sessions: [], ...extra });

test('a provider cell counts waiting, running and finished sessions apart', () => {
  const cell = provider('codex', {
    sessions: [running('a'), running('b'), { ...running('c'), waitingForInput: true }],
    finishedAt: [now - 1000, now - RUNNING_WINDOW_MS - 1]
  });
  assert.deepEqual(sessionStateCounts(cell, now), { waiting: 1, running: 2, finished: 1 });
});

test('the handle keeps Claude and Codex while quiet and other providers only while active', () => {
  const cells = [provider('claude'), provider('codex'), provider('cursor'), { id: 's', kind: 'stat' }];
  assert.deepEqual(handleStatus(cells, now).map((entry) => entry.provider), ['claude', 'codex']);
  cells[2] = provider('cursor', { finishedAt: [now] });
  assert.deepEqual(handleStatus(cells, now).map((entry) => entry.provider), ['claude', 'codex', 'cursor']);
  assert.deepEqual(handleStatus([{ id: 's', kind: 'stat' }], now), []);
});

test('the handle grows with its rows and stays plain without providers', () => {
  assert.equal(edgeDockStatusHandleMetrics(EDGE_DOCK_METRICS, []), EDGE_DOCK_METRICS);
  const quiet = edgeDockStatusHandleMetrics(EDGE_DOCK_METRICS, [0, 0]);
  const busy = edgeDockStatusHandleMetrics(EDGE_DOCK_METRICS, [3, 2]);
  assert.deepEqual([quiet.handleWidth, quiet.handleLength], [30, 59]);
  assert.equal(busy.handleLength - quiet.handleLength, 5 * 17);
  assert.equal(edgeDockStatusHandleMetrics(EDGE_DOCK_METRICS, [3, 2], 1.5).handleWidth, 45);
});

test('the counting handle stays flush, inside its window and on the display', () => {
  const workArea = { x: 0, y: 0, width: 1200, height: 860 };
  const metrics = edgeDockStatusHandleMetrics(EDGE_DOCK_METRICS, [3, 3, 3]);
  for (const side of ['left', 'right']) for (const offset of [0, 1]) {
    const railBounds = edgeDockRailBounds({ workArea, side, offset, cellCount: 1 });
    const peek = edgeDockPeekBounds({ workArea, side, railBounds, metrics });
    const near = edgeDockHandleBounds({ side, peekBounds: peek, metrics,
      handle: { width: metrics.handleNearWidth, length: metrics.handleNearLength } });
    assert.equal(side === 'left' ? near.x : near.x + near.width, side === 'left' ? 0 : workArea.width);
    assert.ok(near.width <= peek.width && near.height <= peek.height);
    assert.ok(peek.y >= 0 && peek.y + peek.height <= workArea.height);
  }
});

test('the counting handle rounds its corners further than the plain one', () => {
  const size = { width: 34, height: 100, handleWidth: 30, handleLength: 90 };
  assert.notDeepEqual(peekCommands(size), peekCommands({ ...size, radius: 10 }));
  assert.deepEqual(peekCommands(size), peekCommands({ ...size, radius: 5 }));
});
