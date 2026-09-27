import { createContext, useContext } from 'react'
import type { Locale } from '../core/locale'
import { type Copy, copyFor } from '../game/copy'

export interface I18n {
  locale: Locale
  t: Copy
  setLocale: (locale: Locale) => void
}

export const LocaleContext = createContext<I18n>({ locale: 'en', t: copyFor('en'), setLocale: () => {} })

export function useI18n(): I18n {
  return useContext(LocaleContext)
}
