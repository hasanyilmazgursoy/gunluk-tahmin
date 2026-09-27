import { buildShareText, shareUrl } from '../core/share'
import type { Band, Direction, GameStatus, GuessResult } from './types'

const BAND_EMOJI: Record<Band, string> = { hit: '🟩', near: '🟨', close: '🟧', far: '🟥' }
const DIRECTION_EMOJI: Record<Direction, string> = { higher: '⬆️', lower: '⬇️' }

// One row per guess: closeness, then which way to go. Never contains numbers.
export function shareRows(results: readonly GuessResult[]): string[] {
  return results.map(({ feedback }) =>
    feedback.direction ? BAND_EMOJI[feedback.band] + DIRECTION_EMOJI[feedback.direction] : BAND_EMOJI[feedback.band],
  )
}

export function gameShareText(opts: {
  gameName: string
  n: number
  status: GameStatus
  results: readonly GuessResult[]
  maxGuesses: number
  emoji: string
  site: string
}): string {
  const score = opts.status === 'won' ? String(opts.results.length) : 'X'
  return buildShareText({
    title: `${opts.gameName} #${opts.n} ${score}/${opts.maxGuesses} ${opts.emoji}`.trimEnd(),
    rows: shareRows(opts.results),
    url: shareUrl(opts.site, opts.n),
  })
}
