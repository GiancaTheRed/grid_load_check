import * as d3 from 'd3'
import { useEffect, useMemo, useState } from 'react'
import { useTween } from '../hooks/useTween'
import { useWidth } from '../hooks/useWidth'
import { formatDate, formatDayTime, formatNumber, RULES } from '../lib/format'
import type { Issue, Point, Range } from '../lib/types'
import { ChartTooltip } from './ChartTooltip'
import { PeriodBrush } from './PeriodBrush'

interface Props {
  points: Point[]
  issues: Issue[]
  range: Range
  extent: Range
  selectedId: string | null
  onRange: (range: Range) => void
}

/** Everything that moves when the data or the period changes. */
interface Frame { points: Point[]; x: Range; y: Range }

const HEIGHT = 300
const M = { top: 22, right: 36, bottom: 26, left: 44 }
const LONG_RANGE = 4 * 24 * 3600 * 1000
/** Room each axis label needs, in pixels. */
const DATE_WIDTH = 56
const DATE_TIME_WIDTH = 104

const bisect = d3.bisector((p: Point) => p.t)
const mix = (a: number | null, b: number | null, k: number) => (a == null || b == null ? b : a + (b - a) * k)

function mixPoints(from: Point[], to: Point[]): (k: number) => Point[] {
  // Readings can only be matched one to one when both series cover the same period.
  if (from === to || from.length !== to.length || from[0]?.t !== to[0]?.t) return () => to
  return (k) => to.map((p, i) => ({
    t: p.t,
    load: mix(from[i]!.load, p.load, k),
    forecast: mix(from[i]!.forecast, p.forecast, k),
  }))
}

function mixFrames(from: Frame, to: Frame): (k: number) => Frame {
  const points = mixPoints(from.points, to.points)
  const x = d3.interpolateArray(from.x, to.x)
  const y = d3.interpolateArray(from.y, to.y)
  // d3 reuses its output array, so copy it for each frame.
  return (k) => ({ points: points(k), x: [...x(k)] as Range, y: [...y(k)] as Range })
}

