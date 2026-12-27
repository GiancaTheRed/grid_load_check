import { formatDateTime, formatGW, formatNumber, formatPercent, plural } from '../lib/format'
import type { Stats } from '../lib/stats'
import { StatTile } from './StatTile'

const formatEnergy = (v: number) => `${formatNumber(v)} GWh`
const formatShare = (v: number) => formatPercent(v, 2)

export function SummaryTiles({ stats, openIssues, period }: { stats: Stats; openIssues: number; period: string }) {
  return (
    <section className="tiles" aria-label={`Summary for ${period}`}>
      <StatTile label="Energy used" value={stats.energyGWh} format={formatEnergy}
        note={stats.discarded ? `${plural(stats.discarded, 'reading')} left out` : 'All readings included'} />
      <StatTile label="Peak load" value={stats.peak?.load ?? null} format={formatGW}
        note={stats.peak ? formatDateTime(stats.peak.t) : 'No valid readings'} />
      <StatTile label="Average forecast error" value={stats.meanError} format={formatPercent} note="Above or below forecast" />
      <StatTile label="Valid readings" value={stats.validShare} format={formatShare}
        note={`${plural(openIssues, 'issue')} to review`} />
    </section>
  )
}
