import { describe, expect, it } from 'vitest'
import { RULER } from '../config'
import { getFeedback } from './feedback'
import { formatTick } from './number'
import { domainFor, generateTicks, positionOf, rangeReadout, rulerModel, rulerReadout } from './ruler'
import type { GuessResult } from './types'

const T = 0.05
const results = (answer: number, guesses: number[]): GuessResult[] =>
  guesses.map((g) => ({ value: g, feedback: getFeedback(g, answer, T) }))

describe('rulerModel', () => {
  it('has no domain before the first guess', () => {
    const m = rulerModel({ phase: 'playing', results: [], tolerance: T })
    expect(m.domain).toBeNull()
    expect(m.tape).toEqual({ lo: 0, hi: Infinity })
    expect(rulerReadout(m)).toEqual({ kind: 'any' })
  })

  it('contains the feasible range and the last guess while playing', () => {
    for (const [a, gs] of [
      [227, [100]],
      [227, [100, 300]],
      [227, [1000]],
      [8849, [2000, 12000, 9500]],
      [0.5, [3]],
      [3.2e6, [1e5, 1e6, 5e6]],
    ] as const) {
      const m = rulerModel({ phase: 'playing', results: results(a, [...gs]), tolerance: T })
      const d = m.domain!
      const last = gs[gs.length - 1]
      expect(Math.log10(last)).toBeGreaterThan(d.x0)
      expect(Math.log10(last)).toBeLessThan(d.x1)
      if (m.tape.lo > 0) expect(Math.log10(m.tape.lo)).toBeGreaterThanOrEqual(d.x0)
      if (Number.isFinite(m.tape.hi)) expect(Math.log10(m.tape.hi)).toBeLessThanOrEqual(d.x1)
      expect(d.x1 - d.x0).toBeGreaterThanOrEqual(RULER.minSpanDecades)
    }
  })

  it('shows the winning window and the answer when done', () => {
    const m = rulerModel({ phase: 'done', results: results(227, [100, 300, 230]), tolerance: T, answer: 227 })
    expect(m.answer).toBe(227)
    expect(m.tape.lo).toBeCloseTo(215.65)
    expect(m.tape.hi).toBeCloseTo(238.35)
    expect(rulerReadout(m)).toEqual({ kind: 'answer', value: 227 })
  })
})

describe('domainFor', () => {
  it('shows one decade next to an open bound', () => {
    const d = domainFor({ lo: 200, hi: Infinity }, 100)!
    expect(d.x0).toBeLessThan(Math.log10(100))
    expect(d.x1).toBeGreaterThan(Math.log10(2000))
  })
})

describe('generateTicks', () => {
  const domains = [
    domainFor({ lo: 140, hi: 175 }, 175)!,
    domainFor({ lo: 200, hi: Infinity }, 100)!,
    domainFor({ lo: 0, hi: 50 }, 100)!,
    domainFor({ lo: 215, hi: 238 }, 230)!,
    domainFor({ lo: 1e5, hi: 2e7 }, 2e7)!,
    domainFor({ lo: 0.3, hi: 0.45 }, 0.4)!,
  ]

  for (const width of [288, 448]) {
    it(`keeps label spacing and nesting at ${width}px`, () => {
      for (const d of domains) {
        const { labels, mids, minors } = generateTicks(d, width)
        expect(labels.length).toBeGreaterThanOrEqual(2)
        for (let i = 1; i < labels.length; i++) {
          const gap = positionOf(labels[i], d, width) - positionOf(labels[i - 1], d, width)
          expect(gap).toBeGreaterThanOrEqual(RULER.labelMinPx - 1e-9)
        }
        expect(labels.every((v) => mids.includes(v))).toBe(true)
        expect(mids.every((v) => minors.includes(v))).toBe(true)
        for (const v of minors) {
          expect(Math.log10(v)).toBeGreaterThanOrEqual(d.x0 - 1e-9)
          expect(Math.log10(v)).toBeLessThanOrEqual(d.x1 + 1e-9)
        }
      }
    })
  }

  it('produces round, tape-like values for a narrow range', () => {
    const d = domainFor({ lo: 140, hi: 175 }, 175)!
    const { labels, minors } = generateTicks(d, 343)
    expect(labels.every((v) => v % 5 === 0)).toBe(true)
    expect(minors.length).toBeGreaterThan(labels.length)
  })
})

describe('generateTicks with long labels', () => {
  it('spaces Turkish labels ("20 bin") far enough apart', () => {
    const d = domainFor({ lo: 15000, hi: 30000 }, 20000)!
    const tr = (v: number) => formatTick(v, 'tr')
    for (const width of [288, 343]) {
      const { labels } = generateTicks(d, width, tr)
      expect(labels.length).toBeGreaterThanOrEqual(2)
      for (let i = 1; i < labels.length; i++) {
        const gap = positionOf(labels[i], d, width) - positionOf(labels[i - 1], d, width)
        expect(gap).toBeGreaterThanOrEqual(((tr(labels[i]).length + tr(labels[i - 1]).length) / 2) * 6.7)
      }
    }
  })
})

describe('rangeReadout', () => {
  it('rounds outward so the printed range contains the real one', () => {
    expect(rangeReadout({ lo: 181.6, hi: 240 })).toEqual({ kind: 'range', lo: 180, hi: 240 })
    expect(rangeReadout({ lo: 215.65, hi: 238.35 })).toEqual({ kind: 'range', lo: 215, hi: 239 })
    expect(rangeReadout({ lo: 200, hi: Infinity })).toEqual({ kind: 'over', value: 200 })
    expect(rangeReadout({ lo: 0, hi: 43.7 })).toEqual({ kind: 'under', value: 44 })
    expect(rangeReadout({ lo: 1_234_000, hi: 2_960_000 })).toEqual({ kind: 'range', lo: 1_200_000, hi: 3_000_000 })
    expect(rangeReadout({ lo: 0, hi: Infinity })).toEqual({ kind: 'any' })
  })
})
