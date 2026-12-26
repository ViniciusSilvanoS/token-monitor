'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { fetchClaudeAccountsLimits, fetchClaudeLimits } = require('../../src/shared/providers/claude/limits');
const { hashKey } = require('../../src/shared/hashKey');

const NOW = Date.parse('2026-12-25T12:00:00.000Z');
const SESSION_RESET = '2026-12-25T15:00:00.000Z';
const WEEKLY_RESET = '2026-12-30T07:00:00.000Z';
const AFTER_SESSION_RESET = Date.parse(SESSION_RESET) + 60_000;
const DAY_MS = 24 * 60 * 60 * 1000;

function claudeFolder(t, windows) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'claude-local-limits-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  const folder = {
    dir,
    write(name, value) {
      const file = path.join(dir, name);
      fs.mkdirSync(path.dirname(file), { recursive: true });
      fs.writeFileSync(file, typeof value === 'string' ? value : JSON.stringify(value));
      return file;
    },
    limits(saved) {
      return folder.write('token-monitor/claude-limits.json', { version: 1, windows: saved });
    }
  };
  folder.write('.claude.json', {
    oauthAccount: {
      accountUuid: 'account-1',
      emailAddress: 'Person@example.com',
      displayName: 'Person',
      organizationUuid: 'organization-1',
      organizationType: 'claude_pro',
      organizationRateLimitTier: 'default_claude_ai'
    }
  });
  // A login that would be renewed at once if anything read it.
  folder.write('.credentials.json', {
    claudeAiOauth: { accessToken: 'access', refreshToken: 'refresh', expiresAt: NOW - 1 }
  });
  if (windows) folder.limits(windows);
  return folder;
}

function reported(session = 52, weekly = 37) {
  return {
    five_hour: { percentUsed: session, resetsAt: SESSION_RESET, observedAt: '2026-12-25T11:00:00.000Z' },
    seven_day: { percentUsed: weekly, resetsAt: WEEKLY_RESET, observedAt: '2026-12-25T11:00:00.000Z' }
  };
}

// Any login read, request or CLI launch is recorded, then refused.
function watched(folder, now = NOW) {
  const touched = [];
  const refuse = (what) => async (...args) => {
    touched.push([what, String(args[0])]);
    throw Object.assign(new Error(what), { status: 'unavailable' });
  };
  return {
    touched,
    env: { CLAUDE_CONFIG_DIR: folder.dir },
    now: () => now,
    readFile: (file, encoding) => (file.endsWith('.credentials.json')
      ? refuse('login')(file) : fs.promises.readFile(file, encoding)),
    stat: refuse('login'),
    requestJson: refuse('request'),
    fetchJson: refuse('request'),
    execFile: refuse('cli'),
    spawn: refuse('cli')
  };
}

function percentages(row) {
  return row.windows.map((window) => [window.kind, window.usedPercent, window.resetsAt]);
}

test('limits reported by Claude Code need no login, request or CLI', async (t) => {
  const folder = claudeFolder(t, reported());
  const login = fs.readFileSync(path.join(folder.dir, '.credentials.json'), 'utf8');
  const deps = watched(folder);

  const row = await fetchClaudeLimits({}, deps);

  assert.equal(row.status, 'ok');
  assert.equal(row.source, 'local');
  assert.deepEqual(percentages(row), [['session', 52, SESSION_RESET], ['weekly', 37, WEEKLY_RESET]]);
  assert.deepEqual(deps.touched, []);
  assert.equal(fs.readFileSync(path.join(folder.dir, '.credentials.json'), 'utf8'), login);
});

test('the row keeps the account key, name and plan an OAuth reading gives', async (t) => {
  const row = await fetchClaudeLimits({}, watched(claudeFolder(t, reported())));

  assert.equal(row.accountKey, hashKey('claude-account', 'account:account-1:organization:organization-1'));
  assert.equal(row.accountEmail, 'person@example.com');
  assert.equal(row.accountName, 'Person');
  assert.equal(row.accountLabel, 'Pro');
});

test('an unchanged percentage counts as checked now, so it does not go stale', async (t) => {
  const folder = claudeFolder(t, reported());
  const later = NOW + 2 * 60 * 60 * 1000;

  const row = await fetchClaudeLimits({}, watched(folder, later));

  assert.equal(row.updatedAt, new Date(later).toISOString());
  assert.equal(row.windows[0].usedPercent, 52);
});

