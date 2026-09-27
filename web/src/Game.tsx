import { type ReactNode, useEffect, useEffectEvent, useId, useMemo, useReducer, useRef, useState } from 'react'
import { GAME_NAME, MAX_GUESSES, SITE_URL } from './config'
import { now } from './core/clock'
import { msUntilNextLocalMidnight, puzzleNumberAt } from './core/day'
import { haptic } from './core/haptics'
import { Countdown } from './components/Countdown'
import { DimensionLine } from './components/DimensionLine'
import { ExternalLink } from './components/ExternalLink'
import { GuessList } from './components/GuessList'
import { Keypad } from './components/Keypad'
import { PuzzleCard } from './components/PuzzleCard'
import { Ruler } from './components/Ruler'
import { ShareIcon } from './components/icons'
import { issueNumber, puzzleDateLabel, rowIndex, rulesLine, spokenGuess, spokenRange, spokenValue } from './game/copy'
import { type Draft, type DraftAction, EMPTY_DRAFT, draftFromValue, draftReducer, draftText } from './game/draft'
import { evaluateGame, feasibleInterval, toleranceOf } from './game/feedback'
import { type ParseFailure, formatWithUnit, parseGuess } from './game/number'
import type { RulerInput } from './game/ruler'
import { gameShareText } from './game/shareText'
import type { GameRecord, Puzzle } from './game/types'
import { UNITS } from './game/units'
import { useReducedMotion } from './hooks/useMediaQuery'
import type { ResolvedInputMode } from './hooks/useInputMode'

const PARSE_MESSAGE: Record<ParseFailure, string> = {
  empty: 'enter a number',
  invalid: 'not a number',
  nonPositive: 'enter a number above 0',
  tooLarge: 'too large',
}

const reduceDraft = (state: Draft, action: DraftAction) => draftReducer(state, action)

interface GameProps {
  n: number
  puzzle: Puzzle
  record: GameRecord | undefined
  onRecord: (record: GameRecord) => void
  inputMode: ResolvedInputMode
  notices?: ReactNode
  onOpenStats: () => void
  onShare: (text: string) => void
  onNextPuzzleDue: () => void
}

