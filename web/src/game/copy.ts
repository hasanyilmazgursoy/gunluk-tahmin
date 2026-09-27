// All user-facing wording, in English and Turkish. Dry and specific: no
// exclamation marks. Components read it through useI18n(); pure helpers here
// take the locale explicitly so they stay testable.

import { FEEDBACK, GAME_NAME } from '../config'
import { puzzleDate } from '../core/day'
import { INTL_LOCALE, type Locale } from '../core/locale'
import type { Suffix } from './draft'
import type { Deviation, Interval } from './feedback'
import { type ParseFailure, formatDeviation, formatNumber, formatWithUnit } from './number'
import type { Readout } from './ruler'
import type { Band, Direction, GuessResult } from './types'
import { UNITS, type UnitCode } from './units'

export interface Copy {
  locale: Locale
  title: string
  // Chrome
  statistics: string
  puzzleAria: (n: number) => string
  rules: (maxGuesses: number, tolerance: number) => string
  date: (n: number) => string
  close: string
  language: string
  // Puzzle card
  figure: string
  photo: string
  answerIn: (unit: UnitCode) => string | null
  // Ruler
  scale: string
  rulerHint: string
  readout: (r: Readout, unit: UnitCode) => string
  // Guesses and entry
  guesses: string
  band: Record<Band, string>
  direction: Record<Direction, string>
  deviation: (d: Deviation) => string
  placeholder: string
  hint: (unit: UnitCode) => string
  parseError: Record<ParseFailure, string>
  alreadyGuessed: string
  tooLongToPaste: string
  guessAria: (index: number, total: number) => string
  currentGuess: string
  // Keypad
  numberPad: string
  decimalKey: string
  decimalName: string
  deleteName: string
  suffixName: Record<Exclude<Suffix, ''>, string>
  submit: string
  // Result
  solvedIn: (attempts: number) => string
  notThisTime: string
  note: string
  source: string
  resized: string
  share: string
  nextPuzzleIn: string
  copied: string
  copyResult: string
  resultText: string
  // Statistics
  played: string
  winPercent: string
  streak: string
  maxStreak: string
  distribution: string
  winsIn: (count: number, attempts: number) => string
  privacy: string
  // Notices
  noteLabel: string
  storageLost: string
  invalidLink: string
  newPuzzle: string
  isOut: (issue: string) => string
  go: string
  archive: string
  notCounted: (issue: string) => string
  playToday: (issue: string) => string
  unlocksIn: string
  notOutYet: (issue: string) => string
  startsIn: string
  firstPuzzle: string
  allForNow: string
  moreComing: string
  // Screen-reader announcements
  spokenGuess: (r: GuessResult, index: number, unit: UnitCode, total: number) => string
  spokenRange: (range: Interval, unit: UnitCode) => string
  spokenSolved: (attempts: number, answer: number, unit: UnitCode) => string
  spokenLost: (answer: number, unit: UnitCode) => string
}

export const issueNumber = (n: number) => String(n).padStart(3, '0')
export const rowIndex = (i: number) => String(i + 1).padStart(2, '0')

const nearPercent = Math.round((FEEDBACK.veryCloseRatio - 1) * 100)
const closeTimes = FEEDBACK.closeRatio
const percentOf = (tolerance: number) => Math.round(tolerance * 100)
const round3 = (v: number) => Number(v.toPrecision(3))

function capitalize(s: string, locale: Locale): string {
  return s.charAt(0).toLocaleUpperCase(INTL_LOCALE[locale]) + s.slice(1)
}

function spoken(value: number, unit: UnitCode, locale: Locale): string {
  return `${formatNumber(value, locale)} ${UNITS[unit].names[locale]}`.trim()
}

const DATE_FORMATS: Record<Locale, Intl.DateTimeFormat> = {
  en: new Intl.DateTimeFormat(INTL_LOCALE.en, { weekday: 'short', day: 'numeric', month: 'short', timeZone: 'UTC' }),
  tr: new Intl.DateTimeFormat(INTL_LOCALE.tr, { weekday: 'short', day: 'numeric', month: 'short', timeZone: 'UTC' }),
}

