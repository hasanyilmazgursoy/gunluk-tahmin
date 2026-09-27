// The keypad's in-progress entry. Pure reducer. The draft is stored in a fixed
// internal form ("12.5" + "k") and only rendered per locale ("12,5 bin"), so the
// keypad never meets the "1.200 or 1,200?" ambiguity that typed text has.

import { INPUT } from '../config'
import type { Locale } from '../core/locale'
import { NARROW_NBSP, type ParseResult } from './number'

export type Suffix = '' | 'k' | 'mn' | 'bn'

export interface Draft {
  mantissa: string
  suffix: Suffix
}

export type DraftAction =
  | { type: 'digit'; digit: string }
  | { type: 'dot' }
  | { type: 'back' }
  | { type: 'clear' }
  | { type: 'suffix'; suffix: Exclude<Suffix, ''> }
  | { type: 'set'; draft: Draft }

export const EMPTY_DRAFT: Draft = { mantissa: '', suffix: '' }

interface Limits {
  maxChars: number
  maxDecimals: number
}

export function draftReducer(state: Draft, action: DraftAction, limits: Limits = INPUT): Draft {
  const { mantissa, suffix } = state
  switch (action.type) {
    case 'digit': {
      if (!/^\d$/.test(action.digit)) return state
      if (mantissa === '0') return { ...state, mantissa: action.digit }
      if (mantissa.length >= limits.maxChars) return state
      const dot = mantissa.indexOf('.')
      if (dot >= 0 && mantissa.length - dot - 1 >= limits.maxDecimals) return state
      return { ...state, mantissa: mantissa + action.digit }
    }
    case 'dot': {
      if (mantissa.includes('.')) return state
      if (mantissa === '') return { ...state, mantissa: '0.' }
      if (mantissa.length >= limits.maxChars) return state
      return { ...state, mantissa: `${mantissa}.` }
    }
    case 'back':
      if (suffix) return { ...state, suffix: '' }
      return { ...state, mantissa: mantissa.slice(0, -1) }
    case 'clear':
      return EMPTY_DRAFT
    case 'suffix': {
      if (!(Number(mantissa) > 0)) return state
      return { ...state, suffix: suffix === action.suffix ? '' : action.suffix }
    }
    case 'set':
      return action.draft
  }
}

const MULTIPLIER: Record<Suffix, number> = { '': 1, k: 1e3, mn: 1e6, bn: 1e9 }

// The draft's numeric value, with the same failure reasons as parseGuess.
export function draftValue(d: Draft): ParseResult {
  if (d.mantissa === '') return { ok: false, reason: 'empty' }
  const base = Number(d.mantissa)
  if (!Number.isFinite(base)) return { ok: false, reason: 'invalid' }
  const value = Number((base * MULTIPLIER[d.suffix]).toPrecision(12))
  if (value <= 0) return { ok: false, reason: 'nonPositive' }
  if (value > INPUT.maxValue) return { ok: false, reason: 'tooLarge' }
  return { ok: true, value }
}

export const SUFFIX_LABEL: Record<Locale, Record<Exclude<Suffix, ''>, string>> = {
  en: { k: 'k', mn: 'mn', bn: 'bn' },
  tr: { k: 'bin', mn: 'mn', bn: 'mr' },
}

// What the entry row shows: "12.5k" in English, "12,5 bin" in Turkish.
export function draftDisplay(d: Draft, locale: Locale): string {
  const mantissa = locale === 'tr' ? d.mantissa.replace('.', ',') : d.mantissa
  if (!d.suffix) return mantissa
  const label = SUFFIX_LABEL[locale][d.suffix]
  return locale === 'tr' ? `${mantissa}${NARROW_NBSP}${label}` : `${mantissa}${label}`
}

const SCALES: ReadonlyArray<[Exclude<Suffix, ''>, number]> = [
  ['bn', 1e9],
  ['mn', 1e6],
  ['k', 1e3],
]

// Turns a pasted value into the most compact draft the keypad can show, or null
// if it does not fit the keypad's limits.
export function draftFromValue(value: number, limits: Limits = INPUT): Draft | null {
  const fits = (m: string) => {
    const dot = m.indexOf('.')
    return m.length <= limits.maxChars && (dot < 0 || m.length - dot - 1 <= limits.maxDecimals)
  }
  const plain = String(value)
  if (!plain.includes('e') && fits(plain)) return { mantissa: plain, suffix: '' }
  for (const [suffix, scale] of SCALES) {
    if (value < scale) continue
    const m = String(Number((value / scale).toPrecision(12)))
    if (!m.includes('e') && fits(m)) return { mantissa: m, suffix }
  }
  return null
}
