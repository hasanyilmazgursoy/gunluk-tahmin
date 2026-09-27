import type { UnitCode } from './units'

export type Band = 'hit' | 'near' | 'close' | 'far'

// Where the answer lies relative to the guess: "higher" means guess higher next time.
export type Direction = 'higher' | 'lower'

export interface Feedback {
  band: Band
  direction: Direction | null // null on a hit
}

export interface GuessResult {
  value: number
  feedback: Feedback
}

export type GameStatus = 'playing' | 'won' | 'lost'

export interface PuzzleImage {
  src: string
  width: number
  height: number
  // Describes the scene; must never contain the answer.
  alt: string
  author: string
  authorUrl?: string
  license: string
  licenseUrl?: string // absent for public domain
  // Commons file page. Only linked after the game ends: file names often spoil the answer.
  sourceUrl: string
}

// Text that differs per language. English lives in question / image.alt / fact.
export interface PuzzleText {
  question: string
  alt: string
  fact: string
}

export interface Puzzle {
  // Stable slug, never reused. Becomes the database and analytics key later.
  id: string
  question: string
  unit: UnitCode
  answer: number
  tolerance?: number
  // Category emoji for the share text only, e.g. "🌉".
  shareEmoji: string
  image: PuzzleImage
  fact: string
  answerSource: { label: string; url: string }
  tr?: PuzzleText
}

// What is persisted per puzzle number. Status is never stored: it is recomputed
// from the guesses and the answer, so a tampered record cannot claim a win.
export interface GameRecord {
  puzzleId: string
  guesses: number[]
  // Set at the first guess: true when the puzzle was "today" for this player.
  daily: boolean
  startedAt: number
  finishedAt?: number
}
