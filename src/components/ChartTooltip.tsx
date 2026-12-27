import { deviation } from '../lib/checks'
import { formatDateTime, formatGW, formatSigned, RULES } from '../lib/format'
import type { Issue, Point } from '../lib/types'

interface Props {
  point: Point
  issue: Issue | undefined
  x: number
  chartWidth: number
}

export function ChartTooltip({ point, issue, x, chartWidth }: Props) {
  const d = deviation(point)
  const value = (mw: number | null) => <b>{mw == null ? 'missing' : formatGW(mw)}</b>
  return (
    <div className="tooltip" role="status" style={x > chartWidth / 2 ? { right: chartWidth - x + 12 } : { left: x + 12 }}>
      <div className="muted">{formatDateTime(point.t)}</div>
      <div><i className="key load" />{value(point.load)} load</div>
      <div><i className="key forecast" />{value(point.forecast)} forecast</div>
      {d != null && <div><b>{formatSigned(d)}</b> against forecast</div>}
      {issue && <div>{RULES[issue.rule].icon} {RULES[issue.rule].label}</div>}
    </div>
  )
}
