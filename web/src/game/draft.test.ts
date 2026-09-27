import { describe, expect, it } from 'vitest'
import {
  type Draft,
  type DraftAction,
  EMPTY_DRAFT,
  draftDisplay,
  draftFromValue,
  draftReducer,
  draftValue,
} from './draft'
import { NARROW_NBSP } from './number'

const run = (actions: DraftAction[], start: Draft = EMPTY_DRAFT) => actions.reduce((s, a) => draftReducer(s, a), start)
const digits = (s: string): DraftAction[] =>
  [...s].map((c) => (c === '.' ? { type: 'dot' } : { type: 'digit', digit: c }))

describe('draftReducer', () => {
  it('builds a number from keys', () => {
    expect(run(digits('12.5'))).toEqual({ mantissa: '12.5', suffix: '' })
  })

  it('never keeps a leading zero', () => {
    expect(run(digits('007'))).toEqual({ mantissa: '7', suffix: '' })
    expect(run(digits('0.5')).mantissa).toBe('0.5')
  })

  it('starts a bare decimal point as 0.', () => {
    expect(run([{ type: 'dot' }]).mantissa).toBe('0.')
    expect(run([{ type: 'dot' }, { type: 'dot' }]).mantissa).toBe('0.')
  })

  it('caps length and decimals', () => {
    expect(run(digits('123456789')).mantissa).toBe('1234567')
    expect(run(digits('1.23456')).mantissa).toBe('1.234')
  })

  it('removes the suffix before digits on backspace', () => {
    const s = run([...digits('12'), { type: 'suffix', suffix: 'k' }])
    expect(draftDisplay(s, 'en')).toBe('12k')
    const b1 = draftReducer(s, { type: 'back' })
    expect(draftDisplay(b1, 'en')).toBe('12')
    expect(draftDisplay(draftReducer(b1, { type: 'back' }), 'en')).toBe('1')
  })

  it('toggles and replaces suffixes, only after a positive number', () => {
    expect(run([{ type: 'suffix', suffix: 'k' }])).toEqual(EMPTY_DRAFT)
    expect(run([...digits('0.'), { type: 'suffix', suffix: 'k' }]).suffix).toBe('')
    const k = run([...digits('3'), { type: 'suffix', suffix: 'k' }])
    expect(draftReducer(k, { type: 'suffix', suffix: 'k' }).suffix).toBe('')
    expect(draftReducer(k, { type: 'suffix', suffix: 'mn' }).suffix).toBe('mn')
  })

  it('ignores anything that is not a single digit', () => {
    expect(run([{ type: 'digit', digit: 'x' }, { type: 'digit', digit: '12' }])).toEqual(EMPTY_DRAFT)
  })

  it('clears everything', () => {
    expect(run([...digits('42'), { type: 'suffix', suffix: 'bn' }, { type: 'clear' }])).toEqual(EMPTY_DRAFT)
  })
})

describe('draftValue', () => {
  it('reads the internal form, never the locale form', () => {
    expect(draftValue({ mantissa: '1.2', suffix: '' })).toEqual({ ok: true, value: 1.2 })
    expect(draftValue({ mantissa: '1.200', suffix: '' })).toEqual({ ok: true, value: 1.2 })
    expect(draftValue({ mantissa: '12.5', suffix: 'k' })).toEqual({ ok: true, value: 12500 })
    expect(draftValue({ mantissa: '1.1', suffix: 'k' })).toEqual({ ok: true, value: 1100 })
    expect(draftValue({ mantissa: '3', suffix: 'bn' })).toEqual({ ok: true, value: 3e9 })
  })

  it('reports empty, zero and huge drafts', () => {
    expect(draftValue(EMPTY_DRAFT)).toEqual({ ok: false, reason: 'empty' })
    expect(draftValue({ mantissa: '0.', suffix: '' })).toEqual({ ok: false, reason: 'nonPositive' })
    expect(draftValue({ mantissa: '5000', suffix: 'bn' })).toEqual({ ok: false, reason: 'tooLarge' })
  })
})

describe('draftDisplay', () => {
  it('renders per locale', () => {
    const d: Draft = { mantissa: '12.5', suffix: 'k' }
    expect(draftDisplay(d, 'en')).toBe('12.5k')
    expect(draftDisplay(d, 'tr')).toBe(`12,5${NARROW_NBSP}bin`)
    expect(draftDisplay({ mantissa: '2', suffix: 'bn' }, 'tr')).toBe(`2${NARROW_NBSP}mr`)
    expect(draftDisplay({ mantissa: '40', suffix: '' }, 'tr')).toBe('40')
  })
})

describe('draftFromValue', () => {
  it('keeps short values plain and compacts long ones', () => {
    expect(draftFromValue(1200)).toEqual({ mantissa: '1200', suffix: '' })
    expect(draftFromValue(1234567)).toEqual({ mantissa: '1234567', suffix: '' })
    expect(draftFromValue(12_500_000)).toEqual({ mantissa: '12.5', suffix: 'mn' })
    expect(draftFromValue(12_345_678)).toBeNull()
    expect(draftFromValue(2e9)).toEqual({ mantissa: '2', suffix: 'bn' })
  })

  it('returns null when the value cannot fit the keypad', () => {
    expect(draftFromValue(123_456_789.5)).toBeNull()
    expect(draftFromValue(1.23456)).toBeNull()
  })
})
