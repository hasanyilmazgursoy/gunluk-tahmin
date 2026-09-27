import { describe, expect, it } from 'vitest'
import { type StatEntry, computeStats } from './stats'

const won = (n: number, attempts = 3, daily = true): StatEntry => ({ n, daily, status: 'won', attempts })
const lost = (n: number, daily = true): StatEntry => ({ n, daily, status: 'lost', attempts: 5 })
const playing = (n: number): StatEntry => ({ n, daily: true, status: 'playing', attempts: 2 })

const stats = (entries: StatEntry[], today = 10) => computeStats(entries, today, 5)

describe('computeStats', () => {
  it('is all zero with no history', () => {
    expect(stats([])).toEqual({
      played: 0,
      wins: 0,
      winPercent: 0,
      currentStreak: 0,
      maxStreak: 0,
      distribution: [0, 0, 0, 0, 0],
    })
  })

  it('counts today and yesterday', () => {
    expect(stats([won(9), won(10)]).currentStreak).toBe(2)
  })

  it('keeps the streak when today is not played yet or in progress', () => {
    expect(stats([won(8), won(9)]).currentStreak).toBe(2)
    expect(stats([won(9), playing(10)]).currentStreak).toBe(1)
  })

  it('resets on a loss today', () => {
    expect(stats([won(9), lost(10)]).currentStreak).toBe(0)
  })

  it('resets current but not max on a missed day', () => {
    const s = stats([won(3), won(4), won(5), won(8), won(9)])
    expect(s.currentStreak).toBe(2)
    expect(s.maxStreak).toBe(3)
  })

  it('breaks the max streak on a loss', () => {
    expect(stats([won(1), won(2), lost(3), won(4)]).maxStreak).toBe(2)
  })

  it('ignores archive games, unfinished games and future records', () => {
    const s = stats([won(5, 2, false), playing(10), won(11), won(9)])
    expect(s.played).toBe(1)
    expect(s.currentStreak).toBe(1)
  })

  it('builds the distribution and rounds win percent', () => {
    const s = stats([won(1, 1), won(2, 3), won(3, 3), lost(4), lost(5), won(6, 5)])
    expect(s.distribution).toEqual([1, 0, 2, 0, 1])
    expect(s.played).toBe(6)
    expect(s.wins).toBe(4)
    expect(s.winPercent).toBe(67)
  })
})
