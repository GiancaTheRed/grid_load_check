export type CountryCode = 'it' | 'de' | 'fr' | 'es'

/** Shape of the files written by scripts/fetch-data.mjs. Power is in MW. */
export interface Snapshot {
  country: CountryCode
  start: string
  end: string
  source: string
  fetchedAt: string
  time: number[]
  load: (number | null)[]
  forecast: (number | null)[]
}

export interface Point {
  /** Epoch milliseconds, start of the 15-minute interval. */
  t: number
  load: number | null
  forecast: number | null
}

export type Rule = 'missing' | 'spike' | 'flatline' | 'deviation'

export interface Issue {
  id: string
  rule: Rule
  /** First and last affected indexes, both inclusive. */
  from: number
  to: number
  start: number
  /** End of the last affected interval. */
  end: number
  detail: string
}

export type ReviewStatus = 'open' | 'confirmed' | 'dismissed'

/** Start (inclusive) and end (exclusive), in epoch milliseconds. */
export type Range = [number, number]
