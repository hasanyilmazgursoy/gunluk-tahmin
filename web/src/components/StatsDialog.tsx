import type { Stats } from '../core/stats'
import { Sheet } from './Sheet'

interface StatsDialogProps {
  open: boolean
  onClose: () => void
  stats: Stats
  // Attempts of today's winning game, highlighted in the distribution.
  currentAttempts?: number
}

export function StatsDialog({ open, onClose, stats, currentAttempts }: StatsDialogProps) {
  const figures: Array<[string, string]> = [
    ['Played', String(stats.played)],
    ['Win %', String(stats.winPercent)],
    ['Streak', String(stats.currentStreak)],
    ['Max', String(stats.maxStreak)],
  ]
  const most = Math.max(1, ...stats.distribution)

  return (
    <Sheet open={open} title="Statistics" onClose={onClose} footer="No accounts, no tracking. Stats live on this device only.">
      <dl className="stats">
        {figures.map(([label, value]) => (
          <div key={label} className="stat">
            <dt className="label">{label}</dt>
            <dd className="stat__num">{value}</dd>
          </div>
        ))}
      </dl>
      <div className="section-head">
        <span className="label">Guess distribution</span>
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
              aria-label={`${count} ${count === 1 ? 'win' : 'wins'} in ${i + 1}`}
            >
              {count}
            </span>
          </li>
        ))}
      </ol>
    </Sheet>
  )
}
