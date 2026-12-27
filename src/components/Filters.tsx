import { COUNTRIES } from '../lib/data'
import type { CountryCode, Range } from '../lib/types'

const DAY_MS = 24 * 3600 * 1000

interface Props {
  country: CountryCode
  range: Range
  extent: Range
  limit: number
  simulated: boolean
  onCountry: (country: CountryCode) => void
  onRange: (range: Range) => void
  onLimit: (limit: number) => void
  onSimulated: (simulated: boolean) => void
}

export function Filters({ country, range, extent, limit, simulated, onCountry, onRange, onLimit, onSimulated }: Props) {
  const presets: [string, Range][] = [
    ['Last 7 days', [extent[1] - 7 * DAY_MS, extent[1]]],
    ['Last 14 days', [extent[1] - 14 * DAY_MS, extent[1]]],
    ['Full period', extent],
  ]
  return (
    <div className="filters">
      <label>Country
        <select value={country} onChange={(e) => onCountry(e.target.value as CountryCode)}>
          {Object.entries(COUNTRIES).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
        </select>
      </label>
      <div className="presets" role="group" aria-label="Period">
        {presets.map(([label, r]) => (
          <button key={label} aria-pressed={r[0] === range[0] && r[1] === range[1]} onClick={() => onRange(r)}>{label}</button>
        ))}
      </div>
      <label>Forecast tolerance: {limit}%
        <input type="range" min={3} max={20} value={limit} onChange={(e) => onLimit(Number(e.target.value))} />
      </label>
      <label>
        <input type="checkbox" checked={simulated} onChange={(e) => onSimulated(e.target.checked)} />
        Simulate data errors
      </label>
    </div>
  )
}
