import type { ReviewStatus, Rule } from './types'

const locale = 'en-GB'
// All four countries share Central European Time, whatever the viewer's zone.
const timeZone = 'Europe/Berlin'
const dateFmt = new Intl.DateTimeFormat(locale, { timeZone, day: 'numeric', month: 'short' })
const timeFmt = new Intl.DateTimeFormat(locale, { timeZone, hour: '2-digit', minute: '2-digit' })
const weekdayFmt = new Intl.DateTimeFormat(locale, { timeZone, weekday: 'short' })
const keyFmt = new Intl.DateTimeFormat('en-CA', {
  timeZone, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', hourCycle: 'h23',
})

export const formatDate = (t: number) => dateFmt.format(t)
export const formatDayTime = (t: number) => `${dateFmt.format(t)}, ${timeFmt.format(t)}`
export const formatDateTime = (t: number) => `${weekdayFmt.format(t)} ${formatDayTime(t)}`

/** The end is exclusive, so a range ending at midnight belongs to the day before. */
export function formatRange([start, end]: readonly [number, number]): string {
  const from = formatDate(start)
  const to = formatDate(end - 1)
  return from === to ? from : `${from} – ${to}`
}

/** Local calendar day (YYYY-MM-DD) and hour for a timestamp. */
export function localDayHour(t: number): { day: string; hour: number } {
  const p = Object.fromEntries(keyFmt.formatToParts(t).map((x) => [x.type, x.value]))
  return { day: `${p.year}-${p.month}-${p.day}`, hour: Number(p.hour) }
}

export const formatNumber = (v: number, digits = 0) =>
  v.toLocaleString(locale, { minimumFractionDigits: digits, maximumFractionDigits: digits })
export const formatGW = (mw: number) => `${formatNumber(mw / 1000, 1)} GW`
export const formatPercent = (v: number, digits = 1) => `${formatNumber(v * 100, digits)}%`
export const formatSigned = (v: number) => `${v < 0 ? '−' : '+'}${formatPercent(Math.abs(v))}`
export const plural = (n: number, one: string, many = `${one}s`) => `${formatNumber(n)} ${n === 1 ? one : many}`

export function formatDuration(ms: number): string {
  const minutes = Math.round(ms / 60000)
  const h = Math.floor(minutes / 60)
  const m = minutes % 60
  return [h && `${h} h`, m && `${m} min`].filter(Boolean).join(' ')
}

export const RULES: Record<Rule, { label: string; icon: string; severity: 'critical' | 'warning' }> = {
  missing: { label: 'Missing data', icon: '∅', severity: 'critical' },
  spike: { label: 'Isolated spike', icon: '◆', severity: 'critical' },
  flatline: { label: 'Stuck value', icon: '▬', severity: 'critical' },
  deviation: { label: 'Off forecast', icon: '≠', severity: 'warning' },
}

export const STATUSES: Record<ReviewStatus, string> = {
  open: 'To review',
  confirmed: 'Confirmed',
  dismissed: 'False alarm',
}
