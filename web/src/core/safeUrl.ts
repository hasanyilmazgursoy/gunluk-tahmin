import { EXTERNAL_HOSTS } from '../config'

// Returns a normalized URL only for https links on allowlisted hosts. Content will
// come from an API in phase 2, so links are checked at runtime, not just in tests.
export function safeExternalUrl(raw: string, hosts: readonly string[] = EXTERNAL_HOSTS): string | null {
  let url: URL
  try {
    url = new URL(raw)
  } catch {
    return null
  }
  if (url.protocol !== 'https:') return null
  if (url.username || url.password || url.port) return null
  if (!hosts.includes(url.hostname)) return null
  return url.href
}
