import { describe, expect, it } from 'vitest'
import {
  isoDateToDayIndex,
  msUntilNextLocalMidnight,
  msUntilPuzzle,
  puzzleDate,
  puzzleNumberAt,
  resolveRequest,
} from './day'

const EPOCH = '2026-10-05'
const HOUR = 3_600_000

// Node resets its timezone cache when process.env.TZ is assigned.
function withTZ<T>(tz: string, fn: () => T): T {
  const prev = process.env.TZ
  process.env.TZ = tz
  try {
    expect(Intl.DateTimeFormat().resolvedOptions().timeZone).toBe(tz)
    return fn()
  } finally {
    if (prev === undefined) delete process.env.TZ
    else process.env.TZ = prev
  }
}

const utc = (iso: string) => new Date(iso)

describe('isoDateToDayIndex', () => {
  it('parses calendar dates without timezone influence', () => {
    expect(isoDateToDayIndex('1970-01-02')).toBe(1)
    withTZ('America/Los_Angeles', () => {
      expect(isoDateToDayIndex('2026-10-01')).toBe(Date.UTC(2026, 9, 1) / 86_400_000)
    })
  })

  it('rejects malformed and impossible dates', () => {
    expect(() => isoDateToDayIndex('2026-1-05')).toThrow()
    expect(() => isoDateToDayIndex('2026-02-30')).toThrow()
    expect(() => isoDateToDayIndex('nope')).toThrow()
  })
})

describe('puzzleNumberAt', () => {
  it('is 1 on the epoch day and 2 the next local day', () => {
    withTZ('Europe/Istanbul', () => {
      expect(puzzleNumberAt(new Date(2026, 9, 5, 0, 0, 0), EPOCH)).toBe(1)
      expect(puzzleNumberAt(new Date(2026, 9, 5, 23, 59, 59), EPOCH)).toBe(1)
      expect(puzzleNumberAt(new Date(2026, 9, 6, 0, 0, 0), EPOCH)).toBe(2)
    })
  })

  it('is 1 on the epoch day in Los Angeles (date-only strings parse as UTC)', () => {
    withTZ('America/Los_Angeles', () => {
      expect(puzzleNumberAt(new Date(2026, 9, 1, 8, 0), '2026-10-01')).toBe(1)
    })
  })

  it('stays consecutive across New York DST changes', () => {
    withTZ('America/New_York', () => {
      // Spring forward 2026-03-08, fall back 2026-11-01.
      for (const [before, after] of [
        [new Date(2026, 2, 7, 23, 30), new Date(2026, 2, 8, 23, 30)],
        [new Date(2026, 2, 8, 0, 30), new Date(2026, 2, 9, 0, 30)],
        [new Date(2026, 9, 31, 23, 30), new Date(2026, 10, 1, 23, 30)],
        [new Date(2026, 10, 1, 0, 30), new Date(2026, 10, 2, 0, 30)],
      ]) {
        expect(puzzleNumberAt(after, EPOCH) - puzzleNumberAt(before, EPOCH)).toBe(1)
      }
    })
  })

  it('stays consecutive across London DST changes', () => {
    withTZ('Europe/London', () => {
      for (const [before, after] of [
        [new Date(2026, 2, 28, 23, 30), new Date(2026, 2, 29, 23, 30)],
        [new Date(2026, 9, 24, 23, 30), new Date(2026, 9, 25, 23, 30)],
      ]) {
        expect(puzzleNumberAt(after, EPOCH) - puzzleNumberAt(before, EPOCH)).toBe(1)
      }
    })
  })

  it('differs by two days between Kiritimati and Pago Pago at one instant', () => {
    const instant = utc('2026-10-10T10:30:00Z')
    const east = withTZ('Pacific/Kiritimati', () => puzzleNumberAt(instant, EPOCH))
    const west = withTZ('Pacific/Pago_Pago', () => puzzleNumberAt(instant, EPOCH))
    expect(east - west).toBe(2)
  })

  it('is zero or negative before the epoch', () => {
    withTZ('Europe/Istanbul', () => {
      expect(puzzleNumberAt(new Date(2026, 9, 4, 12), EPOCH)).toBe(0)
      expect(puzzleNumberAt(new Date(2026, 8, 27, 12), EPOCH)).toBeLessThan(0)
    })
  })
})

describe('msUntilNextLocalMidnight', () => {
  it('is 23 hours on the New York spring-forward day', () => {
    withTZ('America/New_York', () => {
      const at = new Date(2026, 2, 8, 0, 0, 1)
      expect(msUntilNextLocalMidnight(at)).toBe(23 * HOUR - 1000)
    })
  })

  it('is 25 hours on the New York fall-back day', () => {
    withTZ('America/New_York', () => {
      const at = new Date(2026, 10, 1, 0, 0, 0)
      expect(msUntilNextLocalMidnight(at)).toBe(25 * HOUR)
    })
  })
})

describe('puzzleDate / msUntilPuzzle', () => {
  it('maps puzzle numbers to calendar dates', () => {
    expect(puzzleDate(1, EPOCH)).toEqual({ y: 2026, m: 9, d: 5 })
    expect(puzzleDate(28, EPOCH)).toEqual({ y: 2026, m: 10, d: 1 })
  })

  it('counts down to the local midnight when a puzzle unlocks', () => {
    withTZ('Europe/London', () => {
      const at = new Date(2026, 9, 5, 20, 0, 0)
      expect(msUntilPuzzle(2, at, EPOCH)).toBe(4 * HOUR)
    })
  })
})

describe('resolveRequest', () => {
  const COUNT = 15

  it('plays today when there is no parameter', () => {
    expect(resolveRequest(3, null, COUNT)).toEqual({
      kind: 'play',
      n: 3,
      isArchive: false,
      invalidRequest: false,
    })
    expect(resolveRequest(3, '', COUNT)).toMatchObject({ kind: 'play', n: 3 })
  })

  it('plays a past puzzle as archive', () => {
    expect(resolveRequest(9, '4', COUNT)).toEqual({
      kind: 'play',
      n: 4,
      isArchive: true,
      invalidRequest: false,
    })
  })

  it('treats ?p equal to today as the daily puzzle', () => {
    expect(resolveRequest(9, '9', COUNT)).toMatchObject({ kind: 'play', n: 9, isArchive: false })
  })

  it('reports future puzzles instead of playing them', () => {
    expect(resolveRequest(9, '12', COUNT)).toEqual({ kind: 'future', requested: 12 })
    expect(resolveRequest(9, '400', COUNT)).toEqual({ kind: 'future', requested: 400 })
  })

  it('falls back to today on garbage parameters and flags them', () => {
    for (const bad of ['0', '-1', '01', '1e2', '3.5', 'abc', '1234567', ' 3', '<script>']) {
      expect(resolveRequest(9, bad, COUNT)).toEqual({
        kind: 'play',
        n: 9,
        isArchive: false,
        invalidRequest: true,
      })
    }
  })

  it('never cycles back when puzzles run out', () => {
    expect(resolveRequest(16, null, COUNT)).toEqual({ kind: 'outOfPuzzles', invalidRequest: false })
    expect(resolveRequest(20, '17', COUNT)).toEqual({ kind: 'outOfPuzzles', invalidRequest: false })
    expect(resolveRequest(20, '15', COUNT)).toMatchObject({ kind: 'play', n: 15, isArchive: true })
  })

  it('shows nothing playable before launch', () => {
    expect(resolveRequest(0, null, COUNT)).toEqual({ kind: 'notLaunched' })
    expect(resolveRequest(-3, '1', COUNT)).toEqual({ kind: 'notLaunched' })
  })
})
