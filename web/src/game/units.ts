import type { Locale } from '../core/locale'

export type UnitCode = 'm' | 'km' | 'kg' | 't' | 'count'

export interface UnitDef {
  symbol: string
  // Names for screen readers and labels, e.g. "metres" / "metre".
  names: Record<Locale, string>
  // Accepted trailing spellings when typing a guess (both languages), longest first.
  aliases: readonly string[]
}

export const UNITS: Record<UnitCode, UnitDef> = {
  m: {
    symbol: 'm',
    names: { en: 'metres', tr: 'metre' },
    aliases: ['metres', 'meters', 'metre', 'meter', 'm'],
  },
  km: {
    symbol: 'km',
    names: { en: 'kilometres', tr: 'kilometre' },
    aliases: ['kilometres', 'kilometers', 'kilometre', 'kilometer', 'km'],
  },
  kg: {
    symbol: 'kg',
    names: { en: 'kilograms', tr: 'kilogram' },
    aliases: ['kilograms', 'kilogram', 'kilos', 'kilo', 'kg'],
  },
  t: {
    symbol: 't',
    names: { en: 'tonnes', tr: 'ton' },
    aliases: ['tonnes', 'tonne', 'tons', 'ton', 't'],
  },
  count: { symbol: '', names: { en: '', tr: '' }, aliases: [] },
}

export function isUnitCode(x: unknown): x is UnitCode {
  return typeof x === 'string' && Object.hasOwn(UNITS, x)
}
