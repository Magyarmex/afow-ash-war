/**
 * AFOW: The Ash War — "Live War" prototype.
 *
 * This is a deliberately small, throwaway simulation layer used to test one
 * design question: does a pausable operational clock with visible formations
 * make the war feel more interactive than the weekly turn loop?
 *
 * It is not wired into the campaign engine, saves, research, diplomacy, or
 * the laboratory. It uses the real map and the real starting ownership so the
 * feel can be judged against the game, not against a mock-up.
 */

import { REGIONS, REGION_BY_ID } from '../data/regions'
import { TERRAIN_DEFENSE } from './combat'
import type { BlocId, PlayableBlocId, RegionId } from './types'
import { hashSeed, nextRandom } from './rng'

export const LIVE_WAR_MAX_DAYS = 210
export const LIVE_WAR_BASE_MS = 3000
export const LIVE_WAR_SPEEDS = [0.25, 0.5, 1, 2, 4] as const
export type LiveWarSpeed = (typeof LIVE_WAR_SPEEDS)[number]

export type LiveWarPhase = 'running' | 'paused' | 'ended'
export type LiveWarOutcome = 'victory' | 'defeat' | 'timeout'
export type LiveOrderKind = 'move' | 'attack' | 'defend'

export interface LiveUnitOrder {
  kind: LiveOrderKind
  targetRegionId: RegionId
  /** Remaining regions to traverse, starting with the next region. */
  path: RegionId[]
}

export interface LiveUnit {
  id: string
  name: string
  shortName: string
  bloc: PlayableBlocId
  regionId: RegionId
  strength: number
  organization: number
  supply: number
  stance: 'balanced' | 'defensive' | 'aggressive'
  order: LiveUnitOrder | null
  daysToMove: number
  engagedBattleId: string | null
}

export interface LiveBattle {
  id: string
  regionId: RegionId
  attackerBloc: PlayableBlocId
  defenderBloc: BlocId
  attackerUnits: string[]
  defenderUnits: string[]
  /** Attacker's hold on the region, 0–100. */
  progress: number
  days: number
  lastDelta: number
}

export interface LiveLogEntry {
  day: number
  kind: 'system' | 'order' | 'battle' | 'capture' | 'ai' | 'ending'
  message: string
}

export interface LiveWarState {
  version: 1
  seed: string
  rngState: number
  day: number
  maxDays: number
  phase: LiveWarPhase
  speed: LiveWarSpeed
  playerBloc: PlayableBlocId
  owners: Record<RegionId, BlocId>
  units: Record<string, LiveUnit>
  battles: Record<string, LiveBattle>
  log: LiveLogEntry[]
  flags: Record<string, boolean>
  outcome: LiveWarOutcome | null
}

interface FormationSeed {
  id: string
  name: string
  shortName: string
  bloc: PlayableBlocId
  regionId: RegionId
  strength: number
  organization: number
  supply: number
}

const FORMATIONS: FormationSeed[] = [
  {
    id: 'atlantic-rhine',
    name: '3rd Army',
    shortName: '3A',
    bloc: 'atlantic',
    regionId: 'rhine',
    strength: 82,
    organization: 76,
    supply: 88,
  },
  {
    id: 'atlantic-scandinavia',
    name: '1st Army',
    shortName: '1A',
    bloc: 'atlantic',
    regionId: 'scandinavia',
    strength: 76,
    organization: 72,
    supply: 84,
  },
  {
    id: 'atlantic-anatolia',
    name: '2nd Army',
    shortName: '2A',
    bloc: 'atlantic',
    regionId: 'anatolia',
    strength: 70,
    organization: 68,
    supply: 78,
  },
  {
    id: 'union-danubia',
    name: '2nd Guards',
    shortName: '2G',
    bloc: 'union',
    regionId: 'danubia',
    strength: 80,
    organization: 74,
    supply: 86,
  },
  {
    id: 'union-baltic',
    name: '1st Shock',
    shortName: '1S',
    bloc: 'union',
    regionId: 'baltic',
    strength: 78,
    organization: 72,
    supply: 82,
  },
  {
    id: 'union-caucasus',
    name: '4th Army',
    shortName: '4A',
    bloc: 'union',
    regionId: 'caucasus',
    strength: 68,
    organization: 64,
    supply: 76,
  },
  {
    id: 'shanghai-far-east',
    name: 'Eastern Group',
    shortName: 'EG',
    bloc: 'shanghai',
    regionId: 'far-east',
    strength: 78,
    organization: 70,
    supply: 84,
  },
  {
    id: 'shanghai-yellow-river',
    name: 'Yangtze Group',
    shortName: 'YG',
    bloc: 'shanghai',
    regionId: 'yellow-river',
    strength: 72,
    organization: 68,
    supply: 80,
  },
  {
    id: 'shanghai-indus',
    name: 'Indus Group',
    shortName: 'IG',
    bloc: 'shanghai',
    regionId: 'indus',
    strength: 66,
    organization: 62,
    supply: 74,
  },
]

