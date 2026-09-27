import { useEffect, useRef } from 'react'
import { Sheet } from './Sheet'

// Last resort when neither the share sheet nor the clipboard is available
// (e.g. plain-HTTP previews): show the text pre-selected for manual copying.
export function ShareFallbackDialog({ text, onClose }: { text: string | null; onClose: () => void }) {
  const area = useRef<HTMLTextAreaElement>(null)

  useEffect(() => {
    if (text) area.current?.select()
  }, [text])

  return (
    <Sheet open={text !== null} title="Copy your result" onClose={onClose}>
      <textarea
        ref={area}
        className="share-text"
        readOnly
        rows={(text ?? '').split('\n').length}
        value={text ?? ''}
        aria-label="Result text"
      />
    </Sheet>
  )
}
