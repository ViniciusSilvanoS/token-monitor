'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { refreshClaudeCredentials, readClaudeCredentials } = require('../../src/shared/providers/claude/limits');

function setup(t) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'tm-claude-refresh-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  const file = path.join(dir, '.credentials.json');
  const save = (name) => fs.writeFileSync(file, JSON.stringify({
    mcpOAuth: { keep: true }, claudeAiOauth: { accessToken: name + '-access', refreshToken: name + '-refresh', expiresAt: 1 }
  }));
  save('old');
  const spent = [];
  const deps = {
    platform: 'win32', homeDir: dir, env: { CLAUDE_CONFIG_DIR: dir }, sleep: async () => {},
    fetch: async (_url, options) => {
      spent.push(new URLSearchParams(options.body).get('refresh_token'));
      return { ok: true, status: 200, json: async () => ({ access_token: 'new-access', refresh_token: 'new-refresh', expires_in: 3600 }) };
    }
  };
  return { file, save, spent, deps, saved: () => JSON.parse(fs.readFileSync(file, 'utf8')) };
}

const busy = () => Object.assign(new Error('busy'), { code: 'EPERM' });

test('a renewed Claude login is saved once the file stops being busy', async (t) => {
  const { deps, saved } = setup(t);
  let refusals = 3;
  deps.rename = async (from, to) => {
    if (refusals-- > 0) throw busy();
    return fs.promises.rename(from, to);
  };
  await refreshClaudeCredentials(await readClaudeCredentials(deps), deps);
  assert.equal(saved().claudeAiOauth.refreshToken, 'new-refresh');
  assert.deepEqual(saved().mcpOAuth, { keep: true });
});

test('a renewed Claude login that cannot be saved is kept and saved later', async (t) => {
  const { deps, saved, spent } = setup(t);
  deps.rename = async () => { throw busy(); };
  await refreshClaudeCredentials(await readClaudeCredentials(deps), deps);
  assert.equal(saved().claudeAiOauth.refreshToken, 'old-refresh');
  assert.equal((await readClaudeCredentials(deps)).refreshToken, 'new-refresh');
  delete deps.rename;
  assert.equal((await readClaudeCredentials(deps)).accessToken, 'new-access');
  assert.equal(saved().claudeAiOauth.refreshToken, 'new-refresh');
  assert.deepEqual(spent, ['old-refresh']);
});

test('a new sign-in wins over a renewed login that was never saved', async (t) => {
  const { deps, save, saved } = setup(t);
  deps.rename = async () => { throw busy(); };
  await refreshClaudeCredentials(await readClaudeCredentials(deps), deps);
  delete deps.rename;
  save('signed-in');
  assert.equal((await readClaudeCredentials(deps)).refreshToken, 'signed-in-refresh');
  assert.equal(saved().claudeAiOauth.refreshToken, 'signed-in-refresh');
});

test('a login Claude Code already renewed is used instead of the retired one', async (t) => {
  const { deps, save, spent } = setup(t);
  const stale = await readClaudeCredentials(deps);
  save('code');
  assert.equal((await refreshClaudeCredentials(stale, deps)).accessToken, 'code-access');
  assert.deepEqual(spent, []);
});

test('losing the refresh race to Claude Code does not ask for a new sign-in', async (t) => {
  const { deps, save } = setup(t);
  const stale = await readClaudeCredentials(deps);
  deps.fetch = async () => { save('code'); return { ok: false, status: 400 }; };
  assert.equal((await refreshClaudeCredentials(stale, deps)).accessToken, 'code-access');
  save('old');
  deps.fetch = async () => ({ ok: false, status: 400 });
  await assert.rejects(refreshClaudeCredentials(stale, deps), { status: 'unauthorized' });
});
