import { useCallback, useEffect, useEffectEvent, useMemo, useState } from 'react'
import { MAX_GUESSES, STORAGE_NAMESPACE } from './config'
import { now } from './core/clock'
import { type Resolution, msUntilPuzzle, puzzleNumberAt, resolveRequest } from './core/day'
import { shareOrCopy } from './core/share'
import { computeStats } from './core/stats'
import { createRecordStore, probeStorage } from './core/storage'
import { Countdown } from './components/Countdown'
import { Header } from './components/Header'
import { Notice } from './components/Notice'
import { ShareFallbackDialog } from './components/ShareFallbackDialog'
import { StatsDialog } from './components/StatsDialog'
import { Toast } from './components/Toast'
import { Game } from './Game'
import { issueNumber } from './game/copy'
import { evaluateGame, toleranceOf } from './game/feedback'
import { PUZZLES, puzzleAt } from './game/puzzles'
import { isGameRecord, toStatEntries } from './game/record'
import type { GameRecord } from './game/types'
import { useInputMode } from './hooks/useInputMode'

const STORE_KEY = `${STORAGE_NAMESPACE}:games`
const numbered = (n: number) => `Nº ${issueNumber(n)}`

function readParam(): string | null {
  return new URLSearchParams(window.location.search).get('p')
}

function clearParam() {
  const url = new URL(window.location.href)
  url.searchParams.delete('p')
  window.history.replaceState(null, '', url.pathname + url.search + url.hash)
}

