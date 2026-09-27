import { FEEDBACK, MAX_GUESSES } from '../config'
import type { Band, Feedback, GameStatus, GuessResult } from './types'

// Absorbs float noise such as (346.5 - 330) / 330 = 0.05000000000000001.
const EPS = 1e-9

export function toleranceOf(puzzle: { tolerance?: number }): number {
  return puzzle.tolerance ?? FEEDBACK.defaultTolerance
}

// The copy says "within 5%", so the win rule is relative to the answer: for an
// answer of 100, both 95 and 105 win.
export function isWin(guess: number, answer: number, tolerance: number): boolean {
  return Math.abs(guess - answer) / answer <= tolerance * (1 + EPS)
}

export function getFeedback(
  guess: number,
  answer: number,
  tolerance: number,
  cfg: { veryCloseRatio: number; closeRatio: number } = FEEDBACK,
): Feedback {
  if (isWin(guess, answer, tolerance)) return { band: 'hit', direction: null }
  const ratio = Math.max(guess / answer, answer / guess)
  const band: Band =
    ratio <= cfg.veryCloseRatio * (1 + EPS) ? 'near' : ratio <= cfg.closeRatio * (1 + EPS) ? 'close' : 'far'
  return { band, direction: answer > guess ? 'higher' : 'lower' }
}

export interface Interval {
  lo: number // >= 0
  hi: number // may be Infinity
}

// The range of answers consistent with one piece of feedback. Endpoint openness
// is ignored: the result is used for display, never for judging a guess.
// Valid only when tolerance < 1 - 1/veryCloseRatio (0.2 with the defaults).
export function boundsFor(
  guess: number,
  feedback: Feedback,
  tolerance: number,
  cfg: { veryCloseRatio: number; closeRatio: number } = FEEDBACK,
): Interval {
  const t = tolerance
  const { veryCloseRatio: r1, closeRatio: r2 } = cfg
  if (feedback.band === 'hit') return { lo: guess / (1 + t), hi: guess / (1 - t) }
  if (feedback.direction === 'higher') {
    switch (feedback.band) {
      case 'near':
        return { lo: guess / (1 - t), hi: r1 * guess }
      case 'close':
        return { lo: r1 * guess, hi: r2 * guess }
      case 'far':
        return { lo: r2 * guess, hi: Infinity }
    }
  }
  switch (feedback.band) {
    case 'near':
      return { lo: guess / r1, hi: guess / (1 + t) }
    case 'close':
      return { lo: guess / r2, hi: guess / r1 }
    case 'far':
      return { lo: 0, hi: guess / r2 }
  }
}

export const UNBOUNDED: Interval = { lo: 0, hi: Infinity }

export function feasibleInterval(results: readonly GuessResult[], tolerance: number): Interval {
  let lo = 0
  let hi = Infinity
  for (const r of results) {
    const b = boundsFor(r.value, r.feedback, tolerance)
    lo = Math.max(lo, b.lo)
    hi = Math.min(hi, b.hi)
  }
  if (lo > hi * (1 + EPS)) {
    // Cannot happen with consistent feedback; fall back to the latest constraint.
    if (import.meta.env.DEV) console.warn('Empty feasible interval', results)
    const last = results[results.length - 1]
    return last ? boundsFor(last.value, last.feedback, tolerance) : UNBOUNDED
  }
  return { lo, hi }
}

export interface Evaluation {
  results: GuessResult[]
  status: GameStatus
}

// Scores stored guesses. Anything after a hit or beyond the guess limit is ignored,
// so a tampered record cannot extend a game.
export function evaluateGame(
  guesses: readonly number[],
  answer: number,
  tolerance: number,
  maxGuesses: number = MAX_GUESSES,
): Evaluation {
  const results: GuessResult[] = []
  for (const value of guesses.slice(0, maxGuesses)) {
    const feedback = getFeedback(value, answer, tolerance)
    results.push({ value, feedback })
    if (feedback.band === 'hit') return { results, status: 'won' }
  }
  return { results, status: results.length >= maxGuesses ? 'lost' : 'playing' }
}

export type Deviation =
  | { kind: 'exact' }
  | { kind: 'percent'; percent: number } // signed, guess relative to answer
  | { kind: 'factor'; factor: number; direction: 'high' | 'low' }

// Within 2x a signed percentage reads well; beyond that "8x too high" does.
export function deviationOf(guess: number, answer: number): Deviation {
  if (Math.abs(guess - answer) <= answer * EPS) return { kind: 'exact' }
  const ratio = Math.max(guess / answer, answer / guess)
  if (ratio <= 2 * (1 + EPS)) return { kind: 'percent', percent: ((guess - answer) / answer) * 100 }
  return { kind: 'factor', factor: ratio, direction: guess > answer ? 'high' : 'low' }
}
