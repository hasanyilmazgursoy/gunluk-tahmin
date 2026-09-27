import type { ReactNode } from 'react'
import { ArrowRightIcon } from './icons'

interface NoticeAction {
  label: string
  onClick: () => void
}

interface NoticeProps {
  label: ReactNode
  // "time" marks countdown-type notices with the tape-yellow edge.
  tone?: 'time'
  children?: ReactNode
  actions?: NoticeAction[]
}

export function Notice({ label, tone, children, actions }: NoticeProps) {
  return (
    <div className="notice" data-tone={tone} role="status">
      <span className="label">{label}</span>
      {children && <p>{children}</p>}
      {actions && actions.length > 0 && (
        <div className="notice__actions">
          {actions.map((a) => (
            <button key={a.label} type="button" className="notice__action" onClick={a.onClick}>
              {a.label}
              <ArrowRightIcon />
            </button>
          ))}
        </div>
      )}
    </div>
  )
}
