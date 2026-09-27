import { describe, expect, it } from 'vitest'
import { safeExternalUrl } from './safeUrl'

describe('safeExternalUrl', () => {
  it('accepts https links on allowlisted hosts', () => {
    expect(safeExternalUrl('https://commons.wikimedia.org/wiki/File:X.jpg')).toBe(
      'https://commons.wikimedia.org/wiki/File:X.jpg',
    )
    expect(safeExternalUrl('https://www.wikidata.org/wiki/Q243')).toBe('https://www.wikidata.org/wiki/Q243')
  })

  it('rejects other schemes, hosts, credentials and ports', () => {
    for (const bad of [
      'javascript:alert(1)',
      'data:text/html,hi',
      'http://commons.wikimedia.org/x',
      'https://evil.example/x',
      'https://commons.wikimedia.org.evil.example/x',
      'https://user:pass@commons.wikimedia.org/x',
      'https://commons.wikimedia.org:8443/x',
      '//commons.wikimedia.org/x',
      'not a url',
      '',
    ]) {
      expect(safeExternalUrl(bad)).toBeNull()
    }
  })
})
