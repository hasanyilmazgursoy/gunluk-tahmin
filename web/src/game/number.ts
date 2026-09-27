// Parsing typed or pasted guesses, and formatting numbers for display, per locale.
// The live preview ("= 1,200 m" / "= 1.200 m") is the real safety net for
// ambiguous input.

import { INPUT } from '../config'
import { INTL_LOCALE, type Locale } from '../core/locale'
import type { Deviation } from './feedback'
import { UNITS, type UnitCode } from './units'

export type ParseFailure = 'empty' | 'invalid' | 'nonPositive' | 'tooLarge'
export type ParseResult = { ok: true; value: number } | { ok: false; reason: ParseFailure }

// Built from code points so no invisible characters live in the source.
export const NARROW_NBSP = String.fromCharCode(0x202f)
export const MINUS = String.fromCharCode(0x2212)
const NBSP = String.fromCharCode(0xa0)
const THIN_SPACE = String.fromCharCode(0x2009)
const RIGHT_QUOTE = String.fromCharCode(0x2019)
const COMBINING_DOT = new RegExp(String.fromCharCode(0x307), 'g')
const DOTLESS_I = new RegExp(String.fromCharCode(0x131), 'g')

// Spaces, no-break spaces, thin spaces and apostrophes used as digit grouping.
const GROUPING_CHARS = new RegExp(`[\\s${NBSP}${THIN_SPACE}${NARROW_NBSP}'${RIGHT_QUOTE}]`, 'g')

// Longest first. A bare "m" is never "million": it clashes with metres. In
// Turkish a bare "b" could mean "bin" (thousand), so it is not accepted there.
const SUFFIXES: Record<Locale, ReadonlyArray<[string, number]>> = {
  en: [
    ['thousand', 1e3],
    ['million', 1e6],
    ['billion', 1e9],
    ['mn', 1e6],
    ['bn', 1e9],
    ['k', 1e3],
    ['b', 1e9],
  ],
  tr: [
    ['milyar', 1e9],
    ['milyon', 1e6],
    ['bin', 1e3],
    ['mlr', 1e9],
    ['mr', 1e9],
    ['mn', 1e6],
    ['k', 1e3],
  ],
}

// Lower-cases with the right rules for Turkish (İ → i) and folds "ı" to "i",
// so "MİLYON", "MILYON" and "milyon" all match.
function fold(s: string, locale: Locale): string {
  return s
    .toLocaleLowerCase(INTL_LOCALE[locale])
    .normalize('NFD')
    .replace(COMBINING_DOT, '')
    .replace(DOTLESS_I, 'i')
}

export function parseGuess(input: string, unit?: UnitCode, locale: Locale = 'en'): ParseResult {
  let s = fold(input.replace(GROUPING_CHARS, ''), locale)
  if (s === '') return { ok: false, reason: 'empty' }

  if (unit) {
    const alias = UNITS[unit].aliases.find((a) => s.length > a.length && s.endsWith(a))
    if (alias) s = s.slice(0, -alias.length)
  }

  let multiplier = 1
  for (const [word, factor] of SUFFIXES[locale]) {
    if (s.length > word.length && s.endsWith(word)) {
      multiplier = factor
      s = s.slice(0, -word.length)
      break
    }
  }

  if (s.startsWith('-')) return { ok: false, reason: 'nonPositive' }
  if (!/^[\d.,]+$/.test(s) || !/\d/.test(s)) return { ok: false, reason: 'invalid' }

  const normalized = normalizeSeparators(s, locale)
  if (normalized === null) return { ok: false, reason: 'invalid' }

  const value = Number((Number(normalized) * multiplier).toPrecision(12))
  if (!Number.isFinite(value)) return { ok: false, reason: 'invalid' }
  if (value <= 0) return { ok: false, reason: 'nonPositive' }
  if (value > INPUT.maxValue) return { ok: false, reason: 'tooLarge' }
  return { ok: true, value }
}

