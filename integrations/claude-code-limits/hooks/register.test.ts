import type { On, SessionMeasureInput, UsageUnit } from 'claude-code'
import { describe, expect, mock, test } from 'claude-code/testing'

const FILE = 'C:/claude/token-monitor/claude-limits.json'
const NOW = Date.parse('2026-12-25T12:00:00.000Z')
const SESSION_RESET = '2026-12-25T15:00:00.000Z'
const WEEKLY_RESET = '2026-12-30T07:00:00.000Z'

type Disk = Map<string, { text: string; version: number }>

// The engine hands paths over in the platform's own spelling.
const named = (path: string) => path.replaceAll('\\', '/')

// The engine beneath the plugin: files with its conditional writes, and the measurement.
function disk(on: On, beforeWrite: (files: Disk) => void = () => {}) {
  const files: Disk = new Map()
  on('session.measure', (_, e) => ({ changed: e.changed }))
  on('fs.stat', (_, e) => {
    const file = files.get(named(e.path))
    if (!file) return { deny: 'fs.stat failed: ENOENT' }
    return { value: { kind: 'file', size: file.text.length, mtimeMs: 0, isLink: false, version: file.version } }
  })
  on('fs.read', (_, e) => ({ value: files.get(named(e.path))?.text ?? '' }))
  on('fs.write', (_, e) => {
    beforeWrite(files)
    const version = files.get(named(e.path))?.version ?? 0
    if (e.ifVersion !== version) return { value: { isSet: false, version } }
    files.set(named(e.path), { text: e.text, version: version + 1 })
    return { value: { isSet: true, version: version + 1 } }
  })
  return files
}

function saved(windows: Record<string, unknown>) {
  return { text: JSON.stringify({ version: 1, windows }), version: 1 }
}

function reading(session: number, weekly: number, changed: UsageUnit[] = ['context', 'rateLimits', 'cost']): SessionMeasureInput {
  return {
    context: { window: 200_000 },
    rateLimits: [
      { kind: 'five_hour', percentUsed: session, resetsAt: SESSION_RESET },
      { kind: 'seven_day', percentUsed: weekly, resetsAt: WEEKLY_RESET },
    ],
    changed,
  }
}

function percentages(files: Disk) {
  const { windows } = JSON.parse(files.get(FILE)?.text ?? '{"windows":{}}')
  return [windows.five_hour?.percentUsed, windows.seven_day?.percentUsed]
}

describe('saved limits', () => {
  test('an answer saves both windows with their reset and observation times', async ($, on) => {
    mock.env(on, { CLAUDE_CONFIG_DIR: 'C:/claude' })
    mock.clock(on, { now: NOW })
    const files = disk(on)

    await $.session.measure(reading(52.5, 37))

    expect(JSON.parse(files.get(FILE)?.text ?? '')).toEqual({
      version: 1,
      windows: {
        five_hour: { percentUsed: 52.5, resetsAt: SESSION_RESET, observedAt: '2026-12-25T12:00:00.000Z' },
        seven_day: { percentUsed: 37, resetsAt: WEEKLY_RESET, observedAt: '2026-12-25T12:00:00.000Z' },
      },
    })
  })

  test('without a configured folder the file goes under the home folder', async ($, on) => {
    mock.env(on, { USERPROFILE: 'C:/Users/me' })
    mock.clock(on, { now: NOW })
    const files = disk(on)

    await $.session.measure(reading(1, 2))

    expect([...files.keys()]).toEqual(['C:/Users/me/.claude/token-monitor/claude-limits.json'])
  })

  test('an idle session never lowers a newer percentage', async ($, on) => {
    mock.env(on, { CLAUDE_CONFIG_DIR: 'C:/claude' })
    mock.clock(on, { now: NOW })
    const files = disk(on)

    await $.session.measure(reading(60, 40))
    await $.session.measure(reading(20, 41, ['rateLimits']))

    expect(percentages(files)).toEqual([60, 41])
  })

  test('an answer may lower a percentage, as when the plan changes', async ($, on) => {
    mock.env(on, { CLAUDE_CONFIG_DIR: 'C:/claude' })
    mock.clock(on, { now: NOW })
    const files = disk(on)

    await $.session.measure(reading(60, 40))
    await $.session.measure(reading(12, 8))

    expect(percentages(files)).toEqual([12, 8])
  })

  test('a window that already reset is ignored and the next one replaces it', async ($, on) => {
    mock.env(on, { CLAUDE_CONFIG_DIR: 'C:/claude' })
    const clock = mock.clock(on, { now: NOW })
    const files = disk(on)

    await $.session.measure(reading(90, 40))
    await clock.set(Date.parse(SESSION_RESET))
    await $.session.measure(reading(95, 42))
    expect(percentages(files)).toEqual([90, 42])

    await $.session.measure({
      ...reading(0, 0, ['rateLimits']),
      rateLimits: [{ kind: 'five_hour', percentUsed: 1, resetsAt: '2026-12-25T20:00:00.000Z' }],
    })
    expect(percentages(files)).toEqual([1, 42])
  })

  test('nothing is written without a plan limit', async ($, on) => {
    mock.env(on, { CLAUDE_CONFIG_DIR: 'C:/claude' })
    mock.clock(on, { now: NOW })
    const files = disk(on)

    await $.session.measure({ ...reading(0, 0), rateLimits: [] })
    await $.session.measure({
      ...reading(0, 0),
      rateLimits: [
        { kind: 'spend_limit', percentUsed: 80, resetsAt: WEEKLY_RESET },
        { kind: 'five_hour', percentUsed: 80 },
      ],
    })

    expect(files.size).toBe(0)
  })

  test('a write from another session in between is kept', async ($, on) => {
    mock.env(on, { CLAUDE_CONFIG_DIR: 'C:/claude' })
    mock.clock(on, { now: NOW })
    let isFirst = true
    const files = disk(on, current => {
      if (!isFirst) return
      isFirst = false
      current.set(FILE, saved({
        five_hour: { percentUsed: 70, resetsAt: SESSION_RESET, observedAt: '2026-12-25T12:00:00.000Z' },
      }))
    })

    await $.session.measure(reading(65, 40, ['rateLimits']))

    expect(percentages(files)).toEqual([70, 40])
  })

  test('a damaged file is replaced and a failing disk never stops the session', async ($, on) => {
    mock.env(on, { CLAUDE_CONFIG_DIR: 'C:/claude' })
    mock.clock(on, { now: NOW })
    let isBroken = false
    const files = disk(on, () => {
      if (isBroken) throw new Error('fs.write failed: EBUSY')
    })
    files.set(FILE, { text: '{"version":1,"win', version: 1 })

    await $.session.measure(reading(10, 20))
    expect(percentages(files)).toEqual([10, 20])

    isBroken = true
    const result = await $.session.measure(reading(11, 21))
    expect(result).toEqual({ changed: ['context', 'rateLimits', 'cost'] })
    expect(percentages(files)).toEqual([10, 20])
  })
})
