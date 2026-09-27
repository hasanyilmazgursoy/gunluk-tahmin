// Share text and delivery. The URL goes inside the text (last line) rather than
// in Web Share's separate url field, which some targets drop or duplicate.

export function shareUrl(site: string, n: number): string {
  const url = new URL(site)
  url.search = ''
  url.hash = ''
  url.searchParams.set('p', String(n))
  return url.toString()
}

export function buildShareText(parts: { title: string; rows: readonly string[]; url: string }): string {
  return [parts.title, ...parts.rows, parts.url].join('\n')
}

export type ShareOutcome = 'shared' | 'copied' | 'cancelled' | 'failed'

export interface ShareDriver {
  canUseShareSheet(): boolean
  share(data: { text: string }): Promise<void>
  copy(text: string): Promise<void>
}

// The share sheet only on touch devices: desktop Chrome/Edge also expose
// navigator.share but open a clunky OS dialog; copying is better there.
export const browserShareDriver: ShareDriver = {
  canUseShareSheet: () =>
    typeof navigator.share === 'function' && window.matchMedia('(pointer: coarse)').matches,
  share: (data) => navigator.share(data),
  copy: async (text) => {
    if (!navigator.clipboard) throw new Error('Clipboard unavailable')
    await navigator.clipboard.writeText(text)
  },
}

const errorName = (e: unknown) =>
  typeof e === 'object' && e !== null && 'name' in e ? String((e as { name: unknown }).name) : ''

// Call straight from a click handler, with the text already built: awaiting
// anything before navigator.share loses the user gesture (Safari NotAllowedError).
export async function shareOrCopy(text: string, driver: ShareDriver = browserShareDriver): Promise<ShareOutcome> {
  if (driver.canUseShareSheet()) {
    try {
      await driver.share({ text })
      return 'shared'
    } catch (e) {
      if (errorName(e) === 'AbortError') return 'cancelled'
    }
  }
  try {
    await driver.copy(text)
    return 'copied'
  } catch {
    return 'failed'
  }
}
