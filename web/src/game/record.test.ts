import { describe, expect, it } from 'vitest'
import { isGameRecord, toStatEntries } from './record'
import type { GameRecord, Puzzle } from './types'

const record = (over: Partial<GameRecord> = {}): GameRecord => ({
  puzzleId: 'tower-1',
  guesses: [100, 200],
  daily: true,
  startedAt: 1_700_000_000_000,
  ...over,
})

const puzzle = (over: Partial<Puzzle> = {}): Puzzle => ({
  id: 'tower-1',
  question: 'How tall is this tower?',
  unit: 'm',
  answer: 227,
  shareEmoji: '🗼',
  image: {
    src: '/images/p01.webp',
    width: 1280,
    height: 960,
    alt: 'A lattice tower',
    author: 'J. Doe',
    license: 'CC BY-SA 4.0',
    licenseUrl: 'https://creativecommons.org/licenses/by-sa/4.0/',
    sourceUrl: 'https://commons.wikimedia.org/wiki/File:X.jpg',
  },
  fact: 'Fact.',
  answerSource: { label: 'Wikidata', url: 'https://www.wikidata.org/wiki/Q1' },
  ...over,
})

describe('isGameRecord', () => {
  it('accepts well-formed records', () => {
    expect(isGameRecord(record())).toBe(true)
    expect(isGameRecord(record({ guesses: [], finishedAt: 1 }))).toBe(true)
  })

  it('rejects malformed or tampered records', () => {
    for (const bad of [
      null,
      [],
      'x',
      record({ puzzleId: '' }),
      record({ puzzleId: '../etc' }),
      record({ guesses: [1, 2, 3, 4, 5, 6] }),
      record({ guesses: [0] }),
      record({ guesses: [-1] }),
      record({ guesses: [Number.NaN] }),
      record({ guesses: [2e12] }),
      { ...record(), guesses: ['100'] },
      { ...record(), daily: 'yes' },
      { ...record(), startedAt: -1 },
      { ...record(), finishedAt: 'later' },
    ]) {
      expect(isGameRecord(bad)).toBe(false)
    }
  })
})

describe('toStatEntries', () => {
  it('recomputes status from guesses and skips mismatched puzzles', () => {
    const puzzles = new Map([
      [1, puzzle()],
      [2, puzzle({ id: 'bridge-2', answer: 1000 })],
    ])
    const entries = toStatEntries(
      [
        [1, record({ guesses: [100, 230] })],
        [2, record({ puzzleId: 'edited-away' })],
        [3, record()],
      ],
      (n) => puzzles.get(n),
    )
    expect(entries).toEqual([{ n: 1, daily: true, status: 'won', attempts: 2 }])
  })
})
