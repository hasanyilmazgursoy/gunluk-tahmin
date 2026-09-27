// The keypad's in-progress entry. Pure reducer: the preview and validation always
// come from parseGuess(draftText(draft)), so there is exactly one parser.

import { INPUT } from '../config'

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

export function draftText(d: Draft): string {
  return d.mantissa + d.suffix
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
