import type { CivilizationOutcome, GameState } from './types'
import { BLOCS } from '../data/blocs'
import { clamp } from './state'

export const RESILIENT_THRESHOLD = 65
export const FRACTURED_THRESHOLD = 40

export function civilizationOutcome(value: number): CivilizationOutcome {
  if (value >= RESILIENT_THRESHOLD) return 'resilient'
  if (value >= FRACTURED_THRESHOLD) return 'fractured'
  return 'collapsed'
}

export const CIVILIZATION_EPILOGUES: Record<CivilizationOutcome, string> = {
  resilient:
    'The lights stayed on. The grid, clinics, and trade routes survived the war, and the archive records a civilization that bent but did not break.',
  fractured:
    'The war ended with the institutions damaged but standing. Reconstruction will take a generation, and the archive cannot promise that the next crisis will find them intact.',
  collapsed:
    'The systems that sustain an advanced civilization have broken. The war may have produced a victor, but the archive records the failure of the things that made victory worth having.',
}

const PLAYABLE_IDS = BLOCS.filter((bloc) => bloc.playable).map((bloc) => bloc.id)

/**
 * Apply the delayed human and institutional cost of a strategic exchange.
 * The effects are deliberately small per turn; they accumulate into collapse.
 */
export function applyGlobalPressureInPlace(state: GameState): void {
  if (state.flags['nuclear-winter']) {
    state.indicators.food = Math.round(clamp(state.indicators.food - 1, 0, 100))
    state.indicators.medical = Math.round(clamp(state.indicators.medical - 1, 0, 100))
    state.indicators.electricity = Math.round(clamp(state.indicators.electricity - 1, 0, 100))
  }

  if (state.clock.warExhaustion >= 80) {
    for (const blocId of PLAYABLE_IDS) {
      const bloc = state.blocs[blocId]
      bloc.stability = Math.round(clamp(bloc.stability - 1, 0, 100))
    }
  }

  if (state.clock.escalation >= 80) {
    state.clock.doomsday = Math.round(clamp(state.clock.doomsday - 1, 0, 60))
  }

  // A strong Peace Battalion is a real brake on the crisis, not a decorative
  // statistic. It cools escalation before the next turn's orders.
  if (state.clock.peaceBattalion >= 60) {
    state.clock.escalation = Math.round(clamp(state.clock.escalation - 1, 0, 100))
  }

  // Regional conditions are not cosmetic: a broad failure of food, power
  // infrastructure, or local stability feeds the global collapse indicators.
  const regions = Object.values(state.regions)
  const average = (pick: (region: (typeof regions)[number]) => number): number =>
    regions.reduce((sum, region) => sum + pick(region), 0) / regions.length
  if (average((region) => region.food) < 30) {
    state.indicators.food = Math.round(clamp(state.indicators.food - 1, 0, 100))
  }
  if (average((region) => region.infrastructure) < 30) {
    state.indicators.electricity = Math.round(
      clamp(state.indicators.electricity - 1, 0, 100),
    )
  }
  if (average((region) => region.stability) < 30) {
    state.indicators.government = Math.round(
      clamp(state.indicators.government - 1, 0, 100),
    )
  }

  const severeIndicators = Object.values(state.indicators).filter((value) => value < 20).length
  if (severeIndicators >= 2) {
    for (const blocId of PLAYABLE_IDS) {
      const bloc = state.blocs[blocId]
      bloc.stability = Math.round(clamp(bloc.stability - 1, 0, 100))
    }
  }
}
