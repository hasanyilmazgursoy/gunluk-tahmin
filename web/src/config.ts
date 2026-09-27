// Working codename — display only, will change once the game has a real name.
export const GAME_NAME = 'Codename'

// Stable forever: localStorage keys depend on it. Do not derive from GAME_NAME.
export const STORAGE_NAMESPACE = 'dng'

// Local calendar date of puzzle #1 (YYYY-MM-DD). Set to launch day before sharing.
export const EPOCH_DATE = '2026-10-05'

export const MAX_GUESSES = 5

export const FEEDBACK = {
  // Win if |guess - answer| / answer <= tolerance. Puzzles may override up to maxTolerance.
  defaultTolerance: 0.05,
  maxTolerance: 0.15,
  // Symmetric ratio max(g/a, a/g) thresholds for the non-winning bands.
  veryCloseRatio: 1.25,
  closeRatio: 2,
} as const

export const RULER = {
  // Kill switch: false hides the shaded feasible interval and keeps only guess flags.
  showFeasible: true,
  // Visible width, in decades, next to an open-ended bound.
  openSpanDecades: 1,
  minSpanDecades: 0.15,
  padRatio: 0.2,
  minPadDecades: 0.03,
  labelMinPx: 44,
  midMinPx: 16,
  minorMinPx: 6,
  tweenMs: 320,
} as const

export type InputMode = 'auto' | 'keypad' | 'native'

export const INPUT = {
  mode: 'auto' as InputMode,
  maxChars: 7,
  maxDecimals: 3,
  maxValue: 1e12,
  longPressMs: 500,
} as const

export const HAPTICS = {
  // Vibration per key tap feels crude on the web; the native build turns it on.
  keyTaps: false,
} as const

// The only hosts external links may point to (credits and sources).
export const EXTERNAL_HOSTS: readonly string[] = [
  'commons.wikimedia.org',
  'upload.wikimedia.org',
  'www.wikidata.org',
  'en.wikipedia.org',
  'creativecommons.org',
]

// Absolute site URL used in share text. Never use location.origin: it is
// capacitor://localhost inside the native app.
export const SITE_URL: string = import.meta.env.VITE_SITE_URL ?? 'http://localhost:5173'
