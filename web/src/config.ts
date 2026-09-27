// Working codename — display only, will change once the game has a real name.
export const GAME_NAME = 'Codename'

// Stable forever: localStorage keys depend on it. Do not derive from GAME_NAME.
export const STORAGE_NAMESPACE = 'dng'

// Local calendar date of puzzle #1 (YYYY-MM-DD). Set to launch day before sharing.
export const EPOCH_DATE = '2026-10-05'

export const MAX_GUESSES = 5

export const FEEDBACK = {
  // Win if |guess - answer| / answer <= tolerance. Puzzles may override (max 0.15).
  defaultTolerance: 0.05,
  // Symmetric ratio max(g/a, a/g) thresholds for the non-winning bands.
  veryCloseRatio: 1.25,
  closeRatio: 2,
} as const

// Absolute site URL used in share text. Set VITE_SITE_URL at build time.
export const SITE_URL: string = import.meta.env.VITE_SITE_URL ?? 'http://localhost:5173'
