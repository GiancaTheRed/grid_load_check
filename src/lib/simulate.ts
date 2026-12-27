import type { Issue, Point, Rule } from './types'

export interface InjectedError {
  expected: Rule
  from: number
  to: number
}

const DAY = 96 // 15-minute points per day

/**
 * Fixed positions rather than random ones, so a demo can be repeated exactly.
 * They need at least 35 days of data.
 */
export const INJECTED: InjectedError[] = [
  { expected: 'missing', from: 8 * DAY + 40, to: 8 * DAY + 51 },
  { expected: 'spike', from: 15 * DAY + 60, to: 15 * DAY + 60 },
  { expected: 'flatline', from: 22 * DAY + 24, to: 22 * DAY + 39 },
  { expected: 'deviation', from: 30 * DAY + 32, to: 30 * DAY + 55 },
  { expected: 'spike', from: 34 * DAY + 20, to: 34 * DAY + 20 },
]

/** Returns a copy of the series with known errors in it. */
export function injectErrors(points: Point[]): Point[] {
  const out = points.map((p) => ({ ...p }))
  INJECTED.forEach(({ expected, from, to }, k) => {
    const frozen = points[from]?.load ?? null
    for (let i = from; i <= to; i++) {
      const p = out[i]
      if (!p || p.load == null) continue
      const { load } = p
      if (expected === 'missing') p.load = null
      if (expected === 'spike') p.load = load * (k % 2 ? 1.6 : 0.4)
      if (expected === 'flatline') p.load = frozen
      // A mis-calibrated meter: the shape is right, the level is not.
      if (expected === 'deviation') p.load = load * 1.25
    }
  })
  return out
}

export function countDetected(issues: Issue[]): number {
  return INJECTED.filter((e) =>
    issues.some((i) => i.rule === e.expected && i.from <= e.to && i.to >= e.from),
  ).length
}
