import { FEEDBACK } from '../config'
import type { Locale } from '../core/locale'
import { safeExternalUrl } from '../core/safeUrl'
import data from '../data/puzzles.json'
import { formatNumber } from './number'
import type { Puzzle, PuzzleText } from './types'
import { isUnitCode } from './units'

// Puzzle number n is PUZZLES[n - 1]. Append-only after launch: reordering or
// removing entries breaks share links and saved progress.
export const PUZZLES = data as Puzzle[]

export function puzzleAt(n: number): Puzzle | undefined {
  return Number.isInteger(n) && n >= 1 ? PUZZLES[n - 1] : undefined
}

export function localizedText(p: Puzzle, locale: Locale): PuzzleText {
  if (locale === 'tr' && p.tr) return p.tr
  return { question: p.question, alt: p.image.alt, fact: p.fact }
}

const PUZZLE_ID = /^[a-z0-9][a-z0-9-]{0,63}$/
const LICENSE = /^(CC0|Public domain|CC BY(-SA)? \d\.\d)$/
const IMAGE_SRC = /^\/images\/p\d{2,4}\.webp$/

// Returns a list of problems; empty means valid. Run by the content test for the
// bundled data, and reused for API data in phase 2.
export function validatePuzzle(p: Puzzle): string[] {
  const problems: string[] = []
  const check = (ok: boolean, message: string) => {
    if (!ok) problems.push(message)
  }

  check(PUZZLE_ID.test(p.id), 'id must be a lowercase slug')
  check(p.question.trim().length > 0, 'question is empty')
  check(isUnitCode(p.unit), `unknown unit ${p.unit}`)
  check(Number.isFinite(p.answer) && p.answer > 0, 'answer must be a positive number')
  if (p.tolerance !== undefined) {
    // The ruler maths needs tolerance < 1 - 1/veryCloseRatio.
    check(p.tolerance > 0 && p.tolerance <= FEEDBACK.maxTolerance, `tolerance above ${FEEDBACK.maxTolerance}`)
  }
  check(p.shareEmoji.length > 0, 'shareEmoji is empty')
  check(p.fact.trim().length > 0, 'fact is empty')

  const img = p.image
  check(IMAGE_SRC.test(img.src), 'image src must be /images/pNN.webp (neutral name)')
  check(img.width > 0 && img.height > 0, 'image size missing')
  check(img.alt.trim().length > 0, 'alt text is empty')
  check(img.author.trim().length > 0, 'author is empty')
  check(LICENSE.test(img.license), `license not allowed: ${img.license}`)
  check(img.license === 'Public domain' || !!img.licenseUrl, 'licenseUrl required for CC licenses')
  if (img.licenseUrl) check(safeExternalUrl(img.licenseUrl) !== null, 'licenseUrl not allowed')
  if (img.authorUrl) check(safeExternalUrl(img.authorUrl) !== null, 'authorUrl not allowed')
  check(safeExternalUrl(img.sourceUrl) !== null, 'sourceUrl not allowed')
  check(safeExternalUrl(p.answerSource.url) !== null, 'answerSource url not allowed')

  if (p.tr) {
    for (const key of ['question', 'alt', 'fact'] as const) {
      check(p.tr[key].trim().length > 0, `tr.${key} is empty`)
    }
  }

  // Nothing visible before the game ends may contain the answer, in any language.
  const secrets = new Set([String(p.answer), formatNumber(p.answer, 'en'), formatNumber(p.answer, 'tr')])
  const visible = [p.question, img.alt, ...(p.tr ? [p.tr.question, p.tr.alt] : [])]
  for (const text of visible) {
    for (const s of secrets) check(!text.includes(s), `answer appears in "${text.slice(0, 40)}…"`)
  }
  return problems
}
