import * as d3 from 'd3'
import { useEffect, useMemo, useRef } from 'react'
import { skipMotion, TWEEN_MS } from '../hooks/useTween'
import type { Point, Range } from '../lib/types'

const HEIGHT = 56
const MIN_RANGE = 3 * 3600 * 1000

interface Props {
  points: Point[]
  range: Range
  extent: Range
  width: number
  left: number
  right: number
  onRange: (range: Range) => void
}

/** The strip under the chart: the whole period, with the visible part selected. */
export function PeriodBrush({ points, range, extent, width, left, right, onRange }: Props) {
  const ref = useRef<SVGGElement>(null)
  const drawnAt = useRef<unknown>(null)
  const x = useMemo(() => d3.scaleTime().domain(extent).range([left, right]), [extent, left, right])

  const path = useMemo(() => {
    const [lo = 0, hi = 1] = d3.extent(points, (p) => p.load ?? undefined)
    const y = d3.scaleLinear().domain([lo, hi]).range([HEIGHT - 4, 4])
    return d3.line<Point>().defined((p) => p.load != null).x((p) => x(p.t)).y((p) => y(p.load!))(points) ?? ''
  }, [points, x])

  const brush = useMemo(() => d3.brushX<unknown>().extent([[left, 0], [right, HEIGHT]]), [left, right])

  useEffect(() => {
    const g = d3.select(ref.current!)
    // `sourceEvent` is only set for user gestures, which keeps the
    // programmatic move below from feeding back into the state.
    brush.on('end', (event: d3.D3BrushEvent<unknown>) => {
      if (!event.sourceEvent) return
      const sel = event.selection as Range | null
      if (!sel) return onRange(extent)
      const from = x.invert(sel[0]).getTime()
      const to = x.invert(sel[1]).getTime()
      onRange([from, Math.min(extent[1], Math.max(to, from + MIN_RANGE))])
    })
    g.call(brush)
    return () => { brush.on('end', null) }
  }, [brush, x, extent, onRange])

  useEffect(() => {
    const g = d3.select(ref.current!)
    const target: Range = [x(range[0]), x(range[1])]
    // Only animate a change of period, not the first drawing or a resize.
    if (drawnAt.current === x && !skipMotion()) {
      g.transition().duration(TWEEN_MS).ease(d3.easeCubicInOut).call(brush.move, target)
    } else {
      g.interrupt()
      g.call(brush.move, target)
    }
    drawnAt.current = x
  }, [brush, x, range])

  return (
    <svg width={width} height={HEIGHT} className="overview" aria-hidden="true">
      <path className="line load" d={path} />
      <g ref={ref} />
    </svg>
  )
}