export default function App() {
  const [storageLost, setStorageLost] = useState(false)
  const [store] = useState(() =>
    createRecordStore<GameRecord>({
      key: STORE_KEY,
      kv: probeStorage(() => window.localStorage),
      isRecord: isGameRecord,
      onPersistFailure: () => setStorageLost(true),
    }),
  )
  const [records, setRecords] = useState(() => new Map(store.entries()))
  const [today, setToday] = useState(() => puzzleNumberAt(now()))
  // ?p pointing at today is redundant and an invalid ?p falls back to today:
  // both are dropped from the URL once, so a reload tomorrow shows tomorrow.
  const [initial] = useState(() => {
    const param = readParam()
    const r = resolveRequest(puzzleNumberAt(now()), param, PUZZLES.length)
    const redundant = param !== null && r.kind === 'play' && (r.invalidRequest || !r.isArchive)
    return { requested: redundant ? null : param, invalidLink: r.kind === 'play' && r.invalidRequest, clearUrl: redundant }
  })
  const [requested, setRequested] = useState(initial.requested)
  // Puzzle kept on screen when the day rolls over mid-game.
  const [pinned, setPinned] = useState<number | null>(null)
  const [newPuzzleOut, setNewPuzzleOut] = useState<number | null>(null)
  const [statsOpen, setStatsOpen] = useState(false)
  const [toast, setToast] = useState<string | null>(null)
  const [fallbackText, setFallbackText] = useState<string | null>(null)
  const inputMode = useInputMode()

  const resolved = resolveRequest(today, requested, PUZZLES.length)
  const view: Resolution =
    pinned !== null ? { kind: 'play', n: pinned, isArchive: pinned !== today, invalidRequest: false } : resolved

  const recordFor = useCallback(
    (n: number) => {
      const record = records.get(n)
      const puzzle = puzzleAt(n)
      return record && puzzle && record.puzzleId === puzzle.id ? record : undefined
    },
    [records],
  )

  useEffect(() => {
    if (initial.clearUrl) clearParam()
  }, [initial])

  // Recomputes today's puzzle number; called on focus, on a timer and when a countdown ends.
  const checkDay = () => {
    const t = puzzleNumberAt(now())
    if (t === today) return
    if (requested === String(t)) {
      setRequested(null)
      clearParam()
    }
    if (view.kind === 'play' && !view.isArchive) {
      const record = recordFor(view.n)
      const puzzle = puzzleAt(view.n)
      const inProgress =
        record && puzzle && evaluateGame(record.guesses, puzzle.answer, toleranceOf(puzzle)).status === 'playing'
      if (inProgress) {
        setPinned(view.n)
        setNewPuzzleOut(t)
        setToday(t)
        return
      }
    }
    setPinned(null)
    setNewPuzzleOut(null)
    setToday(t)
  }
  const onVisible = useEffectEvent(checkDay)

  useEffect(() => {
    const check = () => {
      if (document.visibilityState === 'visible') onVisible()
    }
    document.addEventListener('visibilitychange', check)
    window.addEventListener('focus', check)
    const id = window.setInterval(check, 30_000)
    return () => {
      document.removeEventListener('visibilitychange', check)
      window.removeEventListener('focus', check)
      window.clearInterval(id)
    }
  }, [])

  const saveRecord = useCallback(
    (n: number, record: GameRecord) => {
      store.set(n, record)
      setRecords(new Map(store.entries()))
    },
    [store],
  )

  const stats = useMemo(
    () => computeStats(toStatEntries(records.entries(), puzzleAt), today, MAX_GUESSES),
    [records, today],
  )

  const goToday = () => {
    setPinned(null)
    setNewPuzzleOut(null)
    setRequested(null)
    clearParam()
  }

  // Must stay synchronous up to navigator.share to keep the user gesture.
  const share = (text: string) => {
    void shareOrCopy(text).then((outcome) => {
      if (outcome === 'copied') setToast('Copied to clipboard')
      else if (outcome === 'failed') setFallbackText(text)
    })
  }

  const clearToast = useCallback(() => setToast(null), [])

  let content
  if (view.kind === 'play') {
    const n = view.n
    const puzzle = puzzleAt(n)!
    const record = recordFor(n)
    const notices = (
      <>
        {storageLost || !store.persistent ? (
          <Notice label="Note">Progress won’t be saved in this browser.</Notice>
        ) : null}
        {initial.invalidLink && <Notice label="Note">That puzzle link isn’t valid. Showing today’s puzzle.</Notice>}
        {newPuzzleOut !== null && (
          <Notice label="New puzzle" tone="time" actions={[{ label: 'Go', onClick: goToday }]}>
            {numbered(newPuzzleOut)} is out.
          </Notice>
        )}
        {view.isArchive && newPuzzleOut === null && (
          <Notice label="Archive" actions={[{ label: `Play today’s ${numbered(today)}`, onClick: goToday }]}>
            {numbered(n)} doesn’t count toward your streak.
          </Notice>
        )}
      </>
    )
    content = (
      <Game
        key={n}
        n={n}
        puzzle={puzzle}
        record={record}
        onRecord={(r) => saveRecord(n, r)}
        inputMode={inputMode}
        notices={notices}
        onOpenStats={() => setStatsOpen(true)}
        onShare={share}
        onNextPuzzleDue={checkDay}
      />
    )
  } else {
    content = (
      <main className="main px">
        {view.kind === 'future' && (
          <Notice
            label={
              <>
                Unlocks in <Countdown getMsLeft={() => msUntilPuzzle(view.requested, now())} onElapsed={checkDay} />
              </>
            }
            tone="time"
            actions={today >= 1 && today <= PUZZLES.length ? [{ label: `Play today’s ${numbered(today)}`, onClick: goToday }] : []}
          >
            {numbered(view.requested)} isn’t out yet.
          </Notice>
        )}
        {view.kind === 'notLaunched' && (
          <Notice
            label={
              <>
                Starts in <Countdown getMsLeft={() => msUntilPuzzle(1, now())} onElapsed={checkDay} />
              </>
            }
            tone="time"
          >
            The first puzzle goes live at midnight, your time.
          </Notice>
        )}
        {view.kind === 'outOfPuzzles' && (
          <Notice label="That’s all for now" actions={[{ label: 'Statistics', onClick: () => setStatsOpen(true) }]}>
            New puzzles are on the way.
          </Notice>
        )}
      </main>
    )
  }

  const currentN = view.kind === 'play' ? view.n : null
  const currentRecord = currentN !== null ? recordFor(currentN) : undefined
  const currentPuzzle = currentN !== null ? puzzleAt(currentN) : undefined
  const currentEval =
    currentRecord && currentPuzzle
      ? evaluateGame(currentRecord.guesses, currentPuzzle.answer, toleranceOf(currentPuzzle))
      : null
  const currentAttempts =
    currentRecord?.daily && currentEval?.status === 'won' ? currentEval.results.length : undefined

  return (
    <div className="app">
      <Header n={currentN} onOpenStats={() => setStatsOpen(true)} />
      {content}
      <StatsDialog open={statsOpen} onClose={() => setStatsOpen(false)} stats={stats} currentAttempts={currentAttempts} />
      <ShareFallbackDialog text={fallbackText} onClose={() => setFallbackText(null)} />
      <Toast message={toast} onDone={clearToast} />
    </div>
  )
}
