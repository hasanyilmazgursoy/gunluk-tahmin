import type { ReactNode } from 'react'
import { safeExternalUrl } from '../core/safeUrl'

// The only way to render an outbound link. Unsafe URLs degrade to plain text.
// Single place to swap in the native in-app browser later.
export function ExternalLink({ href, children }: { href: string; children: ReactNode }) {
  const safe = safeExternalUrl(href)
  if (!safe) return <span>{children}</span>
  return (
    <a href={safe} target="_blank" rel="noopener noreferrer">
      {children}
    </a>
  )
}