// "MON 5 OCT" / "5 EKİ PZT" for the calendar day puzzle n belongs to.
export function puzzleDateLabel(n: number, locale: Locale): string {
  const { y, m, d } = puzzleDate(n)
  const parts = DATE_FORMATS[locale].formatToParts(new Date(Date.UTC(y, m, d)))
  const get = (type: string) => parts.find((p) => p.type === type)?.value.replace('.', '') ?? ''
  const text =
    locale === 'tr' ? `${get('day')} ${get('month')} ${get('weekday')}` : `${get('weekday')} ${get('day')} ${get('month')}`
  return text.toLocaleUpperCase(INTL_LOCALE[locale])
}

const EN: Copy = {
  locale: 'en',
  title: `${GAME_NAME} — one photo, one number, five guesses`,
  statistics: 'Statistics',
  puzzleAria: (n) => `Puzzle ${n}`,
  rules: (max, tolerance) => `${max} guesses · within ${percentOf(tolerance)}% wins`,
  date: (n) => puzzleDateLabel(n, 'en'),
  close: 'Close',
  language: 'Language',
  figure: 'FIG.',
  photo: 'Photo',
  answerIn: (unit) => (UNITS[unit].names.en ? `Answer in ${UNITS[unit].names.en}` : null),
  scale: 'Scale',
  rulerHint: 'Each guess narrows the tape.',
  readout: (r, unit) => {
    switch (r.kind) {
      case 'any':
        return 'any value'
      case 'over':
        return `over ${formatWithUnit(r.value, unit)}`
      case 'under':
        return `under ${formatWithUnit(r.value, unit)}`
      case 'range':
        return `${formatNumber(r.lo)}–${formatWithUnit(r.hi, unit)}`
      case 'answer':
        return `answer ${formatWithUnit(r.value, unit)}`
    }
  },
  guesses: 'Guesses',
  band: { hit: 'solved', near: `within ${nearPercent}%`, close: `within ${closeTimes}×`, far: `over ${closeTimes}× off` },
  direction: { higher: 'higher', lower: 'lower' },
  deviation: (d) => formatDeviation(d, 'en'),
  placeholder: 'Type a number',
  hint: (unit) => (UNITS[unit].symbol ? `guess in ${UNITS[unit].symbol}` : 'guess a number'),
  parseError: {
    empty: 'enter a number',
    invalid: 'not a number',
    nonPositive: 'enter a number above 0',
    tooLarge: 'too large',
  },
  alreadyGuessed: 'already guessed',
  tooLongToPaste: 'too long to paste',
  guessAria: (index, total) => `Guess ${index} of ${total}`,
  currentGuess: 'Current guess',
  numberPad: 'Number pad',
  decimalKey: '.',
  decimalName: 'decimal point',
  deleteName: 'delete',
  suffixName: { k: 'thousand', mn: 'million', bn: 'billion' },
  submit: 'Guess',
  solvedIn: (attempts) => `Solved in ${attempts}`,
  notThisTime: 'Not this time',
  note: 'Note',
  source: 'Source',
  resized: 'resized',
  share: 'Share result',
  nextPuzzleIn: 'Next puzzle in',
  copied: 'Copied to clipboard',
  copyResult: 'Copy your result',
  resultText: 'Result text',
  played: 'Played',
  winPercent: 'Win %',
  streak: 'Streak',
  maxStreak: 'Max',
  distribution: 'Guess distribution',
  winsIn: (count, attempts) => `${count} ${count === 1 ? 'win' : 'wins'} in ${attempts}`,
  privacy: 'No accounts, no tracking. Stats live on this device only.',
  noteLabel: 'Note',
  storageLost: 'Progress won’t be saved in this browser.',
  invalidLink: 'That puzzle link isn’t valid. Showing today’s puzzle.',
  newPuzzle: 'New puzzle',
  isOut: (issue) => `${issue} is out.`,
  go: 'Go',
  archive: 'Archive',
  notCounted: (issue) => `${issue} doesn’t count toward your streak.`,
  playToday: (issue) => `Play today’s ${issue}`,
  unlocksIn: 'Unlocks in',
  notOutYet: (issue) => `${issue} isn’t out yet.`,
  startsIn: 'Starts in',
  firstPuzzle: 'The first puzzle goes live at midnight, your time.',
  allForNow: 'That’s all for now',
  moreComing: 'New puzzles are on the way.',
  spokenGuess: (r, index, unit, total) => {
    const band: Record<Band, string> = {
      hit: 'solved',
      near: `within ${nearPercent} percent`,
      close: `within ${closeTimes} times`,
      far: `more than ${closeTimes} times off`,
    }
    const dir = r.feedback.direction ? ` Go ${r.feedback.direction}.` : ''
    return `Guess ${index + 1} of ${total}: ${spoken(r.value, unit, 'en')}. ${capitalize(band[r.feedback.band], 'en')}.${dir}`
  },
  spokenRange: (range, unit) => {
    const hasLo = range.lo > 0
    const hasHi = Number.isFinite(range.hi)
    const lo = spoken(round3(range.lo), unit, 'en')
    const hi = spoken(round3(range.hi), unit, 'en')
    if (hasLo && hasHi) return `Possible range ${lo} to ${hi}.`
    if (hasLo) return `Possible range above ${lo}.`
    if (hasHi) return `Possible range below ${hi}.`
    return 'Any value is possible.'
  },
  spokenSolved: (attempts, answer, unit) =>
    `Solved in ${attempts}. The answer is ${spoken(answer, unit, 'en')}.`,
  spokenLost: (answer, unit) => `Not this time. The answer is ${spoken(answer, unit, 'en')}.`,
}

