import * as d3 from 'd3'
import { useEffect, useRef, useState } from 'react'

export const TWEEN_MS = 650

export const skipMotion = () =>
  document.hidden || window.matchMedia('(prefers-reduced-motion: reduce)').matches

/**
 * Returns a value that moves smoothly to `target` whenever it changes. An
 * interrupted move continues from where it was, so quick clicks never jump.
 * Both arguments must be stable between renders.
 */
export function useTween<T>(target: T, interpolate: (from: T, to: T) => (k: number) => T): T {
  const [value, setValue] = useState(target)
  const current = useRef(target)

  useEffect(() => {
    if (Object.is(current.current, target)) return
    const apply = (v: T) => {
      current.current = v
      setValue(v)
    }
    if (skipMotion()) return apply(target)
    const at = interpolate(current.current, target)
    const timer = d3.timer((elapsed) => {
      if (elapsed >= TWEEN_MS) timer.stop()
      apply(elapsed >= TWEEN_MS ? target : at(d3.easeCubicInOut(elapsed / TWEEN_MS)))
    })
    return () => timer.stop()
  }, [target, interpolate])

  return value
}
