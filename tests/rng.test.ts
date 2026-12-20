import { describe, expect, it } from 'vitest'
import { hashSeed, nextRandom, pickOne, randomInt } from '../src/engine/rng'

describe('seeded rng', () => {
  it('is deterministic for the same seed', () => {
    const seed = hashSeed('AFOW-1983')
    const first = nextRandom(seed)
    const second = nextRandom(seed)

    expect(first.value).toBe(second.value)
    expect(first.state).toBe(second.state)
  })

  it('produces a different stream for a different seed', () => {
    const first = nextRandom(hashSeed('AFOW-1983'))
    const second = nextRandom(hashSeed('AFOW-1984'))

    expect(first.value).not.toBe(second.value)
  })

  it('returns integers inside the requested range', () => {
    let state = hashSeed('range')

    for (let i = 0; i < 100; i++) {
      const result = randomInt(state, 1, 6)
      expect(Number.isInteger(result.value)).toBe(true)
      expect(result.value).toBeGreaterThanOrEqual(1)
      expect(result.value).toBeLessThanOrEqual(6)
      state = result.state
    }
  })

  it('picks from a non-empty list', () => {
    const result = pickOne(hashSeed('pick'), ['a', 'b', 'c'])

    expect(['a', 'b', 'c']).toContain(result.value)
  })
})
