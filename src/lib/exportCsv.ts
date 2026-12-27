import { RULES, STATUSES } from './format'
import type { CountryCode, Issue, ReviewStatus } from './types'

export function issuesToCsv(
  issues: Issue[], reviews: Record<string, ReviewStatus>, country: CountryCode, simulated: boolean,
): string {
  const header = ['country', 'data', 'check', 'start_utc', 'end_utc', 'detail', 'review']
  const rows = issues.map((i) => [
    country, simulated ? 'simulated' : 'real', RULES[i.rule].label,
    new Date(i.start).toISOString(), new Date(i.end).toISOString(), i.detail, STATUSES[reviews[i.id] ?? 'open'],
  ])
  return [header, ...rows].map((r) => r.map((v) => `"${v.replaceAll('"', '""')}"`).join(',')).join('\n')
}

export function downloadCsv(csv: string, filename: string) {
  // The byte order mark makes Excel read the file as UTF-8.
  const url = URL.createObjectURL(new Blob(['\ufeff' + csv], { type: 'text/csv' }))
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  a.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}