export function LoadChart({ points, issues, range, extent, selectedId, onRange }: Props) {
  const [ref, width] = useWidth<HTMLDivElement>()
  const [hover, setHover] = useState<number | null>(null)
  const right = Math.max(width - M.right, M.left + 1)

  const visible = useMemo(() => points.filter((p) => p.t >= range[0] && p.t < range[1]), [points, range])
  const target = useMemo<Frame>(() => {
    const values = visible.flatMap((p) => [p.load, p.forecast]).filter((v): v is number => v != null)
    const [lo = 0, hi = 1] = d3.extent(values)
    return { points, x: range, y: d3.scaleLinear().domain([lo, hi]).nice(5).domain() as Range }
  }, [points, visible, range])
  const frame = useTween(target, mixFrames)

  // A touch leaves the readout open, so close it when the period changes.
  useEffect(() => setHover(null), [range])

  const { x, y, load, forecast } = useMemo(() => {
    const x = d3.scaleTime().domain(frame.x).range([M.left, right])
    const y = d3.scaleLinear().domain(frame.y).range([HEIGHT - M.bottom, M.top])
    // One extra point on each side lets the lines run up to the edges.
    const drawn = frame.points.slice(
      Math.max(0, bisect.left(frame.points, frame.x[0]) - 1),
      bisect.right(frame.points, frame.x[1]) + 1,
    )
    const line = (key: 'load' | 'forecast') =>
      d3.line<Point>().defined((p) => p[key] != null).x((p) => x(p.t)).y((p) => y(p[key]!))(drawn) ?? ''
    return { x, y, load: line('load'), forecast: line('forecast') }
  }, [frame, right])

  const active = hover == null ? undefined : visible[Math.min(hover, visible.length - 1)]
  const activeIssue = active && issues.find((i) => active.t >= i.start && active.t < i.end)

  const move = (event: React.PointerEvent<SVGSVGElement>) => {
    if (visible.length) setHover(bisect.center(visible, x.invert(d3.pointer(event)[0]).getTime()))
  }
  const onKey = (event: React.KeyboardEvent) => {
    const step = { ArrowLeft: -1, ArrowRight: 1 }[event.key]
    if (!step || !visible.length) return
    event.preventDefault()
    setHover((h) => Math.max(0, Math.min(visible.length - 1, (h ?? 0) + step)))
  }

  const long = frame.x[1] - frame.x[0] > LONG_RANGE
  const allTicks = x.ticks(Math.max(4, Math.floor(width / (long ? 80 : 130))))
  const spacing = allTicks.length > 1 ? x(allTicks[1]!) - x(allTicks[0]!) : Infinity
  const labelEvery = Math.max(1, Math.ceil((long ? DATE_WIDTH : DATE_TIME_WIDTH) / spacing))
  const ticks = allTicks.filter((_, i) => i % labelEvery === 0)

  return (
    <div className="chart" ref={ref}>
      <div className="legend">
        <span><i className="key load" />Actual load</span>
        <span><i className="key forecast" />Day-ahead forecast</span>
        <span><i className="swatch critical" />Possible data error</span>
        <span><i className="swatch warning" />Off forecast</span>
      </div>
      {width > 0 && (
        <>
          <svg
            width={width} height={HEIGHT} tabIndex={0} role="img"
            aria-label="Actual load and forecast in GW. Use the arrow keys to read the values."
            className="plot" onPointerDown={move} onPointerMove={move}
            onPointerLeave={(e) => { if (e.pointerType === 'mouse') setHover(null) }}
            onKeyDown={onKey} onBlur={() => setHover(null)}
          >
            <defs><clipPath id="plot"><rect x={M.left} y={0} width={right - M.left} height={HEIGHT} /></clipPath></defs>
            <text className="axis" x={0} y={10}>GW</text>
            {y.ticks(5).map((v) => (
              <g key={v}>
                <line className="grid" x1={M.left} x2={right} y1={y(v)} y2={y(v)} />
                <text className="axis" x={M.left - 8} y={y(v)} dy="0.32em" textAnchor="end">{formatNumber(v / 1000, v % 1000 ? 1 : 0)}</text>
              </g>
            ))}
            {ticks.map((t) => (
              <text key={+t} className="axis" x={x(t)} y={HEIGHT - 8} textAnchor="middle">
                {long ? formatDate(+t) : formatDayTime(+t)}
              </text>
            ))}
            <g clipPath="url(#plot)">
              {issues.map((i) => {
                const w = Math.max(3, x(i.end) - x(i.start))
                const { severity, icon } = RULES[i.rule]
                return (
                  <g key={i.id} className={`mark ${severity} ${i.id === selectedId ? 'selected' : ''}`}>
                    <rect x={x(i.start)} y={M.top} width={w} height={HEIGHT - M.top - M.bottom} />
                    {severity === 'critical' && (
                      <text x={x(i.start) + w / 2} y={M.top - 7} textAnchor="middle">{icon}</text>
                    )}
                  </g>
                )
              })}
              <path className="line forecast" d={forecast} />
              <path className="line load" d={load} />
              {active && (
                <>
                  <line className="crosshair" x1={x(active.t)} x2={x(active.t)} y1={M.top} y2={HEIGHT - M.bottom} />
                  {active.forecast != null && <circle className="dot forecast" cx={x(active.t)} cy={y(active.forecast)} r={4} />}
                  {active.load != null && <circle className="dot load" cx={x(active.t)} cy={y(active.load)} r={4} />}
                </>
              )}
            </g>
          </svg>
          <PeriodBrush points={frame.points} range={range} extent={extent} width={width} left={M.left} right={right} onRange={onRange} />
          <p className="hint">Drag across the strip to choose a period.</p>
          {active && <ChartTooltip point={active} issue={activeIssue} x={x(active.t)} chartWidth={width} />}
        </>
      )}
    </div>
  )
}
