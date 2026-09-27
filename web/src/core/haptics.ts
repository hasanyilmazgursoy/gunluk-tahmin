// Haptic feedback behind a driver, so the native build can swap in Capacitor
// Haptics. The web driver uses navigator.vibrate (a no-op on iOS Safari).

import { HAPTICS } from '../config'

export type Haptic = 'tap' | 'select' | 'success' | 'warning' | 'error'

export interface HapticsDriver {
  fire(kind: Haptic): void
}

const PATTERNS: Record<Haptic, number | number[]> = {
  tap: 8,
  select: 12,
  success: [12, 60, 24],
  warning: [20, 40, 20],
  error: [30, 50, 30],
}

const webDriver: HapticsDriver = {
  fire: (kind) => {
    if (typeof navigator.vibrate === 'function') navigator.vibrate(PATTERNS[kind])
  },
}

let driver: HapticsDriver = webDriver

export function setHapticsDriver(next: HapticsDriver): void {
  driver = next
}

export function haptic(kind: Haptic): void {
  if (kind === 'tap' && !HAPTICS.keyTaps) return
  try {
    driver.fire(kind)
  } catch {
    // Haptics must never break the game.
  }
}
