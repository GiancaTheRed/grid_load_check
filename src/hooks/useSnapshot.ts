import { useEffect, useState } from 'react'
import { loadSnapshot } from '../lib/data'
import type { CountryCode, Snapshot } from '../lib/types'

/** Loads a country's data, keeping the previous one until the new one arrives. */
export function useSnapshot(country: CountryCode) {
  const [snapshot, setSnapshot] = useState<Snapshot | null>(null)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    const controller = new AbortController()
    setError(null)
    loadSnapshot(country, controller.signal).then(
      (s) => { if (!controller.signal.aborted) setSnapshot(s) },
      (e: Error) => { if (!controller.signal.aborted) setError(e.message) },
    )
    return () => controller.abort()
  }, [country])

  return { snapshot, error, loading: snapshot?.country !== country }
}
