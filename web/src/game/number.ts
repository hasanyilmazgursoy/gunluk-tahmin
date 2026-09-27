// Parsing typed or pasted guesses, and formatting numbers for display.
// English conventions by default; the live preview ("= 1,200 m") is the real
// safety net for ambiguous input.

import { INPUT } from '../config'
import type { Deviation } from './feedback'
import { UNITS, type UnitCode } from './units'

export type ParseFailure = 'empty' | 'invalid' | 'nonPositive' | 'tooLarge'
export type ParseResult = { ok: true; value: number } | { ok: false; reason: ParseFailure }

// Spaces, no-break spaces, thin spaces and apostrophes used as digit grouping.
const GROUPING_CHARS = /[\s   '’]/g

// A bare "m" is not "million": it clashes with metres.
const SUFFIXES: ReadonlyArray<[string, number]> = [
  ['thousand', 1e3],
  ['million', 1e6],
  ['billion', 1e9],
  ['mn', 1e6],
  ['bn', 1e9],
  ['k', 1e3],
  ['b', 1e9],
]

export function parseGuess(input: string, unit?: UnitCode): ParseResult {
  let s = input.replace(GROUPING_CHARS, '').toLowerCase()
  if (s === '') return { ok: false, reason: 'empty' }

  if (unit) {
    const alias = UNITS[unit].aliases.find((a) => s.length > a.length && s.endsWith(a))
    if (alias) s = s.slice(0, -alias.length)
  }

  let multiplier = 1
  for (const [word, factor] of SUFFIXES) {
    if (s.length > word.length && s.endsWith(word)) {
      multiplier = factor
      s = s.slice(0, -word.length)
      break
    }
  }

  if (s.startsWith('-')) return { ok: false, reason: 'nonPositive' }
  if (!/^[\d.,]+$/.test(s) || !/\d/.test(s)) return { ok: false, reason: 'invalid' }

  const normalized = normalizeSeparators(s)
  if (normalized === null) return { ok: false, reason: 'invalid' }

  const value = Number((Number(normalized) * multiplier).toPrecision(12))
  if (!Number.isFinite(value)) return { ok: false, reason: 'invalid' }
  if (value <= 0) return { ok: false, reason: 'nonPositive' }
  if (value > INPUT.maxValue) return { ok: false, reason: 'tooLarge' }
  return { ok: true, value }
}

// Returns a plain "1234.5" string, or null if the separators make no sense.
function normalizeSeparators(s: string): string | null {
  const commas = count(s, ',')
  const dots = count(s, '.')

  if (commas > 0 && dots > 0) {
    // Both present: the last one is the decimal point.
    const decimal = s.lastIndexOf(',') > s.lastIndexOf('.') ? ',' : '.'
    const grouping = decimal === ',' ? '.' : ','
    const stripped = s.split(grouping).join('')
    if (count(stripped, decimal) !== 1) return null
    return stripped.replace(decimal, '.')
  }

  const sep = commas > 0 ? ',' : dots > 0 ? '.' : null
  if (sep === null) return s
  const occurrences = sep === ',' ? commas : dots
  // Several of one separator: digit grouping (also accepts Indian 1,23,456).
  if (occurrences > 1) return s.split(sep).join('')

  const [intPart, fracPart] = s.split(sep)
  // "1,200" / "1.200": ambiguous. Read the English way.
  const ambiguous = fracPart.length === 3 && /^[1-9]\d{0,2}$/.test(intPart)
  if (ambiguous && sep === ',') return intPart + fracPart
  // Everything else is a decimal separator: "1,5", "12.34", ".5", "5.".
  return `${intPart || '0'}.${fracPart || '0'}`
}

function count(s: string, ch: string): number {
  let n = 0
  for (const c of s) if (c === ch) n++
  return n
}

const MINUS = '−'
const NARROW_NBSP = ' '

const plainFormat = new Intl.NumberFormat('en-US', { maximumFractionDigits: 3 })

export function formatNumber(value: number): string {
  return plainFormat.format(value)
}

export function formatWithUnit(value: number, unit: UnitCode): string {
  const symbol = UNITS[unit].symbol
  return symbol ? `${formatNumber(value)}${NARROW_NBSP}${symbol}` : formatNumber(value)
}

function trimSig(value: number, digits = 3): string {
  return String(Number(value.toPrecision(digits)))
}

// Compact labels for ruler ticks: "0.25", "1,500", "250k", "2.5mn", "1bn".
export function formatTick(value: number): string {
  if (value >= 1e9) return `${trimSig(value / 1e9)}bn`
  if (value >= 1e6) return `${trimSig(value / 1e6)}mn`
  if (value >= 1e4) return `${trimSig(value / 1e3)}k`
  if (value < 1) return trimSig(value)
  return formatNumber(Number(value.toPrecision(6)))
}

function withSign(n: number, decimals: number): string {
  const body = Math.abs(n).toFixed(decimals)
  return n < 0 ? `${MINUS}${body}` : `+${body}`
}

export function formatDeviation(d: Deviation): string {
  switch (d.kind) {
    case 'exact':
      return 'exact'
    case 'percent': {
      const abs = Math.abs(d.percent)
      const decimals = abs < 1 ? 2 : abs < 10 ? 1 : 0
      return `${withSign(d.percent, decimals)}%`
    }
    case 'factor': {
      const f = d.factor < 10 ? String(Number(d.factor.toFixed(1))) : String(Math.round(d.factor))
      return `${f}× too ${d.direction}`
    }
  }
}
