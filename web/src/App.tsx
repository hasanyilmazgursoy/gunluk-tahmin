import { useMemo } from 'react'
import { MAX_GUESSES } from './config'
import { now } from './core/clock'
import { puzzleNumberAt, resolveRequest } from './core/day'
import { GuessList } from './components/GuessList'
import { Header } from './components/Header'
import { Notice } from './components/Notice'
import { PuzzleCard } from './components/PuzzleCard'
import { Ruler } from './components/Ruler'
import { puzzleDateLabel, rulesLine } from './game/copy'
import { toleranceOf } from './game/feedback'
import { PUZZLES, puzzleAt } from './game/puzzles'
import type { RulerInput } from './game/ruler'

export default function App() {
  const today = puzzleNumberAt(now())
  const view = resolveRequest(today, new URLSearchParams(window.location.search).get('p'), PUZZLES.length)
  const n = view.kind === 'play' ? view.n : null
  const puzzle = n !== null ? puzzleAt(n) : undefined
  const tolerance = puzzle ? toleranceOf(puzzle) : 0

  const rulerInput = useMemo<RulerInput>(() => ({ phase: 'playing', results: [], tolerance }), [tolerance])

  return (
    <div className="app">
      <Header n={n} onOpenStats={() => {}} />
      <main className="main px">
        {n !== null && puzzle ? (
          <>
            <p className="meta">
              {puzzleDateLabel(n)} · {rulesLine(tolerance)}
            </p>
            <div className="tick-rule" />
            <PuzzleCard puzzle={puzzle} n={n} revealed={false} />
            <Ruler input={rulerInput} unit={puzzle.unit} />
            <GuessList results={[]} unit={puzzle.unit} maxGuesses={MAX_GUESSES} />
          </>
        ) : view.kind === 'notLaunched' ? (
          <Notice label="Not open yet" tone="time">
            The first puzzle goes live soon.
          </Notice>
        ) : (
          <Notice label="That’s all for now">New puzzles are on the way.</Notice>
        )}
      </main>
    </div>
  )
}
