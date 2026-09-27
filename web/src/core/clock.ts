// Single source of "now". In development, ?date=YYYY-MM-DDTHH:mm[:ss] shifts the
// clock so day rollover, streaks and future links can be tested. The override is
// compiled out of production builds.

let offsetMs = 0

export function now(): Date {
  return new Date(Date.now() + offsetMs)
}

const LOCAL_DATETIME = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})(?::(\d{2}))?$/

export function initDevClock(search: string): void {
  if (!import.meta.env.DEV) return
  const raw = new URLSearchParams(search).get('date')
  if (!raw) return
  const m = LOCAL_DATETIME.exec(raw)
  if (!m) return
  const target = new Date(
    Number(m[1]),
    Number(m[2]) - 1,
    Number(m[3]),
    Number(m[4]),
    Number(m[5]),
    Number(m[6] ?? 0),
  )
  offsetMs = target.getTime() - Date.now()
}