const PLAYER_TARGET_REGIONS = 18

function clamp(value: number, min: number, max: number): number {
  if (!Number.isFinite(value)) return min
  return Math.min(max, Math.max(min, value))
}

function cloneLiveWar(state: LiveWarState): LiveWarState {
  return JSON.parse(JSON.stringify(state)) as LiveWarState
}

function travelDays(regionId: RegionId): number {
  const terrain = REGION_BY_ID[regionId]?.terrain
  return terrain === 'mountain' ? 2 : 1
}

function log(state: LiveWarState, kind: LiveLogEntry['kind'], message: string): void {
  state.log.push({ day: state.day, kind, message })
  if (state.log.length > 80) state.log.splice(0, state.log.length - 80)
}

function reconstructPath(
  previous: Map<RegionId, RegionId | null>,
  current: RegionId,
): RegionId[] {
  const path: RegionId[] = []
  let cursor: RegionId | null = current
  while (cursor) {
    path.unshift(cursor)
    cursor = previous.get(cursor) ?? null
  }
  return path
}

/**
 * Find a path for a unit. Friendly regions are traversable. An enemy region
 * may only be the final step, and must be adjacent to friendly territory.
 * Neutral territory is not traversable in this prototype.
 */
function findFriendlyPath(
  state: LiveWarState,
  unit: LiveUnit,
  targetId: RegionId,
): RegionId[] | null {
  if (!REGION_BY_ID[targetId]) return null
  if (targetId === unit.regionId) return [targetId]
  const targetOwner = state.owners[targetId]
  if (targetOwner === 'neutral') return null

  const previous = new Map<RegionId, RegionId | null>([[unit.regionId, null]])
  const queue: RegionId[] = [unit.regionId]

  while (queue.length > 0) {
    const current = queue.shift()
    if (!current) break
    const adjacent = REGION_BY_ID[current]?.adjacent ?? []

    if (targetOwner !== unit.bloc && adjacent.includes(targetId)) {
      return [...reconstructPath(previous, current), targetId]
    }

    for (const next of adjacent) {
      if (previous.has(next)) continue
      if (state.owners[next] !== unit.bloc) continue
      previous.set(next, current)
      if (next === targetId) return reconstructPath(previous, next)
      queue.push(next)
    }
  }

  return null
}

function activeUnitsAt(state: LiveWarState, regionId: RegionId, bloc: BlocId): string[] {
  return Object.values(state.units)
    .filter(
      (unit) =>
        unit.regionId === regionId &&
        unit.bloc === bloc &&
        unit.strength > 0 &&
        unit.engagedBattleId === null,
    )
    .sort((a, b) => a.id.localeCompare(b.id))
    .map((unit) => unit.id)
}

function unitPower(unit: LiveUnit): number {
  if (unit.strength <= 0) return 0
  const supplyFactor = 0.5 + (unit.supply / 100) * 0.5
  const stanceFactor =
    unit.stance === 'aggressive' ? 1.1 : unit.stance === 'defensive' ? 0.95 : 1
  return (unit.strength * 0.7 + unit.organization * 0.3) * supplyFactor * stanceFactor
}

function localDefense(regionId: RegionId): number {
  const region = REGION_BY_ID[regionId]
  if (!region) return 0
  return 12 + TERRAIN_DEFENSE[region.terrain] * 4 + region.strategicValue * 1.5
}

