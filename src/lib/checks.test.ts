import { describe, expect, it } from 'vitest'
import de from '../../public/data/de.json'
import es from '../../public/data/es.json'
import fr from '../../public/data/fr.json'
import itData from '../../public/data/it.json'
import { runChecks, STEP_MS } from './checks'
import { toPoints } from './data'
import { issuesToCsv } from './exportCsv'
import { countDetected, INJECTED, injectErrors } from './simulate'
import { summarize } from './stats'
import type { Point, Snapshot } from './types'

const series = (loads: (number | null)[], forecast = 1000): Point[] =>
  loads.map((load, i) => ({ t: i * STEP_MS, load, forecast }))
/** Slightly varying values, so they never look like a flatline. */
const normal = (n: number) => Array.from({ length: n }, (_, i) => 1000 + (i % 3))

describe('runChecks', () => {
  it('reports nothing on a clean series', () => {
    expect(runChecks(series(normal(50)), 0.08)).toEqual([])
  })

  it('groups consecutive missing readings', () => {
    const loads: (number | null)[] = normal(20)
    loads[5] = loads[6] = loads[7] = null
    expect(runChecks(series(loads), 0.08)).toMatchObject([{ rule: 'missing', from: 5, to: 7 }])
  })

  it('reports an isolated spike once, not its neighbours', () => {
    const loads = normal(20)
    loads[10] = 1700
    expect(runChecks(series(loads), 0.08)).toMatchObject([{ rule: 'spike', from: 10, to: 10 }])
  })

  it('needs four equal readings for a flatline', () => {
    const three = normal(20)
    three.splice(8, 3, 1010, 1010, 1010)
    expect(runChecks(series(three), 0.08)).toEqual([])
    const four = normal(20)
    four.splice(8, 4, 1010, 1010, 1010, 1010)
    expect(runChecks(series(four), 0.08)).toMatchObject([{ rule: 'flatline', from: 8, to: 11 }])
  })

  it('applies the deviation limit to misses lasting an hour', () => {
    const loads = normal(20).map((v, i) => (i >= 8 && i < 12 ? v * 1.1 : v))
    expect(runChecks(series(loads), 0.08)).toMatchObject([{ rule: 'deviation', from: 8, to: 11 }])
    expect(runChecks(series(loads), 0.12)).toEqual([])
  })
})

describe.each([itData, de, fr, es])('snapshot $country', (raw) => {
  const points = toPoints(raw as Snapshot)

  it('is a regular 15-minute series', () => {
    expect(points.length).toBeGreaterThan(35 * 96)
    expect(points.slice(1).every((p, i) => p.t - points[i]!.t === STEP_MS)).toBe(true)
  })

  it('has every injected error detected', () => {
    expect(countDetected(runChecks(injectErrors(points), 0.08))).toBe(INJECTED.length)
  })
})

describe('summarize', () => {
  const points = series([1000, 1100, null, 1000])
  const issues = runChecks(points, 0.08)

  it('turns 15-minute power into energy and leaves out missing readings', () => {
    const s = summarize(points, issues, [0, 4 * STEP_MS])
    expect(s.energyGWh).toBeCloseTo(0.775)
    expect(s).toMatchObject({ peak: { t: STEP_MS, load: 1100 }, discarded: 1, validShare: 0.75 })
  })

  it('only counts the chosen period', () => {
    expect(summarize(points, issues, [0, STEP_MS]).energyGWh).toBeCloseTo(0.25)
  })
})

describe('issuesToCsv', () => {
  it('writes one quoted row per issue with its review', () => {
    const issues = runChecks(series([1000, null, 1001]), 0.08)
    const [header, row, ...rest] = issuesToCsv(issues, { [issues[0]!.id]: 'confirmed' }, 'it', true).split('\n')
    expect(header).toContain('"check"')
    expect(row).toBe('"it","simulated","Missing data","1970-01-01T00:15:00.000Z","1970-01-01T00:30:00.000Z","1 reading missing","Confirmed"')
    expect(rest).toEqual([])
  })
})
