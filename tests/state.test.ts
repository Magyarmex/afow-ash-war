import { describe, expect, it } from 'vitest'
import { computeCivilizationIndex, createGame, militaryPower } from '../src/engine/state'

describe('game creation', () => {
  it('creates a deterministic initial state', () => {
    const first = createGame({ seed: 'AFOW-TEST' })
    const second = createGame({ seed: 'AFOW-TEST' })

    expect(first).toEqual(second)
    expect(first.turn).toBe(1)
    expect(first.maxTurns).toBe(30)
    expect(first.phase).toBe('orders')
    expect(first.playerBloc).toBe('atlantic')
    expect(first.blocs.atlantic.currentResearch).toBeNull()
    expect(first.events.seen).toEqual([])
    expect(first.events.pending).toEqual([])
    expect(first.ending).toBeNull()
  })

  it('creates independent state for every region', () => {
    const first = createGame({ seed: 'AFOW-TEST' })
    const second = createGame({ seed: 'AFOW-TEST' })

    expect(Object.keys(first.regions)).toHaveLength(48)
    expect(first.regions.northreach?.owner).toBe('atlantic')
    expect(first.regions.caribbean?.owner).toBe('neutral')
    expect(first.regions.northreach?.garrison).toBeGreaterThan(0)

    if (first.regions.northreach) {
      first.regions.northreach.stability = 1
    }
    expect(second.regions.northreach?.stability).not.toBe(1)
  })

  it('supports player bloc selection and validates it', () => {
    const game = createGame({ seed: 'AFOW-TEST', playerBloc: 'union', maxTurns: 12 })

    expect(game.playerBloc).toBe('union')
    expect(game.maxTurns).toBe(12)
    expect(() => createGame({ playerBloc: 'neutral' as never })).toThrow()
    expect(() => createGame({ maxTurns: 0 })).toThrow()
  })

  it('starts with the six indicators, a clock, and an allocation', () => {
    const game = createGame({ seed: 'AFOW-TEST' })

    expect(Object.keys(game.indicators).sort()).toEqual([
      'electricity',
      'food',
      'government',
      'medical',
      'orbital',
      'trade',
    ])
    expect(game.clock.doomsday).toBeGreaterThan(0)
    expect(game.clock.escalation).toBeGreaterThanOrEqual(0)
    expect(game.clock.escalation).toBeLessThanOrEqual(100)
    expect(game.blocs.atlantic.allocation).toEqual({
      conventional: 30,
      strategic: 15,
      infrastructure: 20,
      civilDefense: 15,
      research: 20,
    })
    expect(computeCivilizationIndex(game)).toBe(
      Math.round(
        (game.indicators.electricity +
          game.indicators.food +
          game.indicators.medical +
          game.indicators.trade +
          game.indicators.government +
          game.indicators.orbital) /
          6,
      ),
    )
  })

  it('computes a positive military power score', () => {
    const game = createGame({ seed: 'AFOW-TEST' })

    expect(militaryPower(game, 'atlantic')).toBeGreaterThan(0)
    expect(militaryPower(game, 'union')).toBeGreaterThan(0)
    expect(militaryPower(game, 'shanghai')).toBeGreaterThan(0)
  })
})
