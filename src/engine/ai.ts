import type { GameMode, GameState, PlayableBlocId, SandboxOverrides } from './types'
import { EVENT_BY_ID } from '../data/events'
import { createGame } from './state'
import { autoStartResearch } from './research'
import { applyEventChoice } from './events'
import { AI_ORDERS_PER_TURN, resolveAiOrders } from './orders'
import { endTurn } from './turn'
import { tickOperationalDay } from './operational'

/**
 * Run a complete AI-vs-AI campaign. Every bloc, including the nominal player,
 * uses the same order policy; events resolve with their first choice.
 */
export function runAiCampaign(
  seed: string,
  playerBloc: PlayableBlocId = 'atlantic',
  maxTurns = 30,
  mode: GameMode = 'alternate',
  sandbox?: SandboxOverrides,
): GameState {
  let state = createGame({ seed, playerBloc, maxTurns, mode, sandbox })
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
    state = resolveAiOrders(state, {
      includePlayer: true,
      maxOrders: AI_ORDERS_PER_TURN,
    })
    state = endTurn(state, { skipAiOrders: true })
  }

  if (state.phase !== 'ended') {
    throw new Error(`AI campaign ${seed} did not reach an ending`)
  }

  return state
}

/**
 * Advance an Observer campaign by one event or one turn. All blocs, including
 * the watched player bloc, use the AI policy; events take their first choice.
 */
export function advanceObserver(state: GameState): GameState {
  if (state.mode !== 'observer' || state.phase === 'ended') return state

  if (state.phase === 'event') {
    const eventId = state.events.pending[0]
    const event = eventId ? EVENT_BY_ID[eventId] : undefined
    if (!event) throw new Error(`Pending event ${String(eventId)} is missing`)
    return applyEventChoice(state, event.id, event.choices[0]?.id ?? '')
  }

  let next = autoStartResearch(state, state.playerBloc)
  next = resolveAiOrders(next, {
    includePlayer: true,
    maxOrders: AI_ORDERS_PER_TURN,
  })
  return endTurn(next, { skipAiOrders: true })
}

/**
 * Run a complete AI-vs-AI campaign on the live operational clock. Observer mode
 * lets every bloc, including the nominal player, use the same AI policy.
 */
export function runLiveAiCampaign(
  seed: string,
  playerBloc: PlayableBlocId = 'atlantic',
  maxDays = 210,
): GameState {
  let state = createGame({
    seed,
    playerBloc,
    maxTurns: Math.ceil(maxDays / 7),
    mode: 'observer',
    live: true,
  })
  state.operational.paused = false
  let guard = 0

  while (state.phase !== 'ended' && guard < maxDays * 2 + 100) {
    guard++
    if (state.phase === 'event') {
      const eventId = state.events.pending[0]
      const event = eventId ? EVENT_BY_ID[eventId] : undefined
      if (!event) throw new Error(`Pending event ${String(eventId)} is missing`)
      state = applyEventChoice(state, event.id, event.choices[0]?.id ?? '')
      state.operational.paused = false
      continue
    }
    if (state.phase !== 'orders') break
    state = tickOperationalDay(state)
  }

  if (state.phase !== 'ended') {
    throw new Error(`Live AI campaign ${seed} did not reach an ending`)
  }

  return state
}
