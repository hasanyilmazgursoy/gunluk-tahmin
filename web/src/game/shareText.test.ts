import { describe, expect, it } from 'vitest'
import { evaluateGame } from './feedback'
import { gameShareText } from './shareText'

const SITE = 'https://example.app/'

describe('gameShareText', () => {
  it('formats a win', () => {
    const { results, status } = evaluateGame([100, 300, 230], 227, 0.05)
    expect(
      gameShareText({ gameName: 'Codename', n: 7, status, results, maxGuesses: 5, emoji: '🗼', site: SITE }),
    ).toBe('Codename #7 3/5 🗼\n🟥⬆️\n🟧⬇️\n🟩\nhttps://example.app/?p=7')
  })

  it('formats a loss with X', () => {
    const { results, status } = evaluateGame([1, 2, 3, 4, 5], 8849, 0.05)
    const text = gameShareText({ gameName: 'Codename', n: 12, status, results, maxGuesses: 5, emoji: '', site: SITE })
    expect(text.split('\n')[0]).toBe('Codename #12 X/5')
    expect(text.split('\n')).toHaveLength(7)
  })

  it('never leaks the answer or the guesses', () => {
    const { results, status } = evaluateGame([5000, 9000, 8800], 8849, 0.05)
    const text = gameShareText({ gameName: 'Codename', n: 3, status, results, maxGuesses: 5, emoji: '⛰️', site: SITE })
    for (const secret of ['8849', '8,849', '5000', '9000', '8800']) expect(text).not.toContain(secret)
  })
})