test('a window is empty after its reset while nothing runs', async (t) => {
  const folder = claudeFolder(t, reported());
  const resetMs = Date.parse(SESSION_RESET);
  // One session finished before the reset; the other only opened after it.
  folder.write('sessions/101.json', { pid: 101, status: 'idle', startedAt: resetMs - DAY_MS, statusUpdatedAt: resetMs - 1000 });
  folder.write('sessions/102.json', { pid: 102, status: 'idle', startedAt: resetMs + 30_000, statusUpdatedAt: resetMs + 30_050 });

  const row = await fetchClaudeLimits({}, watched(folder, AFTER_SESSION_RESET));

  assert.deepEqual(percentages(row), [['session', 0, null], ['weekly', 37, WEEKLY_RESET]]);
});

test('use after a reset that nothing reported is unknown, never zero', async (t) => {
  const resetMs = Date.parse(SESSION_RESET);
  const ran = claudeFolder(t, reported());
  ran.write('sessions/101.json', { pid: 101, status: 'idle', startedAt: resetMs - DAY_MS, statusUpdatedAt: resetMs + 20_000 });
  const running = claudeFolder(t, reported());
  running.write(`sessions/${process.pid}.json`, {
    pid: process.pid, status: 'busy', startedAt: resetMs - DAY_MS, statusUpdatedAt: resetMs - 60_000
  });

  for (const folder of [ran, running]) {
    const deps = watched(folder, AFTER_SESSION_RESET);
    await assert.rejects(fetchClaudeLimits({}, deps), { status: 'unavailable' });
    assert.deepEqual(deps.touched, []);
  }
});

test('a damaged or empty file is unavailable and never falls back to the login', async (t) => {
  const damaged = claudeFolder(t);
  damaged.write('token-monitor/claude-limits.json', '{"version":1,"win');
  const empty = claudeFolder(t, {});

  for (const folder of [damaged, empty]) {
    const deps = watched(folder);
    await assert.rejects(fetchClaudeLimits({}, deps), { status: 'unavailable' });
    assert.deepEqual(deps.touched, []);
  }
});

test('a file caught halfway through a write is read again', async (t) => {
  const folder = claudeFolder(t);
  folder.write('token-monitor/claude-limits.json', '{"version":1,"win');
  setTimeout(() => folder.limits(reported(61, 40)), 60);

  const row = await fetchClaudeLimits({}, watched(folder));

  assert.equal(row.windows[0].usedPercent, 61);
});

test('a reading without a known account is not published under a new one', async (t) => {
  const folder = claudeFolder(t, reported());
  folder.write('.claude.json', {});

  await assert.rejects(fetchClaudeLimits({}, watched(folder)), { code: 'CLAUDE_IDENTITY_UNAVAILABLE' });
});

test('a token set in the environment still chooses the account', async (t) => {
  const deps = watched(claudeFolder(t, reported()));
  deps.env.CLAUDE_CODE_OAUTH_TOKEN = 'chosen-token';
  deps.fetch = async (url) => {
    deps.touched.push(['request', String(url)]);
    return new Response('{}', { status: 500 });
  };

  await assert.rejects(fetchClaudeLimits({ claudeCliFallbackEnabled: false }, deps));

  assert.ok(deps.touched.some(([what]) => what === 'request'));
});

test('without the local file the login is still used', async (t) => {
  const deps = watched(claudeFolder(t));

  await assert.rejects(fetchClaudeLimits({ claudeCliFallbackEnabled: false }, deps));

  assert.ok(deps.touched.some(([what]) => what === 'login'));
});

test('a local reading replaces the earlier OAuth row instead of adding another', async (t) => {
  const accountKey = hashKey('claude-account', 'account:account-1:organization:organization-1');
  const previous = { provider: 'claude', accountKey, source: 'oauth', status: 'unauthorized', windows: [] };

  const rows = await fetchClaudeAccountsLimits(
    { previousLimits: { providers: [previous] } },
    watched(claudeFolder(t, reported()))
  );

  assert.deepEqual(rows.map((row) => [row.accountKey, row.source, row.status]), [[accountKey, 'local', 'ok']]);
});
