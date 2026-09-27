import { describe, expect, it } from 'vitest'
import { detectLocale, isLocale } from './locale'

describe('detectLocale', () => {
  it('picks the first supported language', () => {
    expect(detectLocale(['tr-TR', 'en-US'])).toBe('tr')
    expect(detectLocale(['en-GB', 'tr-TR'])).toBe('en')
    expect(detectLocale(['de-DE', 'tr'])).toBe('tr')
    expect(detectLocale(['TR'])).toBe('tr')
  })

  it('falls back to English', () => {
    expect(detectLocale([])).toBe('en')
    expect(detectLocale(['de-DE', 'fr'])).toBe('en')
  })
})

describe('isLocale', () => {
  it('accepts only supported codes', () => {
    expect(isLocale('tr')).toBe(true)
    expect(isLocale('en')).toBe(true)
    expect(isLocale('TR')).toBe(false)
    expect(isLocale('de')).toBe(false)
    expect(isLocale(undefined)).toBe(false)
  })
})