function applyOrderInPlace(
  state: LiveWarState,
  unitId: string,
  targetId: RegionId,
  bloc: PlayableBlocId,
): void {
  const unit = state.units[unitId]
  if (!unit) throw new Error('Unknown formation.')
  if (unit.bloc !== bloc) throw new Error('That formation is not under your command.')
  if (unit.strength <= 0) throw new Error('That formation has no strength left.')
  if (unit.engagedBattleId) throw new Error('That formation is already engaged.')
  if (state.phase === 'ended') throw new Error('The operation has ended.')
  if (!REGION_BY_ID[targetId]) throw new Error('Unknown region.')
  if (state.owners[targetId] === 'neutral') {
    throw new Error('Neutral territory is not a valid target in this prototype.')
  }

  if (targetId === unit.regionId) {
    unit.order = null
    unit.daysToMove = 0
    unit.stance = 'defensive'
    return
  }

  const path = findFriendlyPath(state, unit, targetId)
  if (!path || path.length < 2) {
    throw new Error('No route through friendly territory to that region.')
  }

  const targetOwner = state.owners[targetId]
  const kind: LiveOrderKind = targetOwner === bloc ? 'move' : 'attack'
  unit.order = {
    kind,
    targetRegionId: targetId,
    path: path.slice(1),
  }
  unit.daysToMove = travelDays(path[1] as RegionId)
  unit.stance = kind === 'attack' ? 'aggressive' : 'balanced'
}

export function createLiveWar(
  options: { seed?: string; playerBloc?: PlayableBlocId } = {},
): LiveWarState {
  const playerBloc = options.playerBloc ?? 'atlantic'
  if (!['atlantic', 'union', 'shanghai'].includes(playerBloc)) {
    throw new Error(`Unknown playable bloc: ${String(playerBloc)}`)
  }
  const seed = options.seed ?? 'AFOW-LIVE-WAR'
  const owners = {} as Record<RegionId, BlocId>
  for (const region of REGIONS) owners[region.id] = region.owner

  const units = {} as Record<string, LiveUnit>
  for (const formation of FORMATIONS) {
    units[formation.id] = {
      ...formation,
      stance: 'balanced',
      order: null,
      daysToMove: 0,
      engagedBattleId: null,
    }
  }

  return {
    version: 1,
    seed,
    rngState: hashSeed(seed),
    day: 1,
    maxDays: LIVE_WAR_MAX_DAYS,
    phase: 'paused',
    speed: 1,
    playerBloc,
    owners,
    units,
    battles: {},
    log: [
      {
        day: 1,
        kind: 'system',
        message:
          'Live War prototype initialized. The operational clock is paused. Select a formation, then click a region.',
      },
    ],
    flags: {},
    outcome: null,
  }
}

export function toggleLivePause(state: LiveWarState): LiveWarState {
  if (state.phase === 'ended') return state
  const next = cloneLiveWar(state)
  next.phase = next.phase === 'running' ? 'paused' : 'running'
  return next
}

export function setLiveSpeed(state: LiveWarState, speed: LiveWarSpeed): LiveWarState {
  if (!LIVE_WAR_SPEEDS.includes(speed)) return state
  const next = cloneLiveWar(state)
  next.speed = speed
  return next
}

export function issueLiveOrder(
  state: LiveWarState,
  unitId: string,
  targetRegionId: RegionId,
): LiveWarState {
  const unit = state.units[unitId]
  if (!unit) throw new Error('Unknown formation.')
  if (unit.bloc !== state.playerBloc) {
    throw new Error('That formation is not under your command.')
  }
  if (state.phase === 'ended') throw new Error('The operation has ended.')

  const next = cloneLiveWar(state)
  applyOrderInPlace(next, unitId, targetRegionId, state.playerBloc)
  const updated = next.units[unitId]
  if (updated) {
    if (updated.order) {
      const verb = updated.order.kind === 'attack' ? 'attack' : 'move to'
      const targetName = REGION_BY_ID[targetRegionId]?.name ?? targetRegionId
      log(next, 'order', `${updated.name} ordered to ${verb} ${targetName}.`)
    } else {
      log(next, 'order', `${updated.name} is holding position.`)
    }
  }
  return next
}

export function cancelLiveOrder(state: LiveWarState, unitId: string): LiveWarState {
  const unit = state.units[unitId]
  if (!unit) throw new Error('Unknown formation.')
  if (unit.bloc !== state.playerBloc) {
    throw new Error('That formation is not under your command.')
  }
  if (state.phase === 'ended') throw new Error('The operation has ended.')
  const next = cloneLiveWar(state)
  const updated = next.units[unitId]
  if (updated) {
    updated.order = null
    updated.daysToMove = 0
    updated.stance = 'defensive'
    log(next, 'order', `${updated.name} is holding position.`)
  }
  return next
}

