import type { GameState, PlayableBlocId, RegionId } from './types'
import { BLOC_BY_ID } from '../data/blocs'
import { clamp } from './state'
import { nextRandom } from './rng'

export const STRATEGIC_STRIKE_WARHEADS = 2
export const STRATEGIC_STRIKE_POLITICAL_COST = 6
export const STRATEGIC_STRIKE_DOOMSDAY = 3
export const NUCLEAR_WINTER_FLAG = 'nuclear-winter'
export const NUCLEAR_EXCHANGE_FLAG = 'nuclear-exchange'

export interface StrategicStrikeResult {
  blocId: PlayableBlocId
  targetId: RegionId
  intercepted: boolean
  interceptionChance: number
  doomsday: number
}

/** Probability that a target's defence, orbital layer, and fortification stop a strike. */
export function interceptionChance(state: GameState, targetId: RegionId): number {
  const target = state.regions[targetId]
  if (!target || target.owner === 'neutral') return 0
  const defender = state.blocs[target.owner]
  if (!defender) return 0
  return clamp(
    0.05 +
      defender.defense * 0.004 +
      defender.orbital * 0.003 +
      target.fortification * 0.015,
    0,
    0.75,
  )
}

export function resolveStrategicStrikeInPlace(
  state: GameState,
  blocId: PlayableBlocId,
  targetId: RegionId,
): StrategicStrikeResult {
  const target = state.regions[targetId]
  if (!target) throw new Error('Strategic strike references an unknown region')
  if (target.owner === 'neutral' || target.owner === blocId) {
    throw new Error('Strategic strikes target rival blocs only')
  }

  const chance = interceptionChance(state, targetId)
  const roll = nextRandom(state.rngState)
  state.rngState = roll.state
  const intercepted = roll.value < chance

  state.clock.doomsday = Math.round(
    clamp(state.clock.doomsday - STRATEGIC_STRIKE_DOOMSDAY, 0, 60),
  )
  state.clock.escalation = Math.round(
    clamp(state.clock.escalation + (intercepted ? 6 : 12), 0, 100),
  )
  state.clock.warExhaustion = Math.round(clamp(state.clock.warExhaustion + 5, 0, 100))

  if (intercepted) {
    state.log.push({
      turn: state.turn,
      kind: 'combat',
      bloc: blocId,
      message: `${BLOC_BY_ID[blocId].shortName}'s strategic strike on ${target.name} was intercepted.`,
    })
  } else {
    target.industry = Math.round(clamp(target.industry - 20, 0, 100))
    target.research = Math.round(clamp(target.research - 10, 0, 100))
    target.infrastructure = Math.round(clamp(target.infrastructure - 25, 0, 100))
    target.food = Math.round(clamp(target.food - 8, 0, 100))
    target.stability = Math.round(clamp(target.stability - 30, 0, 100))
    target.garrison = Math.max(0, target.garrison - 2)

    state.flags[NUCLEAR_WINTER_FLAG] = true
    state.flags[NUCLEAR_EXCHANGE_FLAG] = true
    state.indicators.electricity = Math.round(clamp(state.indicators.electricity - 4, 0, 100))
    state.indicators.food = Math.round(clamp(state.indicators.food - 6, 0, 100))
    state.indicators.medical = Math.round(clamp(state.indicators.medical - 5, 0, 100))
    state.indicators.trade = Math.round(clamp(state.indicators.trade - 5, 0, 100))
    state.indicators.government = Math.round(clamp(state.indicators.government - 2, 0, 100))
    state.indicators.orbital = Math.round(clamp(state.indicators.orbital - 2, 0, 100))
    state.log.push({
      turn: state.turn,
      kind: 'combat',
      bloc: blocId,
      message: `${BLOC_BY_ID[blocId].shortName} struck ${target.name}. Nuclear winter is now a factor.`,
    })
  }

  return { blocId, targetId, intercepted, interceptionChance: chance, doomsday: state.clock.doomsday }
}
