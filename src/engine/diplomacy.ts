import type { GameState, PlayableBlocId, RegionId } from './types'
import { BLOC_BY_ID } from '../data/blocs'
import { clamp } from './state'

/** A neutral region joins a bloc when that bloc's alignment reaches this value. */
export const ALIGNMENT_THRESHOLD = 25
/** Alignment gained by one diplomatic overture. */
export const OVERTURE_ALIGNMENT_GAIN = 5

export function emptyAlignments(): Record<PlayableBlocId, number> {
  return { atlantic: 0, union: 0, shanghai: 0 }
}

export function alignmentOf(
  state: GameState,
  regionId: RegionId,
  blocId: PlayableBlocId,
): number {
  return state.regions[regionId]?.alignments[blocId] ?? 0
}

/**
 * Add influence to a neutral region. Returns true when the region changes
 * owner as a result. Owned regions are ignored.
 */
export function addAlignmentInPlace(
  state: GameState,
  regionId: RegionId,
  blocId: PlayableBlocId,
  amount: number,
): boolean {
  const region = state.regions[regionId]
  if (!region || region.owner !== 'neutral') return false

  region.alignments[blocId] = Math.round(clamp(region.alignments[blocId] + amount, 0, 100))
  if (region.alignments[blocId] < ALIGNMENT_THRESHOLD) return false

  alignRegionInPlace(state, regionId, blocId)
  return true
}

export function alignRegionInPlace(
  state: GameState,
  regionId: RegionId,
  blocId: PlayableBlocId,
): void {
  const region = state.regions[regionId]
  if (!region || region.owner !== 'neutral') return

  region.owner = blocId
  region.alignments = emptyAlignments()
  region.garrison = Math.max(1, region.garrison)
  region.stability = Math.round(clamp(region.stability + 2, 0, 100))
  state.log.push({
    turn: state.turn,
    kind: 'diplomacy',
    bloc: blocId,
    message: `${BLOC_BY_ID[blocId].shortName} brought ${region.name} into its camp.`,
  })
}