function issueAiOrders(state: LiveWarState): void {
  // The prototype's AI acts on a two-day pulse. It still moves and fights
  // every day once committed, but it cannot open every front at once. This
  // leaves the player room to read the map and answer with a real order.
  if (state.day % 2 !== 0) return

  const issued = new Set<BlocId>()
  const ids = Object.keys(state.units).sort()
  for (const id of ids) {
    const unit = state.units[id]
    if (!unit || unit.bloc === state.playerBloc) continue
    if (issued.has(unit.bloc)) continue
    if (unit.strength <= 0 || unit.order || unit.engagedBattleId) continue

    const adjacent = REGION_BY_ID[unit.regionId]?.adjacent ?? []
    const targets = adjacent
      .filter((regionId) => {
        const owner = state.owners[regionId]
        return owner !== 'neutral' && owner !== unit.bloc
      })
      .sort((a, b) => {
        const defendersA = activeUnitsAt(state, a, state.owners[a] ?? 'neutral').length
        const defendersB = activeUnitsAt(state, b, state.owners[b] ?? 'neutral').length
        return (
          defendersA - defendersB ||
          (REGION_BY_ID[b]?.strategicValue ?? 0) - (REGION_BY_ID[a]?.strategicValue ?? 0) ||
          a.localeCompare(b)
        )
      })

    const target = targets[0]
    if (!target) continue
    try {
      applyOrderInPlace(state, id, target, unit.bloc)
      issued.add(unit.bloc)
    } catch {
      // A target can become invalid between selection and issue. The unit
      // simply waits; the next day it will evaluate the front again.
    }
  }
}

function createBattle(
  state: LiveWarState,
  regionId: RegionId,
  attackerBloc: PlayableBlocId,
  attackerUnitId: string,
): LiveBattle {
  const defenderBloc = state.owners[regionId] ?? 'neutral'
  const battle: LiveBattle = {
    id: `battle-${regionId}`,
    regionId,
    attackerBloc,
    defenderBloc,
    attackerUnits: [attackerUnitId],
    defenderUnits: activeUnitsAt(state, regionId, defenderBloc),
    progress: 50,
    days: 0,
    lastDelta: 0,
  }
  state.battles[battle.id] = battle
  for (const unitId of battle.defenderUnits) {
    const defender = state.units[unitId]
    if (!defender) continue
    defender.engagedBattleId = battle.id
    defender.order = null
    defender.daysToMove = 0
    defender.stance = 'defensive'
  }
  log(
    state,
    'battle',
    `Battle for ${REGION_BY_ID[regionId]?.name ?? regionId} begins.`,
  )
  return battle
}

function advanceMovement(state: LiveWarState): void {
  const ids = Object.keys(state.units).sort()
  for (const id of ids) {
    const unit = state.units[id]
    if (!unit || unit.strength <= 0 || !unit.order || unit.engagedBattleId) continue
    if (unit.order.path.length === 0) {
      unit.order = null
      unit.daysToMove = 0
      continue
    }
    if (unit.daysToMove > 1) {
      unit.daysToMove -= 1
      continue
    }

    const nextId = unit.order.path[0]
    if (!nextId) continue
    const nextOwner = state.owners[nextId]

    if (nextOwner === 'neutral') {
      log(
        state,
        'order',
        `${unit.name} halted at the ${REGION_BY_ID[nextId]?.name ?? nextId} frontier; neutral territory cannot be entered.`,
      )
      unit.order = null
      unit.daysToMove = 0
      continue
    }

    if (nextOwner === unit.bloc) {
      unit.regionId = nextId
      unit.order.path.shift()
      if (unit.order.path.length === 0) {
        unit.order = null
        unit.daysToMove = 0
        unit.stance = 'balanced'
      } else {
        unit.daysToMove = travelDays(unit.order.path[0] as RegionId)
      }

      const battle = Object.values(state.battles).find(
        (candidate) => candidate.regionId === nextId,
      )
      if (battle && battle.defenderBloc === unit.bloc) {
        if (!battle.defenderUnits.includes(unit.id)) battle.defenderUnits.push(unit.id)
        unit.engagedBattleId = battle.id
        unit.order = null
        unit.daysToMove = 0
        unit.stance = 'defensive'
      }
      continue
    }

    let battle = Object.values(state.battles).find(
      (candidate) => candidate.regionId === nextId,
    )
    if (!battle) {
      battle = createBattle(state, nextId, unit.bloc, unit.id)
    } else if (battle.attackerBloc === unit.bloc) {
      if (!battle.attackerUnits.includes(unit.id)) battle.attackerUnits.push(unit.id)
    } else if (battle.defenderBloc === unit.bloc) {
      if (!battle.defenderUnits.includes(unit.id)) battle.defenderUnits.push(unit.id)
    } else {
      unit.order = null
      unit.daysToMove = 0
      unit.stance = 'defensive'
      continue
    }
    unit.engagedBattleId = battle.id
    unit.daysToMove = 0
  }
}

