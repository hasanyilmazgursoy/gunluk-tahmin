import { describe, expect, it } from 'vitest'
import {
  formatDeviation,
  formatNumber,
  formatTick,
  formatWithUnit,
  parseGuess,
  type ParseResult,
} from './number'

const ok = (value: number): ParseResult => ({ ok: true, value })
const fail = (reason: string) => ({ ok: false, reason })

describe('parseGuess', () => {
  it('reads plain integers and decimals', () => {
    expect(parseGuess('1200')).toEqual(ok(1200))
    expect(parseGuess('12.5')).toEqual(ok(12.5))
    expect(parseGuess('.5')).toEqual(ok(0.5))
    expect(parseGuess('5.')).toEqual(ok(5))
  })

  it('strips spaces and grouping characters', () => {
    expect(parseGuess('8 849')).toEqual(ok(8849))
    expect(parseGuess('8 849')).toEqual(ok(8849))
    expect(parseGuess("1'000'000")).toEqual(ok(1_000_000))
    expect(parseGuess('  42  ')).toEqual(ok(42))
  })

  it('handles comma and dot conventions', () => {
    expect(parseGuess('1,200')).toEqual(ok(1200))
    expect(parseGuess('1.200')).toEqual(ok(1.2)) // ambiguous: English reading
    expect(parseGuess('1,5')).toEqual(ok(1.5)) // German keypads
    expect(parseGuess('0,500')).toEqual(ok(0.5))
    expect(parseGuess('1.234,5')).toEqual(ok(1234.5))
    expect(parseGuess('1,234.5')).toEqual(ok(1234.5))
    expect(parseGuess('1,234,567')).toEqual(ok(1_234_567))
    expect(parseGuess('1.234.567')).toEqual(ok(1_234_567))
    expect(parseGuess('1,23,456')).toEqual(ok(123_456))
  })

  it('accepts magnitude suffixes but not a bare M', () => {
    expect(parseGuess('1.2k')).toEqual(ok(1200))
    expect(parseGuess('12K')).toEqual(ok(12_000))
    expect(parseGuess('2bn')).toEqual(ok(2e9))
    expect(parseGuess('2B')).toEqual(ok(2e9))
    expect(parseGuess('3.5mn')).toEqual(ok(3_500_000))
    expect(parseGuess('4 million')).toEqual(ok(4e6))
    expect(parseGuess('3M')).toEqual(fail('invalid'))
  })

  it('strips a trailing unit that matches the puzzle', () => {
    expect(parseGuess('330m', 'm')).toEqual(ok(330))
    expect(parseGuess('330 metres', 'm')).toEqual(ok(330))
    expect(parseGuess('3M', 'm')).toEqual(ok(3))
    expect(parseGuess('6000kg', 'kg')).toEqual(ok(6000))
    expect(parseGuess('1.2k m', 'm')).toEqual(ok(1200))
    expect(parseGuess('330m', 'kg')).toEqual(fail('invalid'))
    expect(parseGuess('m', 'm')).toEqual(fail('invalid'))
  })

  it('rejects garbage, non-positive and huge values', () => {
    expect(parseGuess('')).toEqual(fail('empty'))
    expect(parseGuess('   ')).toEqual(fail('empty'))
    expect(parseGuess('0')).toEqual(fail('nonPositive'))
    expect(parseGuess('0.000')).toEqual(fail('nonPositive'))
    expect(parseGuess('-5')).toEqual(fail('nonPositive'))
    expect(parseGuess('1e3')).toEqual(fail('invalid'))
    expect(parseGuess('+5')).toEqual(fail('invalid'))
    expect(parseGuess('.')).toEqual(fail('invalid'))
    expect(parseGuess('abc')).toEqual(fail('invalid'))
    expect(parseGuess('Infinity')).toEqual(fail('invalid'))
    expect(parseGuess('NaN')).toEqual(fail('invalid'))
    expect(parseGuess('1.2,3.4')).toEqual(fail('invalid'))
    expect(parseGuess('2000bn')).toEqual(fail('tooLarge'))
  })

  it('removes float noise from suffix multiplication', () => {
    expect(parseGuess('1.1k')).toEqual(ok(1100))
    expect(parseGuess('0.3mn')).toEqual(ok(300_000))
  })
})

describe('formatting', () => {
  it('groups thousands and keeps up to 3 decimals', () => {
    expect(formatNumber(12500)).toBe('12,500')
    expect(formatNumber(12.5)).toBe('12.5')
    expect(formatNumber(1_234_567)).toBe('1,234,567')
  })

  it('joins units with a narrow no-break space', () => {
    expect(formatWithUnit(12500, 'm')).toBe('12,500 m')
    expect(formatWithUnit(40, 'count')).toBe('40')
  })

  it('formats compact tick labels', () => {
    expect(formatTick(150)).toBe('150')
    expect(formatTick(1500)).toBe('1,500')
    expect(formatTick(25000)).toBe('25k')
    expect(formatTick(12500)).toBe('12.5k')
    expect(formatTick(1.2e6)).toBe('1.2mn')
    expect(formatTick(1e9)).toBe('1bn')
    expect(formatTick(0.25)).toBe('0.25')
  })

  it('formats deviations with a true minus and ×', () => {
    expect(formatDeviation({ kind: 'exact' })).toBe('exact')
    expect(formatDeviation({ kind: 'percent', percent: 4.2 })).toBe('+4.2%')
    expect(formatDeviation({ kind: 'percent', percent: -37.4 })).toBe('−37%')
    expect(formatDeviation({ kind: 'percent', percent: 0.25 })).toBe('+0.25%')
    expect(formatDeviation({ kind: 'factor', factor: 2.34, direction: 'low' })).toBe('2.3× too low')
    expect(formatDeviation({ kind: 'factor', factor: 8, direction: 'high' })).toBe('8× too high')
    expect(formatDeviation({ kind: 'factor', factor: 12.4, direction: 'high' })).toBe('12× too high')
  })
})
