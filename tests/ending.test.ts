import { describe, expect, it } from 'vitest'
import {
  computeEnding,
  computeMilitaryVictory,
  dominantBloc,
  finalizeGame,
} from '../src/engine/ending'
import { createGame, militaryPower } from '../src/engine/state'
import type { GameState } from '../src/engine/types'

function setPlayerDominance(state: GameState, dominant: boolean): void {
  const high = dominant ? 1000 : 0
  const low = dominant ? 0 : 1000

  state.blocs.atlantic.conventional = high
  state.blocs.atlantic.strategic = high
  state.blocs.atlantic.defense = high
  state.blocs.atlantic.orbital = high
  state.blocs.union.conventional = low
  state.blocs.union.strategic = low
  state.blocs.union.defense = low
  state.blocs.union.orbital = low
  state.blocs.shanghai.conventional = low
  state.blocs.shanghai.strategic = low
  state.blocs.shanghai.defense = low
  state.blocs.shanghai.orbital = low
}

function setIndicators(state: GameState, value: number): void {
  state.indicators.electricity = value
  state.indicators.food = value
  state.indicators.medical = value
  state.indicators.trade = value
  state.indicators.government = value
  state.indicators.orbital = value
}

describe('endings', () => {
  it('computes the player military share', () => {
    const game = createGame({ seed: 'ENDING' })

    expect(computeMilitaryVictory(game)).toBeGreaterThan(0)
    expect(computeMilitaryVictory(game)).toBeLessThan(100)
  })

  it('returns midnight when the clock reaches zero', () => {
    const game = createGame({ seed: 'ENDING' })
    game.clock.doomsday = 0

    expect(computeEnding(game).id).toBe('midnight')
  })

  it('distinguishes victory from survival', () => {
    const game = createGame({ seed: 'ENDING' })
    setPlayerDominance(game, true)

    setIndicators(game, 30)
    expect(computeEnding(game).id).toBe('victory-in-the-ashes')

    setIndicators(game, 50)
    expect(computeEnding(game).id).toBe('cost-of-victory')
  })

  it('returns a peace or a fragile continuation without a decisive victory', () => {
    const game = createGame({ seed: 'ENDING' })
    setPlayerDominance(game, false)

    setIndicators(game, 80)
    expect(computeEnding(game).id).toBe('peace-worth-keeping')

    setIndicators(game, 30)
    expect(computeEnding(game).id).toBe('fragile-continuation')
  })

  it('finalizes the state and records the ending', () => {
    const game = createGame({ seed: 'ENDING' })
    const ended = finalizeGame(game)

    expect(ended.phase).toBe('ended')
    expect(ended.ending).not.toBeNull()
    expect(ended.log.some((entry) => entry.kind === 'ending')).toBe(true)
    expect(game.phase).toBe('orders')
    expect(game.ending).toBeNull()
  })

  it('ends the conventional war when a bloc controls a decisive number of regions', () => {
    const game = createGame({ seed: 'ENDING' })
    for (const region of Object.values(game.regions)) {
      region.owner = 'union'
    }

    expect(dominantBloc(game)).toBe('union')
    expect(computeEnding(game).id).toBe('strategic-defeat')
  })

  it('does not award a victory ending without a territorial base', () => {
    const game = createGame({ seed: 'ENDING' })
    setPlayerDominance(game, true)
    setIndicators(game, 50)
    for (const region of Object.values(game.regions)) region.owner = 'neutral'

    expect(computeMilitaryVictory(game)).toBe(0)
    expect(computeEnding(game).id).toBe('strategic-defeat')
  })

  it('caps field power by the territory that sustains it', () => {
    const game = createGame({ seed: 'ENDING' })
    const before = militaryPower(game, 'atlantic')
    game.blocs.atlantic.strategic = 100000

    expect(militaryPower(game, 'atlantic')).toBe(before)
  })
})
