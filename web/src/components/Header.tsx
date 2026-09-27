import { GAME_NAME } from '../config'
import { issueNumber } from '../game/copy'
import { StatsIcon } from './icons'
import { useI18n } from '../i18n/context'

// "Nº" is written as N + U+00BA: U+2116 is outside the Latin font subset.
export function Header({ n, onOpenStats }: { n: number | null; onOpenStats: () => void }) {
  const { t } = useI18n()
  return (
    <header className="header px">
      <div className="header__bar">
        <span className="wordmark">{GAME_NAME}</span>
        {n !== null && (
          <span className="issue" aria-label={t.puzzleAria(n)}>
            N{'º'} {issueNumber(n)}
          </span>
        )}
        <span className="header__spacer" />
        <button type="button" className="icon-btn" aria-label={t.statistics} onClick={onOpenStats}>
          <StatsIcon />
        </button>
      </div>
    </header>
  )
}
