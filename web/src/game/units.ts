export type UnitCode = 'm' | 'km' | 'kg' | 't' | 'count'

export interface UnitDef {
  symbol: string
  // Plural name for screen readers and labels, e.g. "metres".
  name: string
  // Accepted trailing spellings when typing a guess, longest first.
  aliases: readonly string[]
}

export const UNITS: Record<UnitCode, UnitDef> = {
  m: { symbol: 'm', name: 'metres', aliases: ['metres', 'meters', 'metre', 'meter', 'm'] },
  km: {
    symbol: 'km',
    name: 'kilometres',
    aliases: ['kilometres', 'kilometers', 'kilometre', 'kilometer', 'km'],
  },
  kg: {
    symbol: 'kg',
    name: 'kilograms',
    aliases: ['kilograms', 'kilogram', 'kilos', 'kilo', 'kg'],
  },
  t: { symbol: 't', name: 'tonnes', aliases: ['tonnes', 'tonne', 'tons', 'ton', 't'] },
  count: { symbol: '', name: '', aliases: [] },
}

export function isUnitCode(x: unknown): x is UnitCode {
  return typeof x === 'string' && Object.hasOwn(UNITS, x)
}
