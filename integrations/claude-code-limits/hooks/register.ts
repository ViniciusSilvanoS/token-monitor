import type { EngineInterface, Register, SessionMeasureInput } from 'claude-code'

type SavedWindow = { percentUsed: number; resetsAt: string; observedAt: string }
type SavedWindows = Record<string, SavedWindow | undefined>

const WINDOW_KINDS = ['five_hour', 'seven_day']
const SAME_RESET_MS = 60_000
const WRITE_ATTEMPTS = 5

export const register: Register = on => {
  on('session.measure', async ($, e, next) => {
    const result = await next(e)
    // Best effort: the next answer carries the limits again.
    await save($, e).catch(() => undefined)
    return result
  })
}

// Token Monitor reads this file in src/shared/providers/claude/localLimits.js.
// It holds percentages and times only, never an account, prompt or credential.
async function save($: EngineInterface, e: SessionMeasureInput) {
  const folder = await configFolder($)
  if (!folder || e.rateLimits.length === 0) return
  const file = `${folder}/token-monitor/claude-limits.json`
  const now = await $.clock.now()
  // Every session shares the file, so merge again when another one wrote first.
  for (let attempt = 0; attempt < WRITE_ATTEMPTS; attempt += 1) {
    const version = await $.fs.stat(file).then(stat => stat.version ?? 0, () => 0)
    const saved = version ? parse(await $.fs.read(file)) : {}
    const windows = merge(saved, e, now)
    if (!windows) return
    const text = JSON.stringify({ version: 1, windows })
    if ((await $.fs.write(file, text, { ifVersion: version })).isSet) return
  }
}

function merge(saved: SavedWindows, e: SessionMeasureInput, now: number) {
  // An answer also moves the cost or the context. When only a limit moved, the
  // session may be idle and holding old figures, which must not lower newer ones.
  const isAnswer = e.changed.some(unit => unit !== 'rateLimits')
  const observedAt = new Date(now).toISOString()
  const updates: SavedWindows = {}
  for (const { kind, percentUsed, resetsAt = '' } of e.rateLimits) {
    const resetsMs = Date.parse(resetsAt)
    if (!WINDOW_KINDS.includes(kind) || !Number.isFinite(percentUsed) || !(resetsMs > now)) continue
    const previous = saved[kind]
    const isSameWindow = previous !== undefined
      && Math.abs(Date.parse(previous.resetsAt) - resetsMs) < SAME_RESET_MS
    if (isSameWindow && !isAnswer && previous.percentUsed >= percentUsed) continue
    updates[kind] = { percentUsed, resetsAt, observedAt }
  }
  return Object.keys(updates).length > 0 ? { ...saved, ...updates } : undefined
}

function parse(text: string): SavedWindows {
  try {
    const windows = JSON.parse(text)?.windows
    return windows && typeof windows === 'object' ? windows : {}
  } catch {
    return {}
  }
}

// The same folder resolveClaudeConfigDir() picks in Token Monitor.
async function configFolder($: EngineInterface) {
  const configured = (await $.env.get('CLAUDE_CONFIG_DIR'))?.trim()
  if (configured) return configured
  const home = (await $.env.get('USERPROFILE')) || (await $.env.get('HOME'))
  return home && `${home}/.claude`
}
