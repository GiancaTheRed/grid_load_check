import * as d3 from 'd3'
import { useTween } from '../hooks/useTween'

interface Props {
  label: string
  value: number | null
  format: (value: number) => string
  note: string
}

const interpolate = (from: number | null, to: number | null) =>
  from == null || to == null ? () => to : d3.interpolateNumber(from, to)

/** A headline number that counts to its new value. */
export function StatTile({ label, value, format, note }: Props) {
  const shown = useTween(value, interpolate)
  return (
    <div className="card tile">
      <span>{label}</span>
      <strong>{shown == null ? '–' : format(shown)}</strong>
      <small>{note}</small>
    </div>
  )
}
