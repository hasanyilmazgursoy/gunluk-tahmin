import { INPUT, MAX_GUESSES } from '../config'
import type { StatEntry } from '../core/stats'
import { evaluateGame, toleranceOf } from './feedback'
import type { GameRecord, Puzzle } from './types'

const PUZZLE_ID = /^[a-z0-9][a-z0-9-]{0,63}$/

const isFiniteNumber = (x: unknown): x is number => typeof x === 'number' && Number.isFinite(x)

// Guard for records read back from storage.
export function isGameRecord(x: unknown): x is GameRecord {
  if (typeof x !== 'object' || x === null || Array.isArray(x)) return false
  const r = x as Record<string, unknown>
  return (
    typeof r.puzzleId === 'string' &&
    PUZZLE_ID.test(r.puzzleId) &&
    Array.isArray(r.guesses) &&
    r.guesses.length <= MAX_GUESSES &&
    r.guesses.every((g) => isFiniteNumber(g) && g > 0 && g <= INPUT.maxValue) &&
    typeof r.daily === 'boolean' &&
    isFiniteNumber(r.startedAt) &&
    r.startedAt >= 0 &&
    (r.finishedAt === undefined || isFiniteNumber(r.finishedAt))
  )
}

// Recomputes each outcome from guesses and answers. Records whose puzzle id no
// longer matches the puzzle at that number (content was edited) are skipped.
export function toStatEntries(
  records: Iterable<[number, GameRecord]>,
  puzzleAt: (n: number) => Puzzle | undefined,
): StatEntry[] {
  const entries: StatEntry[] = []
  for (const [n, record] of records) {
    const puzzle = puzzleAt(n)
    if (!puzzle || puzzle.id !== record.puzzleId) continue
    const { results, status } = evaluateGame(record.guesses, puzzle.answer, toleranceOf(puzzle))
    entries.push({ n, daily: record.daily, status, attempts: results.length })
  }
  return entries
}
