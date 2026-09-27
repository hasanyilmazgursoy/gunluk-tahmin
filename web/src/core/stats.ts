// Statistics derived from per-puzzle outcomes, never stored as counters, so the
// rules can change without migrating data. Game-agnostic: each game maps its own
// records to StatEntry.

export interface StatEntry {
  n: number
  daily: boolean
  status: 'playing' | 'won' | 'lost'
  attempts: number
}

export interface Stats {
  played: number
  wins: number
  winPercent: number
  currentStreak: number
  maxStreak: number
  // distribution[i] = wins in i + 1 attempts
  distribution: number[]
}

// Wordle rules: only daily, finished games count; a streak is consecutive daily
// wins, broken by a loss or a missed day. An unfinished today does not break it.
export function computeStats(entries: readonly StatEntry[], today: number, maxAttempts: number): Stats {
  const finished = new Map<number, StatEntry>()
  for (const e of entries) {
    if (e.daily && e.status !== 'playing' && e.n <= today) finished.set(e.n, e)
  }

  const distribution = Array.from({ length: maxAttempts }, () => 0)
  let wins = 0
  for (const e of finished.values()) {
    if (e.status !== 'won') continue
    wins++
    if (e.attempts >= 1 && e.attempts <= maxAttempts) distribution[e.attempts - 1]++
  }

  const won = (n: number) => finished.get(n)?.status === 'won'

  let maxStreak = 0
  let run = 0
  let prev = Number.NEGATIVE_INFINITY
  for (const n of [...finished.keys()].sort((a, b) => a - b)) {
    run = won(n) ? (n === prev + 1 ? run + 1 : 1) : 0
    maxStreak = Math.max(maxStreak, run)
    prev = n
  }

  let currentStreak = 0
  const todayLost = finished.get(today)?.status === 'lost'
  if (!todayLost) {
    for (let n = won(today) ? today : today - 1; won(n); n--) currentStreak++
  }

  const played = finished.size
  return {
    played,
    wins,
    winPercent: played ? Math.round((wins / played) * 100) : 0,
    currentStreak,
    maxStreak,
    distribution,
  }
}
