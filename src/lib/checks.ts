import type { Issue, Point, Rule } from './types'

export const STEP_MS = 15 * 60 * 1000
/** Distance from the median of the neighbouring points that counts as a spike. */
export const SPIKE_LIMIT = 0.15
/** A real grid load practically never repeats the same value for an hour. */
export const FLATLINE_MIN_POINTS = 4
/** Short forecast misses are normal, so only report those lasting an hour. */
export const DEVIATION_MIN_POINTS = 4

const percent = (v: number) => `${(v * 100).toFixed(1)}%`

function median(values: number[]): number {
  const s = [...values].sort((a, b) => a - b)
  const mid = s.length >> 1
  return s.length % 2 ? s[mid]! : (s[mid - 1]! + s[mid]!) / 2
}

/** Signed relative difference between actual load and forecast. */
export function deviation(p: Point): number | null {
  return p.load == null || !p.forecast ? null : (p.load - p.forecast) / p.forecast
}

/** Returns [from, to] for each run of consecutive indexes matching the test. */
function runs(length: number, test: (i: number) => boolean): [number, number][] {
  const out: [number, number][] = []
  let from = -1
  for (let i = 0; i <= length; i++) {
    const hit = i < length && test(i)
    if (hit && from < 0) from = i
    if (!hit && from >= 0) {
      out.push([from, i - 1])
      from = -1
    }
  }
  return out
}

/**
 * Runs every check. Each point belongs to one issue at most: hard data errors
 * (missing, spike, flatline) win over a deviation from the forecast, because
 * comparing a broken reading with the forecast says nothing about consumption.
 */
export function runChecks(points: Point[], deviationLimit: number): Issue[] {
  const n = points.length
  const taken = new Set<number>()
  const issues: Issue[] = []

  const add = (rule: Rule, from: number, to: number, detail: string) => {
    for (let i = from; i <= to; i++) taken.add(i)
    const start = points[from]!.t
    issues.push({ id: `${rule}-${start}`, rule, from, to, start, end: points[to]!.t + STEP_MS, detail })
  }

  for (const [from, to] of runs(n, (i) => points[i]!.load == null)) {
    add('missing', from, to, to === from ? '1 reading missing' : `${to - from + 1} readings missing`)
  }

  const spikeSize = (i: number): number => {
    const load = points[i]!.load
    if (load == null) return 0
    const near = [i - 2, i - 1, i + 1, i + 2]
      .map((k) => points[k]?.load)
      .filter((v): v is number => v != null)
    if (near.length < 3) return 0
    const m = median(near)
    return m > 0 ? (load - m) / m : 0
  }
  for (const [from, to] of runs(n, (i) => Math.abs(spikeSize(i)) > SPIKE_LIMIT)) {
    const size = spikeSize(from)
    add('spike', from, to, `${size > 0 ? '+' : '−'}${percent(Math.abs(size))} against neighbouring readings`)
  }

  let runStart = 0
  for (let i = 1; i <= n; i++) {
    const first = points[runStart]!.load
    if (i < n && first != null && points[i]!.load === first) continue
    if (first != null && i - runStart >= FLATLINE_MIN_POINTS) {
      add('flatline', runStart, i - 1, `Same value for ${i - runStart} readings`)
    }
    runStart = i
  }

  const deviates = (i: number) =>
    !taken.has(i) && Math.abs(deviation(points[i]!) ?? 0) > deviationLimit
  for (const [from, to] of runs(n, deviates)) {
    if (to - from + 1 < DEVIATION_MIN_POINTS) continue
    let worst = 0
    for (let i = from; i <= to; i++) {
      const d = deviation(points[i]!)!
      if (Math.abs(d) > Math.abs(worst)) worst = d
    }
    add('deviation', from, to, `Up to ${worst > 0 ? '+' : '−'}${percent(Math.abs(worst))} against forecast`)
  }

  return issues.sort((a, b) => a.start - b.start)
}
