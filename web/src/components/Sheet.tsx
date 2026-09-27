import { type ReactNode, useEffect, useId, useRef } from 'react'
import { CloseIcon } from './icons'
import { useI18n } from '../i18n/context'

interface SheetProps {
  open: boolean
  title: string
  onClose: () => void
  children: ReactNode
  footer?: ReactNode
}

// Native modal <dialog>: focus trap, Esc to close and focus return come for free.
export function Sheet({ open, title, onClose, children, footer }: SheetProps) {
  const { t } = useI18n()
  const ref = useRef<HTMLDialogElement>(null)
  const titleId = useId()

  useEffect(() => {
    const dialog = ref.current
    if (!dialog) return
    if (open && !dialog.open) dialog.showModal()
    if (!open && dialog.open) dialog.close()
  }, [open])

  return (
    <dialog ref={ref} className="sheet" aria-labelledby={titleId} onClose={onClose}>
      <div className="sheet__head">
        <h2 id={titleId} className="label">
          {title}
        </h2>
        <button type="button" className="icon-btn" aria-label={t.close} onClick={() => ref.current?.close()}>
          <CloseIcon />
        </button>
      </div>
      <div className="sheet__body">{children}</div>
      {footer && <p className="sheet__foot">{footer}</p>}
    </dialog>
  )
}
