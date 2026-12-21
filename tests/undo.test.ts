import { describe, expect, it } from 'vitest'
import { createGame } from '../src/engine/state'
import { restoreUndoState } from '../src/ui/undo'

describe('order undo', () => {
  it('restores the previous state without rewinding the RNG cursor', () => {
    const previous = createGame({ seed: 'UNDO' })
    previous.rngState = 11
    const current = createGame({ seed: 'UNDO' })
    current.rngState = 99
    current.turn = 7

    const restored = restoreUndoState(previous, current)

    expect(restored.rngState).toBe(99)
    expect(restored.turn).toBe(previous.turn)
    expect(restored).not.toBe(previous)
  })
})