function retreatUnit(state: LiveWarState, unit: LiveUnit): void {
  const adjacent = REGION_BY_ID[unit.regionId]?.adjacent ?? []
  const retreatId = adjacent
    .filter((regionId) => state.owners[regionId] === unit.bloc)
    .sort((a, b) => {
      const battleA = Object.values(state.battles).some((battle) => battle.regionId === a)
      const battleB = Object.values(state.battles).some((battle) => battle.regionId === b)
      return Number(battleA) - Number(battleB) || a.localeCompare(b)
    })[0]

  unit.order = null
  unit.daysToMove = 0
  unit.engagedBattleId = null
  unit.stance = 'defensive'
  if (retreatId) {
    unit.regionId = retreatId
    const battle = Object.values(state.battles).find(
      (candidate) => candidate.regionId === retreatId,
    )
    if (battle && battle.defenderBloc === unit.bloc) {
      if (!battle.defenderUnits.includes(unit.id)) battle.defenderUnits.push(unit.id)
      unit.engagedBattleId = battle.id
    }
  } else {
    unit.strength = 0
    unit.organization = 0
    log(state, 'battle', `${unit.name} was destroyed.`)
  }
}

function attackerWins(state: LiveWarState, battle: LiveBattle): void {
  const regionName = REGION_BY_ID[battle.regionId]?.name ?? battle.regionId
  state.owners[battle.regionId] = battle.attackerBloc

  for (const unitId of battle.attackerUnits) {
    const unit = state.units[unitId]
    if (!unit || unit.strength <= 0) continue
    unit.regionId = battle.regionId
    unit.engagedBattleId = null
    unit.stance = 'balanced'
    if (unit.order && unit.order.path[0] === battle.regionId) {
      unit.order.path.shift()
      if (unit.order.path.length === 0) {
        unit.order = null
        unit.daysToMove = 0
      } else {
        unit.daysToMove = travelDays(unit.order.path[0] as RegionId)
      }
    } else {
      unit.order = null
      unit.daysToMove = 0
    }
  }

  for (const unitId of battle.defenderUnits) {
    const unit = state.units[unitId]
    if (unit && unit.strength > 0) retreatUnit(state, unit)
  }

  delete state.battles[battle.id]
  log(state, 'capture', `${regionName} captured by ${battle.attackerBloc}.`)
}

function defenderWins(state: LiveWarState, battle: LiveBattle, reason: string): void {
  const regionName = REGION_BY_ID[battle.regionId]?.name ?? battle.regionId
  for (const unitId of battle.attackerUnits) {
    const unit = state.units[unitId]
    if (!unit) continue
    unit.engagedBattleId = null
    unit.order = null
    unit.daysToMove = 0
    unit.stance = 'defensive'
  }
  for (const unitId of battle.defenderUnits) {
    const unit = state.units[unitId]
    if (unit) unit.engagedBattleId = null
  }
  delete state.battles[battle.id]
  log(state, 'battle', `${reason} at ${regionName}.`)
}

