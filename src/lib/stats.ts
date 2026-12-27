import { deviation } from './checks'
import { RULES } from './format'
import type { Issue, Point, Range } from './types'

export interface Stats {
  energyGWh: number
  peak: { t: number; load: number } | null
  meanError: number | null
  validShare: number | null
  discarded: number
}

/** Totals for a period, leaving out readings that are missing or look broken. */
export function summarize(points: Point[], issues: Issue[], range: Range): Stats {
  const visible = points.filter((p) => p.t >= range[0] && p.t < range[1])
  const broken = issues.filter((i) => RULES[i.rule].severity === 'critical')
  const valid = visible.filter((p) => p.load != null && !broken.some((i) => p.t >= i.start && p.t < i.end))

  let energyGWh = 0
  let peak: Stats['peak'] = null
  let errorSum = 0
  let errorCount = 0
  for (const p of valid) {
    const load = p.load!
    // Each reading is an average power over 15 minutes: MW × 0.25 h = MWh.
    energyGWh += (load * 0.25) / 1000
    if (!peak || load > peak.load) peak = { t: p.t, load }
    const d = deviation(p)
    if (d != null) {
      errorSum += Math.abs(d)
      errorCount++
    }
  }
  return {
    energyGWh,
    peak,
    meanError: errorCount ? errorSum / errorCount : null,
    validShare: visible.length ? valid.length / visible.length : null,
    discarded: visible.length - valid.length,
  }
}
