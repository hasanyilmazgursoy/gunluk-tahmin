import { describe, expect, it } from 'vitest'
import { FEEDBACK } from '../config'
import {
  boundsFor,
  deviationOf,
  evaluateGame,
  feasibleInterval,
  getFeedback,
  isWin,
  toleranceOf,
} from './feedback'
import type { GuessResult } from './types'

const T = 0.05

describe('isWin', () => {
  it('uses a percentage of the answer on both sides', () => {
    expect(isWin(95, 100, T)).toBe(true)
    expect(isWin(105, 100, T)).toBe(true)
    expect(isWin(94.9, 100, T)).toBe(false)
    expect(isWin(105.1, 100, T)).toBe(false)
  })

  it('absorbs float noise at the boundary', () => {
    expect(isWin(346.5, 330, T)).toBe(true)
    expect(isWin(313.5, 330, T)).toBe(true)
  })

  it('honours a per-puzzle tolerance', () => {
    expect(toleranceOf({})).toBe(FEEDBACK.defaultTolerance)
    expect(toleranceOf({ tolerance: 0.1 })).toBe(0.1)
    expect(isWin(109, 100, 0.1)).toBe(true)
  })
})

describe('getFeedback', () => {
  const fb = (g: number) => getFeedback(g, 100, T)

  it('checks the win before the bands', () => {
    expect(fb(100)).toEqual({ band: 'hit', direction: null })
    expect(fb(104)).toEqual({ band: 'hit', direction: null })
  })

  it('assigns bands by symmetric ratio, inclusive at the thresholds', () => {
    expect(fb(125)).toEqual({ band: 'near', direction: 'lower' })
    expect(fb(80)).toEqual({ band: 'near', direction: 'higher' })
    expect(fb(126).band).toBe('close')
    expect(fb(200)).toEqual({ band: 'close', direction: 'lower' })
    expect(fb(50)).toEqual({ band: 'close', direction: 'higher' })
    expect(fb(201).band).toBe('far')
    expect(fb(49).band).toBe('far')
  })

  it('treats 2x and 0.5x the same way', () => {
    expect(getFeedback(300, 150, T).band).toBe(getFeedback(75, 150, T).band)
  })

  it('works at extreme magnitudes', () => {
    expect(getFeedback(0.004, 0.004, T).band).toBe('hit')
    expect(getFeedback(8.8e6, 1e6, T)).toEqual({ band: 'far', direction: 'lower' })
  })

  it('keeps the near band non-empty for every allowed tolerance', () => {
    expect(FEEDBACK.veryCloseRatio).toBeGreaterThan(1 / (1 - FEEDBACK.maxTolerance))
  })
})

// Deterministic PRNG so failures are reproducible.
function mulberry32(seed: number) {
  return () => {
    seed |= 0
    seed = (seed + 0x6d2b79f5) | 0
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

describe('boundsFor (property)', () => {
  const rand = mulberry32(42)
  const cases = Array.from({ length: 100_000 }, () => {
    const a = 10 ** (-2 + rand() * 11) // log-uniform in [1e-2, 1e9]
    const g = a * 10 ** (-3 + rand() * 6) // within 1000x either way
    const t = [0.03, 0.05, 0.1, 0.15][Math.floor(rand() * 4)]
    return { a, g, t }
  })

  it('always contains the answer', () => {
    for (const { a, g, t } of cases) {
      const b = boundsFor(g, getFeedback(g, a, t), t)
      expect(a).toBeGreaterThanOrEqual(b.lo * (1 - 1e-9))
      expect(a).toBeLessThanOrEqual(b.hi * (1 + 1e-9))
    }
  })

  it('is tight: answers just outside get different feedback', () => {
    for (const { a, g, t } of cases.slice(0, 5_000)) {
      const f = getFeedback(g, a, t)
      const b = boundsFor(g, f, t)
      const same = (x: number) => {
        const o = getFeedback(g, x, t)
        return o.band === f.band && o.direction === f.direction
      }
      if (b.lo > 0) expect(same(b.lo * (1 - 1e-6))).toBe(false)
      if (Number.isFinite(b.hi)) expect(same(b.hi * (1 + 1e-6))).toBe(false)
    }
  })
})

describe('feasibleInterval', () => {
  it('is unbounded before any guess', () => {
    expect(feasibleInterval([], T)).toEqual({ lo: 0, hi: Infinity })
  })

  it('intersects constraints and always contains the answer', () => {
    const rand = mulberry32(7)
    for (let i = 0; i < 5_000; i++) {
      const a = 10 ** (rand() * 7)
      const results: GuessResult[] = []
      for (let k = 0; k < 5; k++) {
        const g = a * 10 ** (-2 + rand() * 4)
        results.push({ value: g, feedback: getFeedback(g, a, T) })
      }
      const f = feasibleInterval(results, T)
      expect(a).toBeGreaterThanOrEqual(f.lo * (1 - 1e-9))
      expect(a).toBeLessThanOrEqual(f.hi * (1 + 1e-9))
    }
  })

  it('narrows with each guess', () => {
    const a = 227
    const r = (g: number): GuessResult => ({ value: g, feedback: getFeedback(g, a, T) })
    const f1 = feasibleInterval([r(100)], T)
    const f2 = feasibleInterval([r(100), r(300)], T)
    expect(f1).toEqual({ lo: 200, hi: Infinity })
    expect(f2.lo).toBe(200)
    expect(f2.hi).toBeCloseTo(300 / 1.25)
  })
})

describe('evaluateGame', () => {
  it('wins on the guess that hits', () => {
    const e = evaluateGame([100, 200, 226], 227, T)
    expect(e.status).toBe('won')
    expect(e.results).toHaveLength(3)
  })

  it('loses after the guess limit', () => {
    expect(evaluateGame([1, 2, 3, 4, 5], 227, T).status).toBe('lost')
  })

  it('is still playing below the limit', () => {
    expect(evaluateGame([1, 2], 227, T).status).toBe('playing')
    expect(evaluateGame([], 227, T).status).toBe('playing')
  })

  it('ignores guesses after a hit or beyond the limit', () => {
    expect(evaluateGame([227, 1, 2], 227, T).results).toHaveLength(1)
    expect(evaluateGame([1, 2, 3, 4, 5, 227], 227, T)).toMatchObject({ status: 'lost' })
  })
})

describe('deviationOf', () => {
  it('reports exact, percent within 2x, factor beyond', () => {
    expect(deviationOf(227, 227)).toEqual({ kind: 'exact' })
    expect(deviationOf(236.534, 227)).toMatchObject({ kind: 'percent' })
    expect(deviationOf(454, 227)).toMatchObject({ kind: 'percent', percent: 100 })
    expect(deviationOf(800, 100)).toEqual({ kind: 'factor', factor: 8, direction: 'high' })
    expect(deviationOf(25, 100)).toEqual({ kind: 'factor', factor: 4, direction: 'low' })
  })
})
