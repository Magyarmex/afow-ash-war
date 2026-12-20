import { describe, expect, it } from 'vitest'
import { EVENT_BY_ID } from '../src/data/events'
import { applyEventChoice } from '../src/engine/events'
import { availableTechs, startResearch } from '../src/engine/research'
import { createGame } from '../src/engine/state'
import { endTurn } from '../src/engine/turn'
import type { GameState } from '../src/engine/types'

function playToEnd(seed: string): GameState {
  let state = createGame({ seed })
  let guard = 0

  while (state.phase !== 'ended' && guard < 500) {
    guard++
    if (state.phase === 'event') {
      const eventId = state.events.pending[0]
      if (!eventId) throw new Error('Pending event without an id')
      const event = EVENT_BY_ID[eventId]
      if (!event) throw new Error(`Missing event ${eventId}`)
      state = applyEventChoice(state, eventId, event.choices[0]?.id ?? '')
      continue
    }

    if (!state.blocs[state.playerBloc].currentResearch) {
      const available = availableTechs(state, state.playerBloc)
      if (available[0]) {
        state = startResearch(state, available[0].id)
      }
    }
    state = endTurn(state)
  }

  return state
}

describe('turn loop', () => {
  it('applies economy, advances the turn, and draws an event', () => {
    const game = createGame({ seed: 'TURN' })
    const next = endTurn(game)

    expect(next.turn).toBe(2)
    expect(next.phase).toBe('event')
    expect(next.events.pending).toHaveLength(1)
    expect(next.blocs.atlantic.industry).toBe(game.blocs.atlantic.industry + 32)
    expect(next.blocs.atlantic.research).toBe(game.blocs.atlantic.research + 19)
    expect(next.blocs.atlantic.political).toBe(game.blocs.atlantic.political + 3)
    expect(game.turn).toBe(1)
  })

  it('refuses to end a turn while an event is pending', () => {
    const game = createGame({ seed: 'TURN' })
    game.phase = 'event'
    game.events.pending = ['harvest-shock']

    expect(() => endTurn(game)).toThrow()
  })

  it('resolves an event and then advances to the next turn', () => {
    let game = createGame({ seed: 'TURN' })
    game = endTurn(game)

    const eventId = game.events.pending[0]
    expect(eventId).toBeDefined()
    const event = EVENT_BY_ID[eventId as string]
    expect(event).toBeDefined()
    game = applyEventChoice(game, eventId as string, event?.choices[0]?.id ?? '')
    expect(game.phase).toBe('orders')

    const next = endTurn(game)
    expect(next.turn).toBe(3)
  })

  it('runs a deterministic 30-turn headless campaign to an ending', () => {
    const first = playToEnd('HEADLESS')
    const second = playToEnd('HEADLESS')

    expect(first).toEqual(second)
    expect(first.phase).toBe('ended')
    expect(first.turn).toBe(30)
    expect(first.ending).not.toBeNull()
    expect(first.events.seen.length).toBeGreaterThan(0)
    expect(first.blocs[first.playerBloc].researched.length).toBeGreaterThan(0)
    expect(Number.isFinite(first.indicators.electricity)).toBe(true)
    expect(Number.isFinite(first.clock.doomsday)).toBe(true)
  })
})
