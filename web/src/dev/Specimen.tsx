// Development-only design specimen (?specimen). Never shipped: main.tsx loads it
// behind import.meta.env.DEV.

import { Gauge } from '../components/Gauge'
import { GuessList } from '../components/GuessList'
import { Header } from '../components/Header'
import { Notice } from '../components/Notice'
import { Ruler } from '../components/Ruler'
import { copyFor } from '../game/copy'
import { evaluateGame } from '../game/feedback'
import type { Band } from '../game/types'

const TOKENS = [
  'desk',
  'paper',
  'paper-sunk',
  'ink',
  'ink-2',
  'ink-3',
  'rule',
  'rule-strong',
  'accent',
  'band-hit',
  'band-near',
  'band-close',
  'band-far',
]

const A = 227
const T = 0.05
const game = (guesses: number[]) => evaluateGame(guesses, A, T).results

export default function Specimen() {
  const three = game([100, 300, 212])
  const done = game([100, 300, 212, 230])

  return (
    <div className="app">
      <Header n={7} onOpenStats={() => {}} />
      <main className="main px">
        <p className="meta">Specimen · measurement notebook</p>
        <div className="tick-rule" />

        <div className="section-head">
          <span className="label">Tokens</span>
          <span className="section-head__rule" />
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(96px, 1fr))', gap: 8 }}>
          {TOKENS.map((t) => (
            <div key={t}>
              <div style={{ height: 32, background: `var(--${t})`, border: '1px solid var(--rule)' }} />
              <span className="mono" style={{ fontSize: 11, color: 'var(--ink-2)' }}>
                {t}
              </span>
            </div>
          ))}
        </div>

        <div className="section-head">
          <span className="label">Type</span>
          <span className="section-head__rule" />
        </div>
        <p className="dimension__value">
          227<span className="dimension__unit">m</span>
        </p>
        <h1 className="question">How tall is this tower, from the ground to the tip?</h1>
        <p style={{ marginTop: 8 }}>
          Body copy in Plex Sans. The Saturn V remains the tallest rocket ever flown to orbit and back.
        </p>
        <p className="mono" style={{ marginTop: 8 }}>
  {'↑ higher  ↓ lower  2.3× too low  −12%  Nº 007  12,500 m  140–180 m'}
        </p>

        <div className="section-head">
          <span className="label">Bands</span>
          <span className="section-head__rule" />
        </div>
        {(['hit', 'near', 'close', 'far'] as Band[]).map((b) => (
          <div key={b} style={{ display: 'flex', gap: 8, alignItems: 'center', height: 28 }}>
            <Gauge band={b} />
            <span style={{ font: 'var(--t-small)', color: 'var(--ink-2)' }}>{copyFor('en').band[b]}</span>
          </div>
        ))}

        <Ruler input={{ phase: 'playing', results: [], tolerance: T }} unit="m" />
        <Ruler input={{ phase: 'playing', results: game([100]), tolerance: T }} unit="m" />
        <Ruler input={{ phase: 'playing', results: game([1000]), tolerance: T }} unit="m" />
        <Ruler input={{ phase: 'playing', results: three, tolerance: T }} unit="m" />
        <Ruler input={{ phase: 'done', results: done, tolerance: T, answer: A }} unit="m" />
        <Ruler input={{ phase: 'playing', results: evaluateGame([1e6, 5e6], 3.2e6, T).results, tolerance: T }} unit="count" />

        <GuessList
          results={three}
          unit="m"
          maxGuesses={5}
          activeRow={
            <li className="guess guess--active">
              <span className="guess__idx">04</span>
              <span className="guess__entry">
                22
                <span className="caret" />
              </span>
              <span className="guess__preview">= 22 m</span>
            </li>
          }
        />
        <GuessList results={done} unit="m" maxGuesses={5} answer={A} />

        <Notice label="Unlocks in 04:12:37" tone="time" actions={[{ label: 'Play today’s Nº 009', onClick: () => {} }]}>
          Nº 012 isn’t out yet.
        </Notice>
        <Notice label="Archive">Doesn’t count toward your streak.</Notice>
      </main>
    </div>
  )
}
