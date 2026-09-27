import { useEffect, useRef } from 'react'
import { Sheet } from './Sheet'
import { useI18n } from '../i18n/context'

// Last resort when neither the share sheet nor the clipboard is available
// (e.g. plain-HTTP previews): show the text pre-selected for manual copying.
export function ShareFallbackDialog({ text, onClose }: { text: string | null; onClose: () => void }) {
  const { t } = useI18n()
  const area = useRef<HTMLTextAreaElement>(null)

  useEffect(() => {
    if (text) area.current?.select()
  }, [text])

  return (
    <Sheet open={text !== null} title={t.copyResult} onClose={onClose}>
      <textarea
        ref={area}
        className="share-text"
        readOnly
        rows={(text ?? '').split('\n').length}
        value={text ?? ''}
        aria-label={t.resultText}
      />
    </Sheet>
  )
}
