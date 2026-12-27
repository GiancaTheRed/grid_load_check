import { useCallback, useMemo, useState } from 'react'
import { Card } from './components/Card'
import { Filters } from './components/Filters'
import { Header } from './components/Header'
import { Heatmap } from './components/Heatmap'
import { IssueTable } from './components/IssueTable'
import { LoadChart } from './components/LoadChart'
import { SimulationNotice } from './components/SimulationNotice'
import { SummaryTiles } from './components/SummaryTiles'
import { useSnapshot } from './hooks/useSnapshot'
import { runChecks, STEP_MS } from './lib/checks'
import { toPoints } from './lib/data'
import { downloadCsv, issuesToCsv } from './lib/exportCsv'
import { formatRange, plural } from './lib/format'
import { countDetected, INJECTED, injectErrors } from './lib/simulate'
import { summarize } from './lib/stats'
import type { CountryCode, Issue, Range, ReviewStatus } from './lib/types'

const DAY_MS = 24 * 3600 * 1000

export default function App() {
  const [country, setCountry] = useState<CountryCode>('it')
  const { snapshot, error, loading } = useSnapshot(country)
  const [simulated, setSimulated] = useState(false)
  const [limit, setLimit] = useState(8)
  /** null means the full period. */
  const [zoom, setZoom] = useState<Range | null>(null)
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [reviews, setReviews] = useState<Record<string, ReviewStatus>>({})

  const points = useMemo(() => {
    if (!snapshot) return []
    const real = toPoints(snapshot)
    return simulated ? injectErrors(real) : real
  }, [snapshot, simulated])
  const issues = useMemo(() => runChecks(points, limit / 100), [points, limit])

  // Built from numbers, so that a new country with the same dates keeps the same object.
  const first = points[0]?.t ?? 0
  const last = (points[points.length - 1]?.t ?? 0) + STEP_MS
  const extent = useMemo<Range>(() => [first, last], [first, last])
  const range = zoom ?? extent
  const stats = useMemo(() => summarize(points, issues, range), [points, issues, range])

  const changeRange = useCallback((r: Range) => {
    setSelectedId(null)
    setZoom(r[0] <= extent[0] && r[1] >= extent[1] ? null : r)
  }, [extent])
  const reset = useCallback(() => changeRange(extent), [changeRange, extent])

  if (error) return <><Header /><main className="wrap"><p role="alert">{error}</p></main></>
  if (!snapshot) return <><Header /><main className="wrap"><p>Loading data…</p></main></>

  // Simulated and real findings must not share a review.
  const reviewPrefix = `${snapshot.country}:${simulated ? 'simulated' : 'real'}:`
  const visibleIssues = issues.filter((i) => i.start < range[1] && i.end > range[0])
  const visibleReviews = Object.fromEntries(
    visibleIssues.map((i) => [i.id, reviews[reviewPrefix + i.id] ?? 'open']),
  )
  const openIssues = visibleIssues.filter((i) => visibleReviews[i.id] === 'open').length

  const selectIssue = (i: Issue) => {
    setSelectedId(i.id)
    setZoom([Math.max(extent[0], i.start - DAY_MS), Math.min(extent[1], i.end + DAY_MS)])
  }

  const period = formatRange(range)
  const card = { period, zoomed: zoom !== null, onReset: reset }

  return (
    <>
      <Header />
      <main className={loading ? 'wrap loading' : 'wrap'}>
        <Filters
          country={country} range={range} extent={extent} limit={limit} simulated={simulated}
          onCountry={(c) => { setCountry(c); setSelectedId(null) }}
          onRange={changeRange} onLimit={setLimit}
          onSimulated={(s) => { setSimulated(s); setSelectedId(null) }}
        />
        {simulated && <SimulationNotice detected={countDetected(issues)} total={INJECTED.length} />}
        <SummaryTiles stats={stats} openIssues={openIssues} period={period} />

        <Card title="Load and forecast" {...card}>
          <LoadChart points={points} issues={issues} range={range} extent={extent} selectedId={selectedId} onRange={changeRange} />
        </Card>
        <Card title="When the forecast misses" {...card}>
          <Heatmap points={points} range={range} onRange={changeRange} />
        </Card>
        <Card
          title={plural(visibleIssues.length, 'issue')} {...card}
          actions={
            <button disabled={!visibleIssues.length} aria-label="Export CSV"
              onClick={() => downloadCsv(issuesToCsv(visibleIssues, visibleReviews, snapshot.country, simulated), `issues-${snapshot.country}.csv`)}>
              <span className="wide">Export CSV</span><span className="narrow">CSV</span>
            </button>
          }
        >
          <IssueTable issues={visibleIssues} reviews={visibleReviews} selectedId={selectedId} onSelect={selectIssue}
            onReview={(id, status) => setReviews((r) => ({ ...r, [reviewPrefix + id]: status }))} />
        </Card>

        <footer>
          Data: <a href="https://www.energy-charts.info">Energy-Charts</a>, Fraunhofer ISE,{' '}
          <a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a>. Saved on{' '}
          {new Date(snapshot.fetchedAt).toLocaleDateString('en-GB', { dateStyle: 'long' })}.
        </footer>
      </main>
    </>
  )
}