export function Game({ n, puzzle, record, onRecord, inputMode, notices, onOpenStats, onShare, onNextPuzzleDue }: GameProps) {
  const tolerance = toleranceOf(puzzle)
  const unitSymbol = UNITS[puzzle.unit].symbol
  const guesses = useMemo(() => record?.guesses ?? [], [record])
  const { results, status } = useMemo(
    () => evaluateGame(guesses, puzzle.answer, tolerance),
    [guesses, puzzle.answer, tolerance],
  )
  const done = status !== 'playing'

  const [draft, dispatchDraft] = useReducer(reduceDraft, EMPTY_DRAFT)
  const [nativeText, setNativeText] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [nudges, setNudges] = useState(0)
  const [announcement, setAnnouncement] = useState('')
  const [freshIndex, setFreshIndex] = useState<number | undefined>()
  const [justFinished, setJustFinished] = useState(false)

  const verdictRef = useRef<HTMLHeadingElement>(null)
  const activeRowRef = useRef<HTMLLIElement>(null)
  const previewId = useId()
  const reducedMotion = useReducedMotion()

  const entry = inputMode === 'keypad' ? draftText(draft) : nativeText
  const parsed = entry.trim() ? parseGuess(entry, puzzle.unit) : null
  const duplicate = parsed?.ok === true && guesses.includes(parsed.value)
  const canSubmit = parsed?.ok === true && !duplicate && !done
  const preview =
    error ??
    (parsed === null
      ? unitSymbol
        ? `guess in ${unitSymbol}`
        : 'guess a number'
      : parsed.ok
        ? duplicate
          ? 'already guessed'
          : `= ${formatWithUnit(parsed.value, puzzle.unit)}`
        : PARSE_MESSAGE[parsed.reason])

  const reject = (message: string) => {
    setError(message)
    setNudges((c) => c + 1)
    setAnnouncement(`${message.charAt(0).toUpperCase()}${message.slice(1)}.`)
    haptic('error')
  }

  const submit = () => {
    if (done) return
    const result = entry.trim() ? parseGuess(entry, puzzle.unit) : ({ ok: false, reason: 'empty' } as const)
    if (!result.ok) return reject(PARSE_MESSAGE[result.reason])
    if (guesses.includes(result.value)) return reject('already guessed')

    const next = [...guesses, result.value]
    const evaluation = evaluateGame(next, puzzle.answer, tolerance)
    const finished = evaluation.status !== 'playing'
    const at = Date.now()
    // Written from the event handler (not an effect), so StrictMode can't double it.
    onRecord({
      puzzleId: puzzle.id,
      guesses: next,
      daily: record ? record.daily : n === puzzleNumberAt(now()),
      startedAt: record?.startedAt ?? at,
      ...(finished ? { finishedAt: at } : {}),
    })

    const last = evaluation.results[evaluation.results.length - 1]
    haptic(last.feedback.band === 'hit' ? 'success' : 'warning')
    const spokenAnswer = `The answer is ${spokenValue(puzzle.answer, puzzle.unit)}.`
    setAnnouncement(
      evaluation.status === 'won'
        ? `Solved in ${next.length} of ${MAX_GUESSES}. ${spokenAnswer}`
        : evaluation.status === 'lost'
          ? `${spokenGuess(last, next.length - 1, puzzle.unit, MAX_GUESSES)} Not this time. ${spokenAnswer}`
          : `${spokenGuess(last, next.length - 1, puzzle.unit, MAX_GUESSES)} ${spokenRange(feasibleInterval(evaluation.results, tolerance), puzzle.unit)}`,
    )
    setError(null)
    setFreshIndex(next.length - 1)
    setJustFinished(finished)
    dispatchDraft({ type: 'clear' })
    setNativeText('')
  }

  const key = (action: DraftAction) => {
    setError(null)
    dispatchDraft(action)
  }

  // After a guess: keep the entry row in view, or bring the verdict into focus.
  useEffect(() => {
    if (freshIndex === undefined) return
    if (justFinished) {
      verdictRef.current?.focus({ preventScroll: true })
      verdictRef.current?.scrollIntoView({ block: 'start', behavior: reducedMotion ? 'auto' : 'smooth' })
    } else {
      activeRowRef.current?.scrollIntoView({ block: 'nearest', behavior: reducedMotion ? 'auto' : 'smooth' })
    }
  }, [freshIndex, justFinished, reducedMotion])

  // Hardware keyboard and paste while the on-screen keypad is shown.
  const onKeyDown = useEffectEvent((e: KeyboardEvent) => {
    if (e.defaultPrevented || e.ctrlKey || e.metaKey || e.altKey) return
    const target = e.target as HTMLElement | null
    if (target?.closest('input, textarea, select, [contenteditable="true"]')) return
    if (document.querySelector('dialog[open]')) return
    const k = e.key
    if (/^\d$/.test(k)) key({ type: 'digit', digit: k })
    else if (k === '.' || k === ',') key({ type: 'dot' })
    else if (k === 'Backspace') key({ type: 'back' })
    else if (k === 'Delete' || k === 'Escape') key({ type: 'clear' })
    else if (k === 'k' || k === 'K') key({ type: 'suffix', suffix: 'k' })
    else if (k === 'm' || k === 'M') key({ type: 'suffix', suffix: 'mn' })
    else if (k === 'b' || k === 'B') key({ type: 'suffix', suffix: 'bn' })
    else if (k === 'Enter') {
      // A focused button or link keeps its own Enter (e.g. the stats button).
      if (target?.closest('button, a')) return
      e.preventDefault()
      submit()
    } else return
    if (k !== 'Enter') e.preventDefault()
  })

  const onPaste = useEffectEvent((e: ClipboardEvent) => {
    const target = e.target as HTMLElement | null
    if (target?.closest('input, textarea')) return
    const text = e.clipboardData?.getData('text') ?? ''
    const result = parseGuess(text, puzzle.unit)
    if (!result.ok) return reject(PARSE_MESSAGE[result.reason])
    const next = draftFromValue(result.value)
    if (!next) return reject('too long to paste')
    e.preventDefault()
    key({ type: 'set', draft: next })
  })

  useEffect(() => {
    if (inputMode !== 'keypad' || done) return
    const down = (e: KeyboardEvent) => onKeyDown(e)
    const paste = (e: ClipboardEvent) => onPaste(e)
    window.addEventListener('keydown', down)
    document.addEventListener('paste', paste)
    return () => {
      window.removeEventListener('keydown', down)
      document.removeEventListener('paste', paste)
    }
  }, [inputMode, done])

  const rulerInput = useMemo<RulerInput>(
    () =>
      done
        ? { phase: 'done', results, tolerance, answer: puzzle.answer }
        : { phase: 'playing', results, tolerance },
    [done, results, tolerance, puzzle.answer],
  )

  const share = () =>
    onShare(
      gameShareText({
        gameName: GAME_NAME,
        n,
        status,
        results,
        maxGuesses: MAX_GUESSES,
        emoji: puzzle.shareEmoji,
        site: SITE_URL,
      }),
    )

  const activeIndex = results.length
  const activeRow = done ? undefined : inputMode === 'keypad' ? (
    <li key={`active-${nudges}`} ref={activeRowRef} className={nudges ? 'guess guess--active guess--invalid' : 'guess guess--active'}>
      <span className="guess__idx">{rowIndex(activeIndex)}</span>
      <output className="guess__entry" aria-label="Current guess" aria-describedby={previewId}>
        {entry ? entry : <span className="guess__placeholder" aria-hidden="true" />}
        <span className="caret" aria-hidden="true" />
      </output>
      <span id={previewId} className="guess__preview" data-error={error ? '' : undefined}>
        {preview}
      </span>
    </li>
  ) : (
    <li key={`active-${nudges}`} ref={activeRowRef} className={nudges ? 'guess guess--active guess--invalid' : 'guess guess--active'}>
      <span className="guess__idx">{rowIndex(activeIndex)}</span>
      <input
        className="native-input"
        type="text"
        inputMode="decimal"
        autoComplete="off"
        autoCorrect="off"
        spellCheck={false}
        enterKeyHint="done"
        maxLength={24}
        autoFocus
        aria-label={`Guess ${activeIndex + 1} of ${MAX_GUESSES}`}
        aria-describedby={previewId}
        placeholder="Type a number"
        value={nativeText}
        onChange={(e) => {
          setError(null)
          setNativeText(e.target.value)
        }}
        onKeyDown={(e) => {
          if (e.key === 'Enter') {
            e.preventDefault()
            submit()
          }
        }}
      />
      <span id={previewId} className="guess__preview" data-error={error ? '' : undefined}>
        {preview}
      </span>
    </li>
  )

  return (
    <>
      <main className="main px">
        {notices}
        <p className="meta">
          {puzzleDateLabel(n)} · {rulesLine(tolerance)}
        </p>
        <div className="tick-rule" />
        <PuzzleCard puzzle={puzzle} n={n} revealed={done} />

        {done && (
          <section className="verdict" aria-labelledby={`${previewId}-verdict`}>
            <h2 id={`${previewId}-verdict`} ref={verdictRef} tabIndex={-1} className="verdict__title">
              {status === 'won' ? `Solved in ${results.length}` : 'Not this time'}
            </h2>
            <p className="verdict__meta">
              N{'º'} {issueNumber(n)} · {status === 'won' ? results.length : 'X'}/{MAX_GUESSES}
            </p>
            <DimensionLine value={puzzle.answer} unit={puzzle.unit} />
          </section>
        )}

        <Ruler input={rulerInput} unit={puzzle.unit} />
        <GuessList
          results={results}
          unit={puzzle.unit}
          maxGuesses={MAX_GUESSES}
          activeRow={activeRow}
          answer={done ? puzzle.answer : undefined}
          freshIndex={freshIndex}
        />

        {done && (
          <section className="note" aria-label="Note">
            <span className="label">Note</span>
            {puzzle.fact.split('\n').map((para, i) => (
              <p key={i}>{para}</p>
            ))}
            <p className="sources">
              Source: <ExternalLink href={puzzle.answerSource.url}>{puzzle.answerSource.label}</ExternalLink>
              {' · '}Photo: {puzzle.image.author},{' '}
              {puzzle.image.licenseUrl ? (
                <ExternalLink href={puzzle.image.licenseUrl}>{puzzle.image.license}</ExternalLink>
              ) : (
                puzzle.image.license
              )}{' '}
              (<ExternalLink href={puzzle.image.sourceUrl}>Commons</ExternalLink>, resized)
            </p>
          </section>
        )}

        <p className="sr-only" role="status" aria-live="polite">
          {announcement}
        </p>
      </main>

      {done ? (
        <div className="sharebar px">
          <button type="button" className="btn-primary" onClick={share}>
            <ShareIcon />
            Share result
          </button>
          <div className="sharebar__meta">
            <span>
              Next puzzle in <Countdown getMsLeft={() => msUntilNextLocalMidnight(now())} onElapsed={onNextPuzzleDue} />
            </span>
            <button type="button" className="link-btn" onClick={onOpenStats}>
              Statistics
            </button>
          </div>
        </div>
      ) : inputMode === 'keypad' ? (
        <Keypad draft={draft} onKey={key} onSubmit={submit} canSubmit={canSubmit} describedBy={previewId} />
      ) : null}
    </>
  )
}
