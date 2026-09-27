import { useEffect, useEffectEvent, useRef, useState } from 'react'

const pad = (n: number) => String(n).padStart(2, '0')

function formatDuration(ms: number): string {
  const s = Math.max(0, Math.ceil(ms / 1000))
  return `${pad(Math.floor(s / 3600))}:${pad(Math.floor((s % 3600) / 60))}:${pad(s % 60)}`
}

interface CountdownProps {
  getMsLeft: () => number
  onElapsed?: () => void
}

// Ticks once a second. Not a live region: announcing every second is noise.
export function Countdown({ getMsLeft, onElapsed }: CountdownProps) {
  const [ms, setMs] = useState(getMsLeft)
  const firedFor = useRef<number | null>(null)
  const read = useEffectEvent(getMsLeft)
  const elapsed = useEffectEvent(() => onElapsed?.())

  useEffect(() => {
    const id = window.setInterval(() => {
      const left = read()
      setMs(left)
      if (left <= 0 && firedFor.current === null) {
        firedFor.current = left
        elapsed()
      } else if (left > 0) {
        firedFor.current = null
      }
    }, 1000)
    return () => window.clearInterval(id)
  }, [])

  return (
    <span className="mono" role="timer">
      {formatDuration(ms)}
    </span>
  )
}
