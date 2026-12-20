/**
 * Deterministic RNG for AFOW. The state is a single unsigned 32-bit integer,
 * so a game can be saved and resumed without losing its random stream.
 *
 * Algorithm: xmur3 string hash -> mulberry32 PRNG.
 */

export function hashSeed(seed: string | number): number {
  if (typeof seed === 'number') {
    return seed >>> 0
  }

  let h = 1779033703 ^ seed.length
  for (let i = 0; i < seed.length; i++) {
    h = Math.imul(h ^ seed.charCodeAt(i), 3432918353)
    h = (h << 13) | (h >>> 19)
  }

  h = Math.imul(h ^ (h >>> 16), 2246822507)
  h = Math.imul(h ^ (h >>> 13), 3266489909)
  return (h ^ (h >>> 16)) >>> 0
}

export interface RandomStep {
  value: number
  state: number
}

export function nextRandom(state: number): RandomStep {
  const nextState = (state + 0x6d2b79f5) >>> 0
  let t = nextState
  t = Math.imul(t ^ (t >>> 15), t | 1)
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
  const value = ((t ^ (t >>> 14)) >>> 0) / 4294967296

  return { value, state: nextState }
}

export function randomInt(state: number, min: number, max: number): RandomStep {
  if (!Number.isInteger(min) || !Number.isInteger(max) || max < min) {
    throw new Error(`Invalid randomInt range: ${min}..${max}`)
  }

  const step = nextRandom(state)
  const span = max - min + 1
  return { value: min + Math.floor(step.value * span), state: step.state }
}

export interface PickStep<T> {
  value: T
  state: number
}

export function pickOne<T>(state: number, items: readonly T[]): PickStep<T> {
  if (items.length === 0) {
    throw new Error('Cannot pick from an empty list')
  }

  const step = randomInt(state, 0, items.length - 1)
  return { value: items[step.value] as T, state: step.state }
}

export interface ShuffleStep<T> {
  value: T[]
  state: number
}

export function shuffle<T>(state: number, items: readonly T[]): ShuffleStep<T> {
  const result = [...items]
  let currentState = state

  for (let i = result.length - 1; i > 0; i--) {
    const step = randomInt(currentState, 0, i)
    const temp = result[i] as T
    result[i] = result[step.value] as T
    result[step.value] = temp
    currentState = step.state
  }

  return { value: result, state: currentState }
}
