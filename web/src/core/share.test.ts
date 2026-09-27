import { describe, expect, it, vi } from 'vitest'
import { type ShareDriver, buildShareText, shareOrCopy, shareUrl } from './share'

describe('shareUrl', () => {
  it('points at a puzzle number and drops existing query and hash', () => {
    expect(shareUrl('https://example.app/', 7)).toBe('https://example.app/?p=7')
    expect(shareUrl('https://example.app/play?x=1#top', 12)).toBe('https://example.app/play?p=12')
  })
})

describe('buildShareText', () => {
  it('puts the URL on the last line', () => {
    expect(buildShareText({ title: 'T #1 2/5', rows: ['a', 'b'], url: 'https://x/?p=1' })).toBe(
      'T #1 2/5\na\nb\nhttps://x/?p=1',
    )
  })
})

const driver = (over: Partial<ShareDriver>): ShareDriver => ({
  canUseShareSheet: () => true,
  share: vi.fn(async () => {}),
  copy: vi.fn(async () => {}),
  ...over,
})

describe('shareOrCopy', () => {
  it('uses the share sheet when available', async () => {
    const d = driver({})
    expect(await shareOrCopy('hi', d)).toBe('shared')
    expect(d.share).toHaveBeenCalledWith({ text: 'hi' })
    expect(d.copy).not.toHaveBeenCalled()
  })

  it('calls share synchronously to keep the user gesture', () => {
    const d = driver({})
    void shareOrCopy('hi', d)
    expect(d.share).toHaveBeenCalledOnce()
  })

  it('does nothing more when the user cancels', async () => {
    const d = driver({ share: vi.fn(async () => Promise.reject(new DOMException('x', 'AbortError'))) })
    expect(await shareOrCopy('hi', d)).toBe('cancelled')
    expect(d.copy).not.toHaveBeenCalled()
  })

  it('falls back to copying on other share errors or without a share sheet', async () => {
    const d1 = driver({ share: vi.fn(async () => Promise.reject(new DOMException('x', 'NotAllowedError'))) })
    expect(await shareOrCopy('hi', d1)).toBe('copied')
    const d2 = driver({ canUseShareSheet: () => false })
    expect(await shareOrCopy('hi', d2)).toBe('copied')
    expect(d2.share).not.toHaveBeenCalled()
  })

  it('reports failure when copying fails too', async () => {
    const d = driver({ canUseShareSheet: () => false, copy: vi.fn(async () => Promise.reject(new Error('no'))) })
    expect(await shareOrCopy('hi', d)).toBe('failed')
  })
})
