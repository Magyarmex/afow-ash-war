import type {
  GameState,
  PlayableBlocId,
  RegionId,
  Terrain,
} from './types'
import { BLOC_BY_ID } from '../data/blocs'
import { clamp } from './state'
import { nextRandom } from './rng'
import { emptyAlignments } from './diplomacy'

/** Conventional strength moved from the bloc pool into a region by one deploy order. */
export const DEPLOY_STRENGTH = 2
/** A region needs this much garrison before it can launch an assault. */
export const ASSAULT_MIN_GARRISON = 2
/** Garrison strength committed by an assault. */
export const ASSAULT_COMMITMENT = 1

export const TERRAIN_DEFENSE: Record<Terrain, number> = {
  plains: 0,
  coastal: 1,
  mountain: 3,
  desert: 0,
  arctic: 1,
  urban: 2,
}

export interface AssaultResult {
  blocId: PlayableBlocId
  sourceId: RegionId
  targetId: RegionId
  attack: number
  defense: number
  won: boolean
}

export function defenseStrength(state: GameState, regionId: RegionId): number {
  const region = state.regions[regionId]
  if (!region) return 0
  const defender = state.blocs[region.owner]
  const defensePool = defender ? Math.floor(defender.defense * 0.08) : 0
  return (
    region.garrison * 2 +
    region.fortification * 2 +
    TERRAIN_DEFENSE[region.terrain] +
    defensePool
  )
}

export function attackStrength(
  state: GameState,
  blocId: PlayableBlocId,
  sourceId: RegionId,
): number {
  const source = state.regions[sourceId]
  const attacker = state.blocs[blocId]
  if (!source || !attacker) return 0
  return source.garrison * 2 + Math.floor(attacker.conventional * 0.15)
}

/** Enemy regions adjacent to a source that can currently launch an assault. */
export function assaultTargets(
  state: GameState,
  sourceId: RegionId,
  blocId: PlayableBlocId,
): RegionId[] {
  const source = state.regions[sourceId]
  if (!source || source.owner !== blocId || source.garrison < ASSAULT_MIN_GARRISON) return []

  return source.adjacent.filter((adjacentId) => {
    const adjacent = state.regions[adjacentId]
    return (
      adjacent !== undefined &&
      adjacent.owner !== 'neutral' &&
      adjacent.owner !== blocId
    )
  })
}

export function findAssaultTarget(
  state: GameState,
  sourceId: RegionId,
  blocId: PlayableBlocId,
): RegionId | null {
  const candidates = assaultTargets(state, sourceId, blocId)
  if (candidates.length === 0) return null

  return (
    [...candidates].sort(
      (a, b) =>
        defenseStrength(state, a) - defenseStrength(state, b) ||
        (state.regions[b]?.strategicValue ?? 0) - (state.regions[a]?.strategicValue ?? 0) ||
        a.localeCompare(b),
    )[0] ?? null
  )
}

/**
 * Resolve one conventional assault in place. The caller has already checked
 * legality and paid the political cost.
 */
export function resolveAssaultInPlace(
  state: GameState,
  blocId: PlayableBlocId,
  sourceId: RegionId,
  targetId: RegionId,
): AssaultResult {
  const source = state.regions[sourceId]
  const target = state.regions[targetId]
  if (!source || !target) throw new Error('Assault references an unknown region')
  if (source.owner !== blocId) throw new Error('Assault source is not owned by the attacker')
  if (target.owner === 'neutral' || target.owner === blocId) {
    throw new Error('Assault target must belong to a rival bloc')
  }
  if (!source.adjacent.includes(targetId)) throw new Error('Assault target is not adjacent')
  if (source.garrison < ASSAULT_MIN_GARRISON) {
    throw new Error('Not enough garrison strength for an assault')
  }

  const roll = nextRandom(state.rngState)
  state.rngState = roll.state

  const attack = Math.round(attackStrength(state, blocId, sourceId) * (0.8 + roll.value * 0.4))
  const defense = defenseStrength(state, targetId)
  const won = attack >= defense
  const defenderId = target.owner
  const targetName = target.name

  source.garrison = Math.max(0, source.garrison - ASSAULT_COMMITMENT)

  if (won) {
    target.owner = blocId
    target.garrison = 1
    target.fortification = Math.max(0, target.fortification - 1)
    target.stability = Math.round(clamp(target.stability - 5, 0, 100))
    target.industry = Math.round(clamp(target.industry - 3, 0, 100))
    target.alignments = emptyAlignments()
    state.clock.escalation = Math.round(clamp(state.clock.escalation + 2, 0, 100))
    state.clock.warExhaustion = Math.round(clamp(state.clock.warExhaustion + 2, 0, 100))
    state.log.push({
      turn: state.turn,
      kind: 'combat',
      bloc: blocId,
      message: `${BLOC_BY_ID[blocId].shortName} captured ${targetName} from ${BLOC_BY_ID[defenderId].shortName}.`,
    })
  } else {
    target.garrison = Math.max(1, target.garrison - 1)
    state.clock.escalation = Math.round(clamp(state.clock.escalation + 1, 0, 100))
    state.clock.warExhaustion = Math.round(clamp(state.clock.warExhaustion + 1, 0, 100))
    state.log.push({
      turn: state.turn,
      kind: 'combat',
      bloc: blocId,
      message: `${BLOC_BY_ID[blocId].shortName}'s assault on ${targetName} failed.`,
    })
  }

  return { blocId, sourceId, targetId, attack, defense, won }
}
