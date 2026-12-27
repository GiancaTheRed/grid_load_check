import type { CountryCode, Point, Snapshot } from './types'

export const COUNTRIES: Record<CountryCode, string> = {
  it: 'Italy',
  de: 'Germany',
  fr: 'France',
  es: 'Spain',
}

export function toPoints(s: Snapshot): Point[] {
  if (s.time.length !== s.load.length || s.time.length !== s.forecast.length) {
    throw new Error('The snapshot series have different lengths')
  }
  return s.time.map((t, i) => ({ t: t * 1000, load: s.load[i]!, forecast: s.forecast[i]! }))
}

export async function loadSnapshot(country: CountryCode, signal: AbortSignal): Promise<Snapshot> {
  const res = await fetch(`${import.meta.env.BASE_URL}data/${country}.json`, { signal })
  if (!res.ok) throw new Error(`Data not available (HTTP ${res.status})`)
  return res.json()
}
