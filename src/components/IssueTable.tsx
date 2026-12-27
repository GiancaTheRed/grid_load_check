import { formatDateTime, formatDuration, RULES, STATUSES } from '../lib/format'
import type { Issue, ReviewStatus } from '../lib/types'

interface Props {
  issues: Issue[]
  reviews: Record<string, ReviewStatus>
  selectedId: string | null
  onSelect: (issue: Issue) => void
  onReview: (id: string, status: ReviewStatus) => void
}

export function IssueTable({ issues, reviews, selectedId, onSelect, onReview }: Props) {
  if (!issues.length) return <p className="empty-state">No issues in this period at the chosen tolerance.</p>
  return (
    <div className="table-scroll">
      <table>
        <thead>
          <tr><th>Check</th><th>Start</th><th>Duration</th><th>Detail</th><th>Review</th></tr>
        </thead>
        <tbody>
          {issues.map((i) => {
            const { icon, label, severity } = RULES[i.rule]
            const status = reviews[i.id] ?? 'open'
            return (
              <tr key={i.id} className={`${i.id === selectedId ? 'selected' : ''} ${status}`}>
                <td>
                  <button className="link" onClick={() => onSelect(i)}>
                    <i className={`badge ${severity}`} aria-hidden="true">{icon}</i>{label}
                  </button>
                </td>
                <td>{formatDateTime(i.start)}</td>
                <td>{formatDuration(i.end - i.start)}</td>
                <td>{i.detail}</td>
                <td>
                  <select
                    aria-label={`Review for ${label}, ${formatDateTime(i.start)}`}
                    value={status} onChange={(e) => onReview(i.id, e.target.value as ReviewStatus)}
                  >
                    {Object.entries(STATUSES).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
                  </select>
                </td>
              </tr>
            )
          })}
        </tbody>
      </table>
    </div>
  )
}
