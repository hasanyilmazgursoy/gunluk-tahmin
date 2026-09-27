import { type ReactNode, useCallback, useEffect, useMemo, useState } from 'react'
import { STORAGE_NAMESPACE } from '../config'
import { type Locale, detectLocale, isLocale } from '../core/locale'
import { probeStorage } from '../core/storage'
import { copyFor } from '../game/copy'
import { LocaleContext } from './context'

const PREFERENCE_KEY = `${STORAGE_NAMESPACE}:lang`

// ?lang= wins (handy for testing), then the player's saved choice, then the browser.
function initialLocale(): Locale {
  const param = new URLSearchParams(window.location.search).get('lang')
  if (isLocale(param)) return param
  try {
    const saved = probeStorage(() => window.localStorage)?.getItem(PREFERENCE_KEY)
    if (isLocale(saved)) return saved
  } catch {
    // Storage unavailable: fall through to the browser language.
  }
  const languages = navigator.languages?.length ? navigator.languages : [navigator.language]
  return detectLocale(languages)
}

export function LocaleProvider({ children }: { children: ReactNode }) {
  const [locale, setLocaleState] = useState(initialLocale)

  const setLocale = useCallback((next: Locale) => {
    setLocaleState(next)
    try {
      probeStorage(() => window.localStorage)?.setItem(PREFERENCE_KEY, next)
    } catch {
      // Not saved; the choice still applies for this visit.
    }
  }, [])

  // lang drives screen-reader pronunciation and Turkish-correct CSS uppercase (i → İ).
  useEffect(() => {
    document.documentElement.lang = locale
    document.title = copyFor(locale).title
  }, [locale])

  const value = useMemo(() => ({ locale, t: copyFor(locale), setLocale }), [locale, setLocale])
  return <LocaleContext value={value}>{children}</LocaleContext>
}
