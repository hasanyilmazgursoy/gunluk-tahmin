import { Fragment, type MouseEvent, useRef } from 'react'
import { INPUT } from '../config'
import { haptic } from '../core/haptics'
import { type Draft, type DraftAction, SUFFIX_LABEL, type Suffix } from '../game/draft'
import { useI18n } from '../i18n/context'
import { BackspaceIcon } from './icons'

const DIGIT_ROWS = [
  ['1', '2', '3'],
  ['4', '5', '6'],
  ['7', '8', '9'],
] as const

// Same keys for every puzzle: hiding "bn" on small answers would leak the magnitude.
const SUFFIX_ROWS: ReadonlyArray<Exclude<Suffix, ''>> = ['k', 'mn', 'bn']

interface KeypadProps {
  draft: Draft
  onKey: (action: DraftAction) => void
  onSubmit: () => void
  canSubmit: boolean
  describedBy?: string
}

export function Keypad({ draft, onKey, onSubmit, canSubmit, describedBy }: KeypadProps) {
  const { locale, t } = useI18n()
  const longPress = useRef({ timer: 0, fired: false })

  // A tapped key must not keep focus, or a hardware Enter would re-press it.
  // Keyboard activation (detail === 0) keeps focus for keyboard users.
  const press = (e: MouseEvent<HTMLButtonElement>, run: () => void) => {
    if (e.detail > 0) e.currentTarget.blur()
    haptic('tap')
    run()
  }

  const startLongPress = () => {
    longPress.current.fired = false
    window.clearTimeout(longPress.current.timer)
    longPress.current.timer = window.setTimeout(() => {
      longPress.current.fired = true
      haptic('select')
      onKey({ type: 'clear' })
    }, INPUT.longPressMs)
  }
  const cancelLongPress = () => window.clearTimeout(longPress.current.timer)

  return (
    <div className="keypad px" role="group" aria-label={t.numberPad} onContextMenu={(e) => e.preventDefault()}>
      {DIGIT_ROWS.map((row, r) => (
        <Fragment key={r}>
          {row.map((d) => (
            <button key={d} type="button" className="key" onClick={(e) => press(e, () => onKey({ type: 'digit', digit: d }))}>
              {d}
            </button>
          ))}
          <button
            type="button"
            className="key key--suffix"
            aria-label={t.suffixName[SUFFIX_ROWS[r]]}
            aria-pressed={draft.suffix === SUFFIX_ROWS[r]}
            onClick={(e) => press(e, () => onKey({ type: 'suffix', suffix: SUFFIX_ROWS[r] }))}
          >
            {SUFFIX_LABEL[locale][SUFFIX_ROWS[r]]}
          </button>
        </Fragment>
      ))}
      <button type="button" className="key" aria-label={t.decimalName} onClick={(e) => press(e, () => onKey({ type: 'dot' }))}>
        {t.decimalKey}
      </button>
      <button type="button" className="key" onClick={(e) => press(e, () => onKey({ type: 'digit', digit: '0' }))}>
        0
      </button>
      <button
        type="button"
        className="key"
        aria-label={t.deleteName}
        onPointerDown={startLongPress}
        onPointerUp={cancelLongPress}
        onPointerLeave={cancelLongPress}
        onPointerCancel={cancelLongPress}
        onClick={(e) => {
          if (longPress.current.fired) {
            longPress.current.fired = false
            return
          }
          press(e, () => onKey({ type: 'back' }))
        }}
      >
        <BackspaceIcon />
      </button>
      <button
        type="button"
        className="key key--submit"
        aria-disabled={!canSubmit}
        aria-describedby={describedBy}
        onClick={(e) => press(e, onSubmit)}
      >
        {t.submit}
      </button>
    </div>
  )
}
