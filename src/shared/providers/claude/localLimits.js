// @ts-check
'use strict';

// Claude Code receives the plan limits with each answer. The mod in
// integrations/claude-code-limits saves the percentages to a local file, so
// this reading needs no login, credential or request.

const fs = require('node:fs');
const path = require('node:path');
const { setTimeout: delay } = require('node:timers/promises');
const { errorWithStatus } = require('../../limits/providerHelpers');

const READ_ATTEMPTS = 4;
const READ_RETRY_MS = 50;
const WINDOW_KINDS = ['five_hour', 'seven_day'];
// A session records a status as it opens. Only a later change means it ran.
const OPENING_MS = 5000;

/** @typedef {{ readFile?: (file: string, encoding: "utf8") => Promise<string> }} FileDeps */

/** @param {string} file @param {FileDeps} deps */
async function readJson(file, deps) {
  const readFile = deps.readFile || fs.promises.readFile;
  // These files are rewritten in place, so a read can land halfway through.
  for (let attempt = 1; ; attempt += 1) {
    try {
      return JSON.parse(await readFile(file, 'utf8'));
    } catch (error) {
      if (/** @type {NodeJS.ErrnoException} */ (error).code === 'ENOENT') return null;
      if (attempt === READ_ATTEMPTS) throw errorWithStatus('unavailable', `Could not read ${path.basename(file)}`);
      await delay(READ_RETRY_MS);
    }
  }
}

// Claude Code keeps the account's profile apart from its credentials: in the
// configured folder, or in the home folder when none is configured.
/** @param {string} configDir @param {FileDeps} deps */
async function readAccount(configDir, deps) {
  for (const dir of [configDir, path.dirname(configDir)]) {
    const account = (await readJson(path.join(dir, '.claude.json'), deps))?.oauthAccount;
    if (account?.accountUuid) return account;
  }
  return null;
}

/** @param {number} pid */
function isRunning(pid) {
  try {
    return process.kill(pid, 0);
  } catch (error) {
    return /** @type {NodeJS.ErrnoException} */ (error).code === 'EPERM';
  }
}

/** @param {string} configDir @param {number} since @param {FileDeps} deps */
async function hasSessionRunSince(configDir, since, deps) {
  const dir = path.join(configDir, 'sessions');
  const names = await fs.promises.readdir(dir).catch(() => []);
  for (const name of names.filter((entry) => /^[1-9]\d*\.json$/.test(entry))) {
    const session = await readJson(path.join(dir, name), deps).catch(() => null);
    if (session?.status === 'busy' && isRunning(session.pid)) return true;
    if (session?.statusUpdatedAt > since && session.statusUpdatedAt - session.startedAt > OPENING_MS) return true;
  }
  return false;
}

/**
 * The saved limits in the shape of the OAuth usage response, with the account
 * they belong to. Null when nothing reports to this folder.
 * @param {string} configDir
 * @param {number} now
 * @param {FileDeps} [deps]
 */
async function readClaudeLocalLimits(configDir, now, deps = {}) {
  const saved = await readJson(path.join(configDir, 'token-monitor', 'claude-limits.json'), deps);
  if (saved?.version !== 1) return null;
  /** @type {Record<string, { utilization: number, resets_at: string | null }>} */
  const usage = {};
  /** @type {number[]} */
  const pastResets = [];
  for (const kind of WINDOW_KINDS) {
    const { percentUsed, resetsAt } = saved.windows?.[kind] || {};
    const resetsMs = Date.parse(resetsAt);
    if (!Number.isFinite(percentUsed) || !Number.isFinite(resetsMs)) continue;
    if (resetsMs > now) {
      usage[kind] = { utilization: percentUsed, resets_at: resetsAt };
    } else {
      usage[kind] = { utilization: 0, resets_at: null };
      pastResets.push(resetsMs);
    }
  }
  if (Object.keys(usage).length === 0) throw errorWithStatus('unavailable', 'Claude Code saved no plan limits');
  // A window is empty after its reset only while nothing runs. If a session
  // without the mod ran since, the new percentage is unknown rather than zero.
  if (pastResets.length > 0 && await hasSessionRunSince(configDir, Math.min(...pastResets), deps)) {
    throw errorWithStatus('unavailable', 'Claude Code has not reported its limits since they reset');
  }
  return { usage, account: await readAccount(configDir, deps) };
}

module.exports = { readClaudeLocalLimits };
