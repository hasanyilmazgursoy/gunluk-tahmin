import { useEffect, useRef, useState } from 'react'
import type { Domain } from '../game/ruler'

// Eases the ruler's visible range towards its target in log space, so the tape
// visibly zooms in after each guess. Jumps when motion is reduced.
export function useTweenedDomain(target: Domain | null, durationMs: number, reduced: boolean): Domain | null {
  const [value, setValue] = useState(target)
  const shown = useRef(target)
  const x0 = target?.x0
  const x1 = target?.x1

  useEffect(() => {
    const to = x0 === undefined || x1 === undefined ? null : { x0, x1 }
    const from = shown.current
    if (!to || !from || reduced) {
      shown.current = to
      setValue(to)
      return
    }
    let frame = 0
    const start = performance.now()
    const step = (t: number) => {
      const k = Math.min(1, (t - start) / durationMs)
      const e = 1 - (1 - k) ** 3
      const next = { x0: from.x0 + (to.x0 - from.x0) * e, x1: from.x1 + (to.x1 - from.x1) * e }
      shown.current = next
      setValue(next)
      if (k < 1) frame = requestAnimationFrame(step)
    }
    frame = requestAnimationFrame(step)
    return () => cancelAnimationFrame(frame)
  }, [x0, x1, durationMs, reduced])

  return value
}
