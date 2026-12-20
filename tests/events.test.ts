import { describe, expect, it } from 'vitest'
import {
  applyEventChoice,
  eligibleEvents,
  selectEvent,
} from '../src/engine/events'
import { createGame } from '../src/engine/state'
import type { GameState } from '../src/engine/types'

function withPending(eventId: string, turn = 3): GameState {
  const state = createGame({ seed: 'EVENTS' })
  state.turn = turn
  state.events.pending = [eventId]
  state.phase = 'event'
  return state
}

describe('events', () => {
  it('respects turn and flag triggers', () => {
    const game = createGame({ seed: 'EVENTS' })

    expect(eligibleEvents(game).map((event) => event.id)).toEqual(['harvest-shock'])
    expect(eligibleEvents(game).map((event) => event.id)).not.toContain('neutral-bases')

    const atTurnTwo = { ...game, turn: 2 }
    expect(eligibleEvents(atTurnTwo).map((event) => event.id)).toContain('signal-in-the-noise')

    const attended = applyEventChoice(
      withPending('neutral-delegation'),
      'neutral-delegation',
      'attend',
    )
    expect(attended.flags['neutral-conference']).toBe(true)
    const atTurnEleven = { ...attended, turn: 11, phase: 'orders' as const }
    expect(eligibleEvents(atTurnEleven).map((event) => event.id)).toContain('neutral-bases')
  })

  it('selects an eligible event deterministically and marks it pending', () => {
    const game = createGame({ seed: 'EVENTS' })
    const first = selectEvent(game)
    const second = selectEvent(game)

    expect(first.event?.id).toBe('harvest-shock')
    expect(second.event?.id).toBe(first.event?.id)
    expect(first.state.phase).toBe('event')
    expect(first.state.events.pending).toEqual(['harvest-shock'])
    expect(game.events.pending).toEqual([])
  })

  it('applies bloc and global effects and records history', () => {
    const game = withPending('harvest-shock')
    const before = game.blocs.atlantic.stability
    const next = applyEventChoice(game, 'harvest-shock', 'reserves')

    expect(next.blocs.atlantic.stability).toBe(before + 1)
    expect(next.indicators.food).toBe(game.indicators.food + 2)
    expect(next.events.pending).toEqual([])
    expect(next.events.seen).toContain('harvest-shock')
    expect(next.events.history).toContainEqual({
      turn: 3,
      eventId: 'harvest-shock',
      choiceId: 'reserves',
    })
    expect(next.phase).toBe('orders')
    expect(next.log.some((entry) => entry.kind === 'event')).toBe(true)
    expect(game.events.seen).toEqual([])
  })

  it('applies region effects and flags', () => {
    const game = withPending('neutral-bases', 11)
    const before = game.regions.sahel?.stability ?? 0
    const next = applyEventChoice(game, 'neutral-bases', 'aid')

    expect(next.regions.sahel?.stability).toBe(before + 2)
    expect(next.regions.mediterranean?.stability).toBe(
      (game.regions.mediterranean?.stability ?? 0) + 2,
    )
    expect(next.flags['neutral-conference']).toBeUndefined()
  })

  it('rejects a choice for an event that is not pending', () => {
    const game = createGame({ seed: 'EVENTS' })

    expect(() => applyEventChoice(game, 'harvest-shock', 'reserves')).toThrow()
  })

  it('ends the game when an event drives the clock to midnight', () => {
    const game = withPending('border-incident', 3)
    game.clock.doomsday = 1
    const next = applyEventChoice(game, 'border-incident', 'reinforce')

    expect(next.clock.doomsday).toBe(0)
    expect(next.phase).toBe('ended')
    expect(next.ending?.id).toBe('midnight')
  })
})
