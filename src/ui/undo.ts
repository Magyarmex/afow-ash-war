import type { GameState } from '../engine/types'

/**
 * Restore the state before the last order while preserving the current RNG
 * cursor. Undo is a convenience, not a way to reroll a seeded outcome.
 */
export function restoreUndoState(previous: GameState, current: GameState): GameState {
  return { ...previous, rngState: current.rngState }
}
