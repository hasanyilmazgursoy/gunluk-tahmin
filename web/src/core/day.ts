// Puzzle numbering by the player's LOCAL calendar date (the Wordle model).
//
// Two rules keep this DST-safe:
// - Day indices come from local Y/M/D through Date.UTC, never from subtracting timestamps.
// - Never parse 'YYYY-MM-DD' with new Date(): that string is read as UTC midnight.

import { EPOCH_DATE } from '../config'

const MS_PER_DAY = 86_400_000
const ISO_DATE = /^(\d{4})-(\d{2})-(\d{2})$/

// Days since 1970-01-01 for a calendar date string.
export function isoDateToDayIndex(iso: string): number {
  const m = ISO_DATE.exec(iso)
  if (!m) throw new Error(`Invalid date: ${iso}`)
  const [y, mo, d] = [Number(m[1]), Number(m[2]), Number(m[3])]
  const ms = Date.UTC(y, mo - 1, d)
  const check = new Date(ms)
  if (check.getUTCMonth() !== mo - 1 || check.getUTCDate() !== d) {
    throw new Error(`Invalid date: ${iso}`)
  }
  return ms / MS_PER_DAY
}

// Days since 1970-01-01 for the local calendar date of an instant.
export function localDayIndex(at: Date): number {
  return Date.UTC(at.getFullYear(), at.getMonth(), at.getDate()) / MS_PER_DAY
}

export function puzzleNumberAt(at: Date, epoch: string = EPOCH_DATE): number {
  return localDayIndex(at) - isoDateToDayIndex(epoch) + 1
}

// Handles 23- and 25-hour days because it builds the next local midnight directly.
export function msUntilNextLocalMidnight(at: Date): number {
  const next = new Date(at.getFullYear(), at.getMonth(), at.getDate() + 1)
  return next.getTime() - at.getTime()
}

// Local calendar date on which puzzle n becomes playable.
export function puzzleDate(n: number, epoch: string = EPOCH_DATE): { y: number; m: number; d: number } {
  const day = new Date((isoDateToDayIndex(epoch) + n - 1) * MS_PER_DAY)
  return { y: day.getUTCFullYear(), m: day.getUTCMonth(), d: day.getUTCDate() }
}

export function msUntilPuzzle(n: number, at: Date, epoch: string = EPOCH_DATE): number {
  const { y, m, d } = puzzleDate(n, epoch)
  return new Date(y, m, d).getTime() - at.getTime()
}

export type Resolution =
  | { kind: 'notLaunched' }
  | { kind: 'future'; requested: number }
  | { kind: 'outOfPuzzles'; invalidRequest: boolean }
  | { kind: 'play'; n: number; isArchive: boolean; invalidRequest: boolean }

const PUZZLE_PARAM = /^[1-9]\d{0,5}$/

// Decides what to show from today's puzzle number, the raw ?p value and how many
// puzzles exist. Takes plain values so a native deep-link handler can call it too.
export function resolveRequest(today: number, requested: string | null, count: number): Resolution {
  const hasParam = requested !== null && requested !== ''
  const valid = hasParam && PUZZLE_PARAM.test(requested)
  const invalidRequest = hasParam && !valid

  if (today < 1) return { kind: 'notLaunched' }

  if (valid) {
    const n = Number(requested)
    if (n > today) return { kind: 'future', requested: n }
    if (n > count) return { kind: 'outOfPuzzles', invalidRequest: false }
    return { kind: 'play', n, isArchive: n !== today, invalidRequest: false }
  }

  if (today > count) return { kind: 'outOfPuzzles', invalidRequest }
  return { kind: 'play', n: today, isArchive: false, invalidRequest }
}
