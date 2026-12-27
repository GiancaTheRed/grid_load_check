import * as d3 from 'd3'
import { useMemo, useState } from 'react'
import { useWidth } from '../hooks/useWidth'
import { deviation, STEP_MS } from '../lib/checks'
import { formatDate, formatSigned, localDayHour } from '../lib/format'
import type { Point, Range } from '../lib/types'

interface Cell { day: string; hour: number; t: number; value: number | null }

const M = { top: 4, right: 36, bottom: 22, left: 44 }
const ROW = 9
const HEIGHT = M.top + 24 * ROW + M.bottom
/** Deviations beyond this share the strongest colour. */
const FULL_SCALE = 0.15

function fill(v: number): string {
  const strength = Math.min(1, Math.abs(v) / FULL_SCALE) * 100
  return `color-mix(in oklab, var(${v > 0 ? '--above' : '--below'}) ${strength.toFixed(0)}%, var(--neutral))`
}

export function Heatmap({ points, range, onRange }: { points: Point[]; range: Range; onRange: (r: Range) => void }) {
  const [ref, width] = useWidth<HTMLDivElement>()
  const [active, setActive] = useState<Cell | null>(null)

  const { days, cells } = useMemo(() => {
    const byHour = new Map<string, Cell & { values: number[] }>()
    const bounds = new Map<string, Range>()
    for (const p of points) {
      const { day, hour } = localDayHour(p.t)
      const key = `${day}-${hour}`
      const cell = byHour.get(key) ?? { day, hour, t: p.t, value: null, values: [] }
      const d = deviation(p)
      if (d != null) cell.values.push(d)
      byHour.set(key, cell)
      const end = p.t + STEP_MS
      bounds.set(day, [bounds.get(day)?.[0] ?? p.t, end])
    }
    const cells: Cell[] = [...byHour.values()].map(({ values, ...c }) => ({ ...c, value: d3.mean(values) ?? null }))
    return { days: bounds, cells }
  }, [points])

  const keys = [...days.keys()]
  const x = d3.scaleBand().domain(keys).range([M.left, Math.max(width - M.right, M.left + 1)]).paddingInner(0.08)
  const labelEvery = Math.max(1, Math.ceil(56 / Math.max(1, x.step())))

  return (
    <div className="chart" ref={ref}>
      <div className="legend">
        <span>Below forecast</span>
        <span className="ramp" aria-hidden="true" />
        <span>Above forecast (scale up to ±15%)</span>
        <span><i className="swatch empty" />No data</span>
      </div>
      {width > 0 && (
        <svg width={width} height={HEIGHT} role="group" aria-label="Average difference from forecast by day and hour" onPointerLeave={() => setActive(null)}>
          {[0, 6, 12, 18].map((h) => (
            <text key={h} className="axis" x={M.left - 8} y={M.top + h * ROW + ROW / 2} dy="0.32em" textAnchor="end">
              {String(h).padStart(2, '0')}:00
            </text>
          ))}
          {cells.map((c) => (
            <rect
              key={`${c.day}-${c.hour}`} className={c.value == null ? 'cell empty' : 'cell'}
              x={x(c.day)} y={M.top + c.hour * ROW} width={x.bandwidth()} height={ROW - 1}
              style={c.value == null ? undefined : { fill: fill(c.value) }}
            />
          ))}
          {keys.map((day, i) => {
            const r = days.get(day)!
            const open = () => onRange(r)
            const shown = r[0] < range[1] && r[1] > range[0]
            return (
              <g key={day}>
                {i % labelEvery === 0 && (
                  <text className="axis" x={x(day)! + x.bandwidth() / 2} y={HEIGHT - 5} textAnchor="middle">{formatDate(r[0])}</text>
                )}
                <rect
                  className={shown ? 'day' : 'day outside'} role="button" tabIndex={0} aria-label={`Open ${formatDate(r[0])}`}
                  x={x(day)} y={M.top} width={x.step()} height={24 * ROW}
                  onClick={open}
                  onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); open() } }}
                  onPointerMove={(e) => {
                    const hour = Math.floor((d3.pointer(e)[1] - M.top) / ROW)
                    setActive(cells.find((c) => c.day === day && c.hour === hour) ?? null)
                  }}
                />
              </g>
            )
          })}
        </svg>
      )}
      <p className="hint" role="status">
        {active
          ? `${formatDate(active.t)}, ${String(active.hour).padStart(2, '0')}:00 – ${active.value == null ? 'no data' : `${formatSigned(active.value)} against forecast`}`
          : 'Each column is one day. Select a day to open it in the chart.'}
      </p>
    </div>
  )
}
