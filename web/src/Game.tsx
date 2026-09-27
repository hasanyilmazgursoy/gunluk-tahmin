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
import { issueNumber, rowIndex } from './game/copy'
import {
  type Draft,
  type DraftAction,
  EMPTY_DRAFT,
  draftDisplay,
  draftFromValue,
  draftReducer,
  draftValue,
} from './game/draft'
import { evaluateGame, feasibleInterval, toleranceOf } from './game/feedback'
import { type ParseResult, formatWithUnit, parseGuess } from './game/number'
import { localizedText } from './game/puzzles'
import type { RulerInput } from './game/ruler'
import { gameShareText } from './game/shareText'
import type { GameRecord, Puzzle } from './game/types'
import { useReducedMotion } from './hooks/useMediaQuery'
import type { ResolvedInputMode } from './hooks/useInputMode'
import { useI18n } from './i18n/context'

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
  const { locale, t } = useI18n()
  const tolerance = toleranceOf(puzzle)
  const text = localizedText(puzzle, locale)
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

  // The keypad draft has a fixed internal form; typed text is read in the player's language.
  const readEntry = (): ParseResult =>
    inputMode === 'keypad' ? draftValue(draft) : parseGuess(nativeText, puzzle.unit, locale)
  const hasEntry = inputMode === 'keypad' ? draft.mantissa !== '' : nativeText.trim() !== ''
  const parsed = hasEntry ? readEntry() : null
  const duplicate = parsed?.ok === true && guesses.includes(parsed.value)
  const canSubmit = parsed?.ok === true && !duplicate && !done
  const preview =
    error ??
    (parsed === null
      ? t.hint(puzzle.unit)
      : parsed.ok
        ? duplicate
          ? t.alreadyGuessed
          : `= ${formatWithUnit(parsed.value, puzzle.unit, locale)}`
        : t.parseError[parsed.reason])

  const reject = (message: string) => {
    setError(message)
    setNudges((c) => c + 1)
    setAnnouncement(`${message.charAt(0).toUpperCase()}${message.slice(1)}.`)
    haptic('error')
  }

  const submit = () => {
    if (done) return
    const result: ParseResult = hasEntry ? readEntry() : { ok: false, reason: 'empty' }
    if (!result.ok) return reject(t.parseError[result.reason])
    if (guesses.includes(result.value)) return reject(t.alreadyGuessed)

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
    const spokenLast = t.spokenGuess(last, next.length - 1, puzzle.unit, MAX_GUESSES)
    setAnnouncement(
      evaluation.status === 'won'
        ? t.spokenSolved(next.length, puzzle.answer, puzzle.unit)
        : evaluation.status === 'lost'
          ? `${spokenLast} ${t.spokenLost(puzzle.answer, puzzle.unit)}`
          : `${spokenLast} ${t.spokenRange(feasibleInterval(evaluation.results, tolerance), puzzle.unit)}`,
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
    // The language's decimal key starts decimals; its grouping key is ignored, so
    // "1.200" typed by a Turkish player stays twelve hundred.
    const groupingKey = t.decimalKey === ',' ? '.' : ','
    if (/^\d$/.test(k)) key({ type: 'digit', digit: k })
    else if (k === t.decimalKey) key({ type: 'dot' })
    else if (k === groupingKey) {
      e.preventDefault()
      return
    }
    else if (k === 'Backspace') key({ type: 'back' })
    else if (k === 'Delete' || k === 'Escape') key({ type: 'clear' })
    else if (k === 'k' || k === 'K') key({ type: 'suffix', suffix: 'k' })
    else if (k === 'm' || k === 'M') key({ type: 'suffix', suffix: 'mn' })
    // "b" is "bin" (thousand) in Turkish and "billion" in English.
    else if (k === 'b' || k === 'B') key({ type: 'suffix', suffix: locale === 'tr' ? 'k' : 'bn' })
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
    const result = parseGuess(text, puzzle.unit, locale)
    if (!result.ok) return reject(t.parseError[result.reason])
    const next = draftFromValue(result.value)
    if (!next) return reject(t.tooLongToPaste)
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
      <output className="guess__entry" aria-label={t.currentGuess} aria-describedby={previewId}>
        {draft.mantissa ? draftDisplay(draft, locale) : <span className="guess__placeholder" aria-hidden="true" />}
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
        aria-label={t.guessAria(activeIndex + 1, MAX_GUESSES)}
        aria-describedby={previewId}
        placeholder={t.placeholder}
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
          {t.date(n)} · {t.rules(MAX_GUESSES, tolerance)}
        </p>
        <div className="tick-rule" />
        <PuzzleCard puzzle={puzzle} n={n} revealed={done} />

        {done && (
          <section className="verdict" aria-labelledby={`${previewId}-verdict`}>
            <h2 id={`${previewId}-verdict`} ref={verdictRef} tabIndex={-1} className="verdict__title">
              {status === 'won' ? t.solvedIn(results.length) : t.notThisTime}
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
          <section className="note" aria-label={t.note}>
            <span className="label">{t.note}</span>
            {text.fact.split('\n').map((para, i) => (
              <p key={i}>{para}</p>
            ))}
            <p className="sources">
              {t.source}: <ExternalLink href={puzzle.answerSource.url}>{puzzle.answerSource.label}</ExternalLink>
              {' · '}
              {t.photo}: {puzzle.image.author},{' '}
              {puzzle.image.licenseUrl ? (
                <ExternalLink href={puzzle.image.licenseUrl}>{puzzle.image.license}</ExternalLink>
              ) : (
                puzzle.image.license
              )}{' '}
              (<ExternalLink href={puzzle.image.sourceUrl}>Commons</ExternalLink>, {t.resized})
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
            {t.share}
          </button>
          <div className="sharebar__meta">
            <span>
              {t.nextPuzzleIn} <Countdown getMsLeft={() => msUntilNextLocalMidnight(now())} onElapsed={onNextPuzzleDue} />
            </span>
            <button type="button" className="link-btn" onClick={onOpenStats}>
              {t.statistics}
            </button>
          </div>
        </div>
      ) : inputMode === 'keypad' ? (
        <Keypad draft={draft} onKey={key} onSubmit={submit} canSubmit={canSubmit} describedBy={previewId} />
      ) : null}
    </>
  )
}
