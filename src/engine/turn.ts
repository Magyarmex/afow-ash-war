import type { GameState, PlayableBlocId } from './types'
import { BLOCS } from '../data/blocs'
import { applyEconomyInPlace } from './economy'
import { advanceResearch, autoStartResearch } from './research'
import { selectEvent } from './events'
import { dominantBloc, finalizeGameInPlace } from './ending'
import { cloneState } from './state'
import { AI_ORDERS_PER_TURN, resolveAiOrders } from './orders'
import { applyGlobalPressureInPlace } from './collapse'

const PLAYABLE_IDS = BLOCS.filter((bloc) => bloc.playable).map(
  (bloc) => bloc.id as PlayableBlocId,
)

/**
 * Resolve one full turn: production, research, AI research starts, the
 * strategic clock check, turn advancement, and the next event draw.
 *
 * A pending event must be resolved before the next turn can end.
 */
export function endTurn(
  state: GameState,
  options: { skipAiOrders?: boolean } = {},
): GameState {
  if (state.phase === 'ended') return state
  if (state.phase === 'event') {
    throw new Error('Cannot end the turn while an event is pending')
  }

  let current = cloneState(state)
  if (!options.skipAiOrders) {
    current = resolveAiOrders(current, { maxOrders: AI_ORDERS_PER_TURN })
  }
  if (current.phase === 'ended') return current
  if (dominantBloc(current)) return finalizeGameInPlace(current)
  const reports = applyEconomyInPlace(current)

  const aiBlocs = PLAYABLE_IDS.filter((blocId) => blocId !== current.playerBloc)
  for (const blocId of aiBlocs) {
    current = autoStartResearch(current, blocId)
  }

  for (const report of reports) {
    if (report.blocId === 'neutral') continue
    const advanced = advanceResearch(current, report.blocId, report.researchIncome)
    current = advanced.state
  }

  for (const blocId of aiBlocs) {
    current = autoStartResearch(current, blocId)
  }

  applyGlobalPressureInPlace(current)

  if (current.clock.doomsday <= 0) {
    return finalizeGameInPlace(current)
  }

  if (current.turn >= current.maxTurns) {
    return finalizeGameInPlace(current)
  }

  current.turn += 1
  current.ordersThisTurn = 0
  const selection = selectEvent(current)
  current = selection.state
  return current
}