// Returns a plain "1234.5" string, or null if the separators make no sense.
function normalizeSeparators(s: string, locale: Locale): string | null {
  const commas = count(s, ',')
  const dots = count(s, '.')

  if (commas > 0 && dots > 0) {
    // Both present: the last one is the decimal separator (any locale).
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
  // "1,200" / "1.200" is ambiguous: read it the way the player's language writes
  // thousands (English "1,200", Turkish "1.200").
  const ambiguous = fracPart.length === 3 && /^[1-9]\d{0,2}$/.test(intPart)
  const thousandsSep = locale === 'tr' ? '.' : ','
  if (ambiguous && sep === thousandsSep) return intPart + fracPart
  // Everything else is a decimal separator: "1,5", "12.34", ".5", "5.".
  return `${intPart || '0'}.${fracPart || '0'}`
}

function count(s: string, ch: string): number {
  let n = 0
  for (const c of s) if (c === ch) n++
  return n
}

const FORMATS: Record<Locale, Intl.NumberFormat> = {
  en: new Intl.NumberFormat(INTL_LOCALE.en, { maximumFractionDigits: 3 }),
  tr: new Intl.NumberFormat(INTL_LOCALE.tr, { maximumFractionDigits: 3 }),
}

export function formatNumber(value: number, locale: Locale = 'en'): string {
  return FORMATS[locale].format(value)
}

export function formatWithUnit(value: number, unit: UnitCode, locale: Locale = 'en'): string {
  const symbol = UNITS[unit].symbol
  return symbol ? `${formatNumber(value, locale)}${NARROW_NBSP}${symbol}` : formatNumber(value, locale)
}

function trimSig(value: number, locale: Locale, digits = 3): string {
  const s = String(Number(value.toPrecision(digits)))
  return locale === 'tr' ? s.replace('.', ',') : s
}

const TICK_SUFFIX: Record<Locale, { k: string; mn: string; bn: string }> = {
  en: { k: 'k', mn: 'mn', bn: 'bn' },
  tr: { k: `${NARROW_NBSP}bin`, mn: `${NARROW_NBSP}mn`, bn: `${NARROW_NBSP}mr` },
}

// Compact labels for ruler ticks: "250k" / "250 bin", "2.5mn" / "2,5 mn".
export function formatTick(value: number, locale: Locale = 'en'): string {
  const suffix = TICK_SUFFIX[locale]
  if (value >= 1e9) return `${trimSig(value / 1e9, locale)}${suffix.bn}`
  if (value >= 1e6) return `${trimSig(value / 1e6, locale)}${suffix.mn}`
  if (value >= 1e4) return `${trimSig(value / 1e3, locale)}${suffix.k}`
  if (value < 1) return trimSig(value, locale)
  return formatNumber(Number(value.toPrecision(6)), locale)
}

function signedPercent(n: number, locale: Locale): string {
  const abs = Math.abs(n)
  const decimals = abs < 1 ? 2 : abs < 10 ? 1 : 0
  const body = new Intl.NumberFormat(INTL_LOCALE[locale], {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  }).format(abs)
  const sign = n < 0 ? MINUS : '+'
  // Turkish writes the percent sign first: "%4,2".
  return locale === 'tr' ? `${sign}%${body}` : `${sign}${body}%`
}

export function formatDeviation(d: Deviation, locale: Locale = 'en'): string {
  switch (d.kind) {
    case 'exact':
      return locale === 'tr' ? 'tam' : 'exact'
    case 'percent':
      return signedPercent(d.percent, locale)
    case 'factor': {
      const f = d.factor < 10 ? Number(d.factor.toFixed(1)) : Math.round(d.factor)
      const factor = `${formatNumber(f, locale)}×`
      if (locale === 'tr') return `${factor} ${d.direction === 'high' ? 'yüksek' : 'düşük'}`
      return `${factor} too ${d.direction}`
    }
  }
}
