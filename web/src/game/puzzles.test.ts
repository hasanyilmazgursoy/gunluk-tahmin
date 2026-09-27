// Content checks for the bundled puzzles. They run in CI-style `npm test`, so a
// bad puzzle (wrong license, spoiler in the alt text, heavy image) never ships.

import { readFileSync, statSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'
import { PUZZLES, puzzleAt, validatePuzzle } from './puzzles'
import type { Puzzle } from './types'

const PUBLIC_DIR = fileURLToPath(new URL('../../public', import.meta.url))
const MAX_IMAGE_BYTES = 200_000

describe('bundled puzzles', () => {
  it('exist and have unique ids', () => {
    expect(PUZZLES.length).toBeGreaterThan(0)
    expect(new Set(PUZZLES.map((p) => p.id)).size).toBe(PUZZLES.length)
  })

  for (const [i, p] of PUZZLES.entries()) {
    describe(`#${i + 1} ${p.id}`, () => {
      it('passes validation', () => {
        expect(validatePuzzle(p)).toEqual([])
      })

      it('has a Turkish translation', () => {
        expect(p.tr).toBeDefined()
      })

      it('has a light, metadata-free image of the declared size', () => {
        const path = PUBLIC_DIR + p.image.src
        const bytes = readFileSync(path)
        expect(statSync(path).size).toBeLessThanOrEqual(MAX_IMAGE_BYTES)
        expect(bytes.subarray(0, 4).toString('latin1')).toBe('RIFF')
        expect(bytes.subarray(8, 12).toString('latin1')).toBe('WEBP')
        // WebP metadata chunks: EXIF, XMP and ICC profile.
        const text = bytes.toString('latin1')
        for (const chunk of ['EXIF', 'XMP ', 'ICCP']) expect(text.includes(chunk)).toBe(false)
        const { width, height } = webpSize(bytes)
        expect([width, height]).toEqual([p.image.width, p.image.height])
      })
    })
  }
})

describe('puzzleAt', () => {
  it('maps puzzle numbers to entries', () => {
    expect(puzzleAt(1)).toBe(PUZZLES[0])
    expect(puzzleAt(0)).toBeUndefined()
    expect(puzzleAt(1.5)).toBeUndefined()
    expect(puzzleAt(PUZZLES.length + 1)).toBeUndefined()
  })
})

describe('validatePuzzle', () => {
  const base = PUZZLES[0]
  const variant = (over: Partial<Puzzle>, image: Partial<Puzzle['image']> = {}): Puzzle => ({
    ...base,
    ...over,
    image: { ...base.image, ...image },
  })

  it('catches spoilers, bad licenses, unsafe links and loose tolerance', () => {
    expect(validatePuzzle(variant({ question: `Is it ${base.answer} m tall?` }))).not.toEqual([])
    expect(validatePuzzle(variant({}, { alt: `A ${base.answer} metre tower` }))).not.toEqual([])
    expect(validatePuzzle(variant({}, { license: 'All rights reserved' }))).not.toEqual([])
    expect(validatePuzzle(variant({}, { license: 'CC BY-SA 4.0', licenseUrl: undefined }))).not.toEqual([])
    expect(validatePuzzle(variant({}, { licenseUrl: 'http://creativecommons.org/licenses/by/2.0' }))).not.toEqual([])
    expect(validatePuzzle(variant({}, { sourceUrl: 'javascript:alert(1)' }))).not.toEqual([])
    expect(validatePuzzle(variant({}, { src: '/images/burj-khalifa-828m.webp' }))).not.toEqual([])
    expect(validatePuzzle(variant({ tolerance: 0.2 }))).not.toEqual([])
    expect(validatePuzzle(variant({ answer: -1 }))).not.toEqual([])
    const tr = base.tr ?? { question: 'Soru?', alt: 'Sahne', fact: 'Bilgi.' }
    expect(validatePuzzle(variant({ tr: { ...tr, question: `${base.answer} m mi?` } }))).not.toEqual([])
    expect(validatePuzzle(variant({ tr: { ...tr, fact: ' ' } }))).not.toEqual([])
  })
})

// Reads dimensions from a VP8, VP8L or VP8X WebP header.
function webpSize(b: Buffer): { width: number; height: number } {
  const kind = b.subarray(12, 16).toString('latin1')
  if (kind === 'VP8X') {
    return { width: 1 + b.readUIntLE(24, 3), height: 1 + b.readUIntLE(27, 3) }
  }
  if (kind === 'VP8L') {
    const bits = b.readUInt32LE(21)
    return { width: (bits & 0x3fff) + 1, height: ((bits >> 14) & 0x3fff) + 1 }
  }
  return { width: b.readUInt16LE(26) & 0x3fff, height: b.readUInt16LE(28) & 0x3fff }
}
