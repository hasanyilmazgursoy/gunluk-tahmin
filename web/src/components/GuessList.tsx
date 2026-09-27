import type { ReactNode } from 'react'
import { rowIndex as index } from '../game/copy'
import { deviationOf } from '../game/feedback'
import { formatNumber } from '../game/number'
import type { GuessResult } from '../game/types'
import { UNITS, type UnitCode } from '../game/units'
import { Gauge } from './Gauge'
import { CheckIcon } from './icons'
import { useI18n } from '../i18n/context'

const ARROW = { higher: '↑', lower: '↓' } as const

interface GuessListProps {
  results: readonly GuessResult[]
  unit: UnitCode
  maxGuesses: number
  // The entry row (keypad draft or native input); omitted when the game is over.
  activeRow?: ReactNode
  // When set (game over), rows show their deviation instead of a direction.
  answer?: number
  // Index of a row that just arrived, for the entry animation.
  freshIndex?: number
}

export function GuessList({ results, unit, maxGuesses, activeRow, answer, freshIndex }: GuessListProps) {
  const { locale, t } = useI18n()
  const symbol = UNITS[unit].symbol
  const blanks = Math.max(0, maxGuesses - results.length - (activeRow ? 1 : 0))

  return (
    <section aria-label={t.guesses}>
      <div className="section-head">
        <span className="label">{t.guesses}</span>
        <span className="section-head__rule" />
        <span className="section-head__value">
          {results.length}/{maxGuesses}
        </span>
      </div>
      <ol className="guesses">
        {results.map((r, i) => {
          const { band, direction } = r.feedback
          return (
            <li key={i} className={i === freshIndex ? 'guess guess--new' : 'guess'}>
              <span className="guess__idx">{index(i)}</span>
              <span className="guess__value">
                {formatNumber(r.value, locale)}
                {symbol && <span className="guess__unit">{symbol}</span>}
              </span>
              <span className="guess__verdict">
                <Gauge band={band} />
                <span className="guess__words">{t.band[band]}</span>
                {answer !== undefined ? (
                  <span className="guess__dev">{t.deviation(deviationOf(r.value, answer))}</span>
                ) : direction ? (
                  <span className="guess__dir">
                    <span className="guess__arrow" aria-hidden="true">
                      {ARROW[direction]}
                    </span>
                    {t.direction[direction]}
                  </span>
                ) : (
                  <span className="guess__dir">
                    <CheckIcon size={18} className="guess__check" />
                  </span>
                )}
              </span>
            </li>
          )
        })}
        {activeRow}
        {Array.from({ length: blanks }, (_, k) => {
          const i = results.length + (activeRow ? 1 : 0) + k
          return (
            <li key={`blank-${i}`} className="guess guess--empty" aria-hidden="true">
              <span className="guess__idx">{index(i)}</span>
              <span className="guess__blank" />
            </li>
          )
        })}
      </ol>
    </section>
  )
}
