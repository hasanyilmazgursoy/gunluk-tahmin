import { describe, expect, it } from 'vitest'
import { MINUS, NARROW_NBSP, formatDeviation, formatNumber, formatTick, formatWithUnit, parseGuess } from './number'

const ok = (value: number) => ({ ok: true, value })
const tr = (s: string, unit?: Parameters<typeof parseGuess>[1]) => parseGuess(s, unit, 'tr')

describe('parseGuess (Turkish)', () => {
  it('reads the dot as thousands and the comma as decimal', () => {
    expect(tr('1.200')).toEqual(ok(1200))
    expect(tr('1,200')).toEqual(ok(1.2))
    expect(tr('1,5')).toEqual(ok(1.5))
    expect(tr('1.234,5')).toEqual(ok(1234.5))
    expect(tr('1.234.567')).toEqual(ok(1_234_567))
    expect(tr('12.5')).toEqual(ok(12.5))
  })

  it('accepts Turkish magnitude words', () => {
    expect(tr('12 bin')).toEqual(ok(12_000))
    expect(tr('12bin')).toEqual(ok(12_000))
    expect(tr('3 milyon')).toEqual(ok(3e6))
    expect(tr('2,5 mn')).toEqual(ok(2.5e6))
    expect(tr('2 milyar')).toEqual(ok(2e9))
    expect(tr('4 mr')).toEqual(ok(4e9))
    expect(tr('1,2k')).toEqual(ok(1200))
  })

  it('handles Turkish capitals (İ / I)', () => {
    expect(tr('3 MİLYON')).toEqual(ok(3e6))
    expect(tr('3 MILYON')).toEqual(ok(3e6))
    expect(tr('12 BİN')).toEqual(ok(12_000))
  })

  it('does not read a bare "b" as billion', () => {
    expect(tr('2b')).toEqual({ ok: false, reason: 'invalid' })
    expect(parseGuess('2b')).toEqual(ok(2e9))
  })

  it('strips Turkish unit words', () => {
    expect(tr('330 metre', 'm')).toEqual(ok(330))
    expect(tr('5 ton', 't')).toEqual(ok(5))
    expect(tr('940 kilogram', 'kg')).toEqual(ok(940))
  })
})

describe('formatting (Turkish)', () => {
  it('groups with dots and uses a decimal comma', () => {
    expect(formatNumber(12500, 'tr')).toBe('12.500')
    expect(formatNumber(12.5, 'tr')).toBe('12,5')
    expect(formatNumber(1_234_567, 'tr')).toBe('1.234.567')
    expect(formatWithUnit(12500, 'm', 'tr')).toBe(`12.500${NARROW_NBSP}m`)
  })

  it('formats compact tick labels', () => {
    expect(formatTick(150, 'tr')).toBe('150')
    expect(formatTick(1500, 'tr')).toBe('1.500')
    expect(formatTick(25000, 'tr')).toBe(`25${NARROW_NBSP}bin`)
    expect(formatTick(12500, 'tr')).toBe(`12,5${NARROW_NBSP}bin`)
    expect(formatTick(1.2e6, 'tr')).toBe(`1,2${NARROW_NBSP}mn`)
    expect(formatTick(1e9, 'tr')).toBe(`1${NARROW_NBSP}mr`)
    expect(formatTick(0.25, 'tr')).toBe('0,25')
  })

  it('writes the percent sign first and factors in Turkish', () => {
    expect(formatDeviation({ kind: 'exact' }, 'tr')).toBe('tam')
    expect(formatDeviation({ kind: 'percent', percent: 4.2 }, 'tr')).toBe('+%4,2')
    expect(formatDeviation({ kind: 'percent', percent: -37.4 }, 'tr')).toBe(`${MINUS}%37`)
    expect(formatDeviation({ kind: 'factor', factor: 2.34, direction: 'low' }, 'tr')).toBe('2,3× düşük')
    expect(formatDeviation({ kind: 'factor', factor: 8, direction: 'high' }, 'tr')).toBe('8× yüksek')
    expect(formatDeviation({ kind: 'factor', factor: 12.4, direction: 'high' }, 'tr')).toBe('12× yüksek')
  })
})
