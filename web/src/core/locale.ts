// Supported UI languages and how the initial one is chosen. Game-agnostic: the
// strings themselves live with each game.

export type Locale = 'en' | 'tr'

export const LOCALES: readonly Locale[] = ['en', 'tr']

// BCP 47 tags for Intl number and date formatting.
export const INTL_LOCALE: Record<Locale, string> = { en: 'en-US', tr: 'tr-TR' }

export function isLocale(x: unknown): x is Locale {
  return typeof x === 'string' && (LOCALES as readonly string[]).includes(x)
}

// First supported language in the browser's preference list, else English.
// ['de-DE', 'tr'] → 'tr'; ['en-GB', 'tr-TR'] → 'en'.
export function detectLocale(languages: readonly string[]): Locale {
  for (const tag of languages) {
    const base = tag.toLowerCase().split('-')[0]
    if (isLocale(base)) return base
  }
  return 'en'
}