function resolveBattles(state: LiveWarState): void {
  const ids = Object.keys(state.battles).sort()
  for (const id of ids) {
    const battle = state.battles[id]
    if (!battle) continue

    battle.attackerUnits = battle.attackerUnits.filter((unitId) => {
      const unit = state.units[unitId]
      return unit !== undefined && unit.strength > 0
    })
    battle.defenderUnits = battle.defenderUnits.filter((unitId) => {
      const unit = state.units[unitId]
      return unit !== undefined && unit.strength > 0
    })

    if (battle.attackerUnits.length === 0) {
      defenderWins(state, battle, 'Attack repelled')
      continue
    }

    const attackerPower = battle.attackerUnits.reduce((sum, unitId) => {
      const unit = state.units[unitId]
      return sum + (unit ? unitPower(unit) : 0)
    }, 0)
    const defenderPower =
      battle.defenderUnits.reduce((sum, unitId) => {
        const unit = state.units[unitId]
        return sum + (unit ? unitPower(unit) : 0)
      }, 0) + localDefense(battle.regionId)

    const roll = nextRandom(state.rngState)
    state.rngState = roll.state
    const delta = clamp(
      (attackerPower - defenderPower) / 5 + (roll.value - 0.5) * 10,
      -16,
      16,
    )
    battle.progress = clamp(battle.progress + delta, 0, 100)
    battle.days += 1
    battle.lastDelta = delta

    for (const unitId of battle.attackerUnits) {
      const unit = state.units[unitId]
      if (!unit) continue
      unit.strength = clamp(unit.strength - (1.2 + roll.value * 2), 0, 100)
      unit.organization = clamp(unit.organization - (0.8 + roll.value * 1.6), 0, 100)
      unit.supply = clamp(unit.supply - 0.4, 0, 100)
    }
    for (const unitId of battle.defenderUnits) {
      const unit = state.units[unitId]
      if (!unit) continue
      unit.strength = clamp(unit.strength - (0.9 + roll.value * 1.5), 0, 100)
      unit.organization = clamp(unit.organization - (0.6 + roll.value * 1.2), 0, 100)
    }

    if (battle.progress >= 100) {
      attackerWins(state, battle)
    } else if (battle.progress <= 0) {
      defenderWins(state, battle, 'Attack repelled')
    } else if (battle.days >= 20) {
      defenderWins(state, battle, 'Attack exhausted')
    }
  }
}

function recoverUnits(state: LiveWarState): void {
  for (const unit of Object.values(state.units)) {
    if (unit.strength <= 0) continue
    if (unit.engagedBattleId) continue
    if (state.owners[unit.regionId] === unit.bloc) {
      unit.supply = clamp(unit.supply + 0.6, 0, 100)
      if (!unit.order) {
        unit.organization = clamp(unit.organization + 1.2, 0, 100)
      }
    } else {
      unit.supply = clamp(unit.supply - 0.8, 0, 100)
    }
  }
}

function finishLiveWar(
  state: LiveWarState,
  outcome: LiveWarOutcome,
  message: string,
): LiveWarState {
  state.phase = 'ended'
  state.outcome = outcome
  log(state, 'ending', message)
  return state
}

function checkEnd(state: LiveWarState): LiveWarState {
  if (state.phase === 'ended') return state
  if (state.day >= state.maxDays) {
    return finishLiveWar(state, 'timeout', 'The seven-month window closed.')
  }

  const playerUnits = Object.values(state.units).filter(
    (unit) => unit.bloc === state.playerBloc && unit.strength > 0,
  )
  if (playerUnits.length === 0) {
    return finishLiveWar(state, 'defeat', 'All friendly formations have been destroyed.')
  }

  const owned = Object.values(state.owners).filter(
    (owner) => owner === state.playerBloc,
  ).length
  if (owned >= PLAYER_TARGET_REGIONS) {
    return finishLiveWar(
      state,
      'victory',
      `The command now controls ${owned} regions. The rival front has collapsed.`,
    )
  }

  return state
}

/**
 * Advance the operational clock by one day. Pure: the input state is never
 * mutated. The weekly campaign engine is deliberately untouched.
 */
export function tickLiveWar(state: LiveWarState): LiveWarState {
  if (state.phase !== 'running') return state
  if (state.day >= state.maxDays) {
    return finishLiveWar(cloneLiveWar(state), 'timeout', 'The seven-month window closed.')
  }

  const next = cloneLiveWar(state)
  next.day += 1
  issueAiOrders(next)
  advanceMovement(next)
  resolveBattles(next)
  recoverUnits(next)
  return checkEnd(next)
}

export function liveWarPlayerUnits(state: LiveWarState): LiveUnit[] {
  return Object.values(state.units)
    .filter((unit) => unit.bloc === state.playerBloc)
    .sort((a, b) => a.id.localeCompare(b.id))
}

export function liveWarActiveBattles(state: LiveWarState): LiveBattle[] {
  return Object.values(state.battles).sort((a, b) => a.regionId.localeCompare(b.regionId))
}
