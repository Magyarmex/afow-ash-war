import type { GameState, PlayableBlocId } from './types'
import { EVENT_BY_ID } from '../data/events'
import { createGame } from './state'
import { autoStartResearch } from './research'
import { applyEventChoice } from './events'
import { resolveAiOrders } from './orders'
import { endTurn } from './turn'

/**
 * Run a complete AI-vs-AI campaign. Every bloc, including the nominal player,
 * uses the same order policy; events resolve with their first choice.
 */
export function runAiCampaign(
  seed: string,
  playerBloc: PlayableBlocId = 'atlantic',
  maxTurns = 30,
): GameState {
  let state = createGame({ seed, playerBloc, maxTurns, mode: 'alternate' })
  let guard = 0

  while (state.phase !== 'ended' && guard < 2000) {
    guard++
    if (state.phase === 'event') {
      const eventId = state.events.pending[0]
      const event = eventId ? EVENT_BY_ID[eventId] : undefined
      if (!event) throw new Error(`Pending event ${String(eventId)} is missing`)
      state = applyEventChoice(state, event.id, event.choices[0]?.id ?? '')
      continue
    }

    state = autoStartResearch(state, state.playerBloc)
    state = resolveAiOrders(state, { includePlayer: true })
    state = endTurn(state)
  }

  if (state.phase !== 'ended') {
    throw new Error(`AI campaign ${seed} did not reach an ending`)
  }

  return state
}
