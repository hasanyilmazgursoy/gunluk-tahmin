// User-facing wording in one place. Dry and specific: no exclamation marks.

import { FEEDBACK, MAX_GUESSES } from '../config'
import { puzzleDate } from '../core/day'
import type { Interval } from './feedback'
import { formatNumber } from './number'
import type { Band, Direction, GuessResult } from './types'
import { UNITS, type UnitCode } from './units'

const nearPercent = Math.round((FEEDBACK.veryCloseRatio - 1) * 100)

export const BAND_LABEL: Record<Band, string> = {
  hit: 'solved',
  near: `within ${nearPercent}%`,
  close: `within ${FEEDBACK.closeRatio}×`,
  far: `over ${FEEDBACK.closeRatio}× off`,
}

const BAND_SPOKEN: Record<Band, string> = {
  hit: 'solved',
  near: `within ${nearPercent} percent`,
  close: `within ${FEEDBACK.closeRatio} times`,
  far: `more than ${FEEDBACK.closeRatio} times off`,
}

export const DIRECTION_LABEL: Record<Direction, string> = { higher: 'higher', lower: 'lower' }
export const DIRECTION_ARROW: Record<Direction, string> = { higher: '↑', lower: '↓' }

export function spokenValue(value: number, unit: UnitCode): string {
  const name = UNITS[unit].name
  return name ? `${formatNumber(value)} ${name}` : formatNumber(value)
}

export function spokenGuess(r: GuessResult, index: number, unit: UnitCode, total: number): string {
  const dir = r.feedback.direction ? ` Go ${r.feedback.direction}.` : ''
  return `Guess ${index + 1} of ${total}: ${spokenValue(r.value, unit)}. ${capitalize(BAND_SPOKEN[r.feedback.band])}.${dir}`
}

export function spokenRange(range: Interval, unit: UnitCode): string {
  const hasLo = range.lo > 0
  const hasHi = Number.isFinite(range.hi)
  if (hasLo && hasHi) return `Possible range ${spokenValue(round3(range.lo), unit)} to ${spokenValue(round3(range.hi), unit)}.`
  if (hasLo) return `Possible range above ${spokenValue(round3(range.lo), unit)}.`
  if (hasHi) return `Possible range below ${spokenValue(round3(range.hi), unit)}.`
  return 'Any value is possible.'
}

const round3 = (v: number) => Number(v.toPrecision(3))
const capitalize = (s: string) => s.charAt(0).toUpperCase() + s.slice(1)

export const issueNumber = (n: number) => String(n).padStart(3, '0')
export const rowIndex = (i: number) => String(i + 1).padStart(2, '0')

const DATE_PARTS = new Intl.DateTimeFormat('en-US', {
  weekday: 'short',
  day: 'numeric',
  month: 'short',
  timeZone: 'UTC',
})

// "SAT 27 SEP" for the calendar day puzzle n belongs to.
export function puzzleDateLabel(n: number): string {
  const { y, m, d } = puzzleDate(n)
  const parts = DATE_PARTS.formatToParts(new Date(Date.UTC(y, m, d)))
  const get = (type: string) => parts.find((p) => p.type === type)?.value ?? ''
  return `${get('weekday')} ${get('day')} ${get('month')}`.toUpperCase()
}

export function rulesLine(tolerance: number): string {
  return `${MAX_GUESSES} guesses · within ${Math.round(tolerance * 100)}% wins`
}
