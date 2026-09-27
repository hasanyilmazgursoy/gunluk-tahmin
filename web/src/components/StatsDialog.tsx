import { LOCALES, type Locale } from '../core/locale'
import type { Stats } from '../core/stats'
import { useI18n } from '../i18n/context'
import { Sheet } from './Sheet'

// Language names are always written in their own language.
const LANGUAGE_NAME: Record<Locale, string> = { en: 'English', tr: 'Türkçe' }

interface StatsDialogProps {
  open: boolean
  onClose: () => void
  stats: Stats
  // Attempts of today's winning game, highlighted in the distribution.
  currentAttempts?: number
}

export function StatsDialog({ open, onClose, stats, currentAttempts }: StatsDialogProps) {
  const { locale, t, setLocale } = useI18n()
  const figures: Array<[string, string]> = [
    [t.played, String(stats.played)],
    [t.winPercent, String(stats.winPercent)],
    [t.streak, String(stats.currentStreak)],
    [t.maxStreak, String(stats.maxStreak)],
  ]
  const most = Math.max(1, ...stats.distribution)

  return (
    <Sheet open={open} title={t.statistics} onClose={onClose} footer={t.privacy}>
      <dl className="stats">
        {figures.map(([label, value]) => (
          <div key={label} className="stat">
            <dt className="label">{label}</dt>
            <dd className="stat__num">{value}</dd>
          </div>
        ))}
      </dl>
      <div className="section-head">
        <span className="label">{t.distribution}</span>
        <span className="section-head__rule" />
      </div>
      <ol className="dist">
        {stats.distribution.map((count, i) => (
          <li key={i} className="dist__row">
            <span aria-hidden="true">{i + 1}</span>
            <span
              className="dist__bar"
              data-current={currentAttempts === i + 1 ? '' : undefined}
              style={{ width: `${Math.max(8, (count / most) * 100)}%` }}
              aria-label={t.winsIn(count, i + 1)}
            >
              {count}
            </span>
          </li>
        ))}
      </ol>
      <div className="section-head">
        <span className="label">{t.language}</span>
        <span className="section-head__rule" />
      </div>
      <div className="lang-switch" role="group" aria-label={t.language}>
        {LOCALES.map((l) => (
          <button key={l} type="button" lang={l} aria-pressed={locale === l} onClick={() => setLocale(l)}>
            {LANGUAGE_NAME[l]}
          </button>
        ))}
      </div>
    </Sheet>
  )
}
