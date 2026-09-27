import { describe, expect, it } from 'vitest'
import { LOCALES } from '../core/locale'
import { copyFor, puzzleDateLabel } from './copy'
import { getFeedback } from './feedback'
import { NARROW_NBSP } from './number'

describe('copy', () => {
  it('has every text filled in for every language', () => {
    for (const locale of LOCALES) {
      const t = copyFor(locale)
      for (const [key, value] of Object.entries(t)) {
        if (typeof value === 'string') expect(value.trim(), `${locale}.${key}`).not.toBe('')
      }
      for (const band of Object.values(t.band)) expect(band).not.toBe('')
    }
  })

  it('keeps band labels short enough for a guess row', () => {
    for (const locale of LOCALES) {
      for (const label of Object.values(copyFor(locale).band)) expect(label.length).toBeLessThanOrEqual(12)
    }
  })

  it('formats dates per language', () => {
    // Puzzle 1 is Monday 5 October 2026.
    expect(puzzleDateLabel(1, 'en')).toBe('MON 5 OCT')
    expect(puzzleDateLabel(1, 'tr')).toBe('5 EKİ PZT')
  })

  it('states the rules', () => {
    expect(copyFor('en').rules(5, 0.05)).toBe('5 guesses · within 5% wins')
    expect(copyFor('tr').rules(5, 0.05)).toBe('5 tahmin · %5 tolerans')
  })

  it('renders ruler readouts in Turkish', () => {
    const t = copyFor('tr')
    expect(t.readout({ kind: 'range', lo: 180, hi: 240 }, 'm')).toBe(`180–240${NARROW_NBSP}m`)
    expect(t.readout({ kind: 'over', value: 200 }, 'm')).toBe(`200${NARROW_NBSP}m üzeri`)
    expect(t.readout({ kind: 'under', value: 44 }, 'kg')).toBe(`44${NARROW_NBSP}kg altı`)
    expect(t.readout({ kind: 'answer', value: 8000 }, 'count')).toBe('cevap 8.000')
    expect(t.readout({ kind: 'any' }, 'm')).toBe('her değer olabilir')
    expect(copyFor('en').readout({ kind: 'answer', value: 8000 }, 'count')).toBe('answer 8,000')
  })

  it('announces guesses in the player’s language', () => {
    const r = { value: 100, feedback: getFeedback(100, 227, 0.05) }
    expect(copyFor('en').spokenGuess(r, 0, 'm', 5)).toBe('Guess 1 of 5: 100 metres. More than 2 times off. Go higher.')
    expect(copyFor('tr').spokenGuess(r, 0, 'm', 5)).toBe('Tahmin 1 / 5: 100 metre. 2 kattan fazla uzak. Daha yukarı.')
    expect(copyFor('tr').spokenSolved(3, 8000, 'count')).toBe('3. tahminde bildin. Cevap 8.000.')
  })
})