const TR: Copy = {
  locale: 'tr',
  title: `${GAME_NAME} — bir fotoğraf, bir sayı, beş tahmin`,
  statistics: 'İstatistik',
  puzzleAria: (n) => `Bulmaca ${n}`,
  rules: (max, tolerance) => `${max} tahmin · %${percentOf(tolerance)} tolerans`,
  date: (n) => puzzleDateLabel(n, 'tr'),
  close: 'Kapat',
  language: 'Dil',
  figure: 'ŞEKİL',
  photo: 'Fotoğraf',
  answerIn: (unit) => (UNITS[unit].names.tr ? `Cevap ${UNITS[unit].names.tr} cinsinden` : null),
  scale: 'Ölçek',
  rulerHint: 'Her tahmin şeridi daraltır.',
  readout: (r, unit) => {
    switch (r.kind) {
      case 'any':
        return 'her değer olabilir'
      case 'over':
        return `${formatWithUnit(r.value, unit, 'tr')} üzeri`
      case 'under':
        return `${formatWithUnit(r.value, unit, 'tr')} altı`
      case 'range':
        return `${formatNumber(r.lo, 'tr')}–${formatWithUnit(r.hi, unit, 'tr')}`
      case 'answer':
        return `cevap ${formatWithUnit(r.value, unit, 'tr')}`
    }
  },
  guesses: 'Tahminler',
  band: { hit: 'bildin', near: `%${nearPercent} içinde`, close: `${closeTimes}× içinde`, far: `${closeTimes}× dışında` },
  direction: { higher: 'yukarı', lower: 'aşağı' },
  deviation: (d) => formatDeviation(d, 'tr'),
  placeholder: 'Bir sayı yaz',
  hint: (unit) => (UNITS[unit].symbol ? `tahmin (${UNITS[unit].symbol})` : 'bir sayı tahmin et'),
  parseError: {
    empty: 'bir sayı gir',
    invalid: 'sayı değil',
    nonPositive: '0’dan büyük bir sayı gir',
    tooLarge: 'çok büyük',
  },
  alreadyGuessed: 'bunu zaten denedin',
  tooLongToPaste: 'yapıştırmak için çok uzun',
  guessAria: (index, total) => `Tahmin ${index} / ${total}`,
  currentGuess: 'Şu anki tahmin',
  numberPad: 'Sayı tuşları',
  decimalKey: ',',
  decimalName: 'ondalık virgül',
  deleteName: 'sil',
  suffixName: { k: 'bin', mn: 'milyon', bn: 'milyar' },
  submit: 'Dene',
  solvedIn: (attempts) => `${attempts} tahminde bildin`,
  notThisTime: 'Bu sefer olmadı',
  note: 'Not',
  source: 'Kaynak',
  resized: 'küçültüldü',
  share: 'Sonucu paylaş',
  nextPuzzleIn: 'Yeni bulmacaya',
  copied: 'Panoya kopyalandı',
  copyResult: 'Sonucunu kopyala',
  resultText: 'Sonuç metni',
  played: 'Oynanan',
  winPercent: 'Kazanma %',
  streak: 'Seri',
  maxStreak: 'En uzun',
  distribution: 'Tahmin dağılımı',
  winsIn: (count, attempts) => `${attempts} tahminde ${count} galibiyet`,
  privacy: 'Hesap yok, takip yok. İstatistikler yalnızca bu cihazda tutulur.',
  noteLabel: 'Not',
  storageLost: 'İlerlemen bu tarayıcıda kaydedilmeyecek.',
  invalidLink: 'Bu bulmaca linki geçersiz. Bugünün bulmacası gösteriliyor.',
  newPuzzle: 'Yeni bulmaca',
  isOut: (issue) => `${issue} yayında.`,
  go: 'Git',
  archive: 'Arşiv',
  notCounted: (issue) => `${issue} serine sayılmaz.`,
  playToday: (issue) => `Bugünün bulmacası · ${issue}`,
  unlocksIn: 'Açılmasına',
  notOutYet: (issue) => `${issue} henüz yayında değil.`,
  startsIn: 'Başlamasına',
  firstPuzzle: 'İlk bulmaca senin saatinle gece yarısı açılır.',
  allForNow: 'Şimdilik bu kadar',
  moreComing: 'Yeni bulmacalar yolda.',
  spokenGuess: (r, index, unit, total) => {
    const band: Record<Band, string> = {
      hit: 'bildin',
      near: `yüzde ${nearPercent} içinde`,
      close: `${closeTimes} kat içinde`,
      far: `${closeTimes} kattan fazla uzak`,
    }
    const dir = r.feedback.direction === 'higher' ? ' Daha yukarı.' : r.feedback.direction === 'lower' ? ' Daha aşağı.' : ''
    return `Tahmin ${index + 1} / ${total}: ${spoken(r.value, unit, 'tr')}. ${capitalize(band[r.feedback.band], 'tr')}.${dir}`
  },
  spokenRange: (range, unit) => {
    const hasLo = range.lo > 0
    const hasHi = Number.isFinite(range.hi)
    const lo = spoken(round3(range.lo), unit, 'tr')
    const hi = spoken(round3(range.hi), unit, 'tr')
    if (hasLo && hasHi) return `Olası aralık ${lo} ile ${hi} arası.`
    if (hasLo) return `Olası aralık ${lo} üzeri.`
    if (hasHi) return `Olası aralık ${hi} altı.`
    return 'Her değer olabilir.'
  },
  spokenSolved: (attempts, answer, unit) => `${attempts}. tahminde bildin. Cevap ${spoken(answer, unit, 'tr')}.`,
  spokenLost: (answer, unit) => `Bu sefer olmadı. Cevap ${spoken(answer, unit, 'tr')}.`,
}

const COPY: Record<Locale, Copy> = { en: EN, tr: TR }

export function copyFor(locale: Locale): Copy {
  return COPY[locale]
}
