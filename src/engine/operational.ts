/**
 * M12 operational layer for the main campaign.
 *
 * The strategic week (economy, research, events, strategic strikes) still
 * resolves in `advanceOperationalWeek`. The day-to-day war now happens on a
 * pausable clock with formations, movement, battles, and capture.
 */

import type {
  GameState,
  OperationalBattle,
  OperationalSpeed,
  OperationalUnit,
  PlayableBlocId,
  RegionId,
} from './types'
import { REGION_BY_ID } from '../data/regions'
import { BLOCS, BLOC_BY_ID } from '../data/blocs'
import { AI_ORDERS_PER_TURN, resolveAiOrders } from './orders'
import { applyEconomyInPlace } from './economy'
import { advanceCivilResearch, advanceResearch, autoStartResearch } from './research'
import { applyGlobalPressureInPlace } from './collapse'
import { dominantBloc, finalizeGameInPlace } from './ending'
import { emptyAlignments } from './diplomacy'
import { advanceDiplomacyDay, applyTradePactsInPlace, canBlocAttack } from './nations'
import { defenseStrength, TERRAIN_DEFENSE } from './combat'
import { clamp, cloneState } from './state'
import { nextRandom } from './rng'
import { selectEvent } from './events'

const PLAYABLE_IDS = BLOCS.filter((bloc) => bloc.playable).map((bloc) => bloc.id as PlayableBlocId)

function log(
  state: GameState,
  kind: 'operational' | 'order' | 'combat' | 'diplomacy' | 'system',
  message: string,
  bloc?: PlayableBlocId,
): void {
  state.log.push({ turn: state.turn, kind, bloc, message })
}

function travelDays(regionId: RegionId): number {
  return REGION_BY_ID[regionId]?.terrain === 'mountain' ? 2 : 1
}

function reconstructPath(previous: Map<RegionId, RegionId | null>, current: RegionId): RegionId[] {
  const path: RegionId[] = []
  let cursor: RegionId | null = current
  while (cursor) {
    path.unshift(cursor)
    cursor = previous.get(cursor) ?? null
  }
  return path
}

/**
 * Friendly regions are traversable. An enemy region may only be the final
 * step and must be adjacent to friendly territory. Neutral territory is not
 * traversable; it is handled through diplomacy.
 */
function findFriendlyPath(
  state: GameState,
  unit: OperationalUnit,
  targetId: RegionId,
): RegionId[] | null {
  if (!REGION_BY_ID[targetId]) return null
  if (targetId === unit.regionId) return [targetId]
  const targetOwner = state.regions[targetId]?.owner
  if (!targetOwner || targetOwner === 'neutral') return null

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
      if (state.regions[next]?.owner !== unit.bloc) continue
      previous.set(next, current)
      if (next === targetId) return reconstructPath(previous, next)
      queue.push(next)
    }
  }

  return null
}

function activeUnitsAt(state: GameState, regionId: RegionId, bloc: string): string[] {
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

function unitPower(unit: OperationalUnit): number {
  if (unit.strength <= 0) return 0
  const supplyFactor = 0.5 + (unit.supply / 100) * 0.5
  const stanceFactor = unit.stance === 'aggressive' ? 1.1 : unit.stance === 'defensive' ? 0.95 : 1
  return (unit.strength * 0.7 + unit.organization * 0.3) * supplyFactor * stanceFactor
}

function localDefense(state: GameState, regionId: RegionId): number {
  const region = state.regions[regionId]
  if (!region) return 0
  return defenseStrength(state, regionId) * 4 + region.strategicValue * 1.5
}

function applyOrderInPlace(
  state: GameState,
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
  const targetOwner = state.regions[targetId]?.owner
  if (!targetOwner) throw new Error('Unknown region.')
  if (targetOwner === 'neutral') {
    throw new Error('Neutral territory is not a valid target. Open a diplomatic channel instead.')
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

  const kind = targetOwner === bloc ? 'move' : 'attack'
  if (kind === 'attack' && !canBlocAttack(state, bloc, targetOwner)) {
    throw new Error(
      `A pact is in force with ${BLOC_BY_ID[targetOwner].shortName}. Renounce it before attacking.`,
    )
  }
  unit.order = {
    kind,
    targetRegionId: targetId,
    path: path.slice(1),
  }
  unit.daysToMove = travelDays(path[1] as RegionId)
  unit.stance = kind === 'attack' ? 'aggressive' : 'balanced'
}

export function toggleOperationalPause(state: GameState): GameState {
  if (state.phase === 'ended') return state
  let next = cloneState(state)
  next.operational.paused = !next.operational.paused
  return next
}

export function setOperationalSpeed(state: GameState, speed: OperationalSpeed): GameState {
  if (![0.25, 0.5, 1, 2, 4].includes(speed)) return state
  let next = cloneState(state)
  next.operational.speed = speed
  return next
}

export function issueOperationalOrder(
  state: GameState,
  unitId: string,
  targetRegionId: RegionId,
): GameState {
  const unit = state.units[unitId]
  if (!unit) throw new Error('Unknown formation.')
  if (unit.bloc !== state.playerBloc) throw new Error('That formation is not under your command.')
  if (state.phase === 'ended') throw new Error('The operation has ended.')

  const next = cloneState(state)
  applyOrderInPlace(next, unitId, targetRegionId, state.playerBloc)
  const updated = next.units[unitId]
  if (updated) {
    if (updated.order) {
      const verb = updated.order.kind === 'attack' ? 'attack' : 'move to'
      const targetName = REGION_BY_ID[targetRegionId]?.name ?? targetRegionId
      log(next, 'order', `${updated.name} ordered to ${verb} ${targetName}.`, updated.bloc)
    } else {
      log(next, 'order', `${updated.name} is holding position.`, updated.bloc)
    }
  }
  return next
}

export function cancelOperationalOrder(state: GameState, unitId: string): GameState {
  const unit = state.units[unitId]
  if (!unit) throw new Error('Unknown formation.')
  if (unit.bloc !== state.playerBloc) throw new Error('That formation is not under your command.')
  if (state.phase === 'ended') throw new Error('The operation has ended.')
  const next = cloneState(state)
  const updated = next.units[unitId]
  if (updated) {
    updated.order = null
    updated.daysToMove = 0
    updated.stance = 'defensive'
    log(next, 'order', `${updated.name} is holding position.`, updated.bloc)
  }
  return next
}

export function reinforceOperationalUnit(state: GameState, unitId: string): GameState {
  const unit = state.units[unitId]
  if (!unit) throw new Error('Unknown formation.')
  if (unit.bloc !== state.playerBloc) throw new Error('That formation is not under your command.')
  if (unit.strength <= 0) throw new Error('That formation has been destroyed.')
  if (unit.engagedBattleId) throw new Error('A formation cannot be reinforced while engaged.')
  if (state.regions[unit.regionId]?.owner !== unit.bloc) {
    throw new Error('A formation can only be reinforced in friendly territory.')
  }
  const bloc = state.blocs[unit.bloc]
  if (bloc.conventional < 2) throw new Error('Not enough conventional reserve (2 required).')

  const next = cloneState(state)
  const nextUnit = next.units[unitId]
  const nextBloc = next.blocs[unit.bloc]
  if (!nextUnit) return next
  nextBloc.conventional -= 2
  nextUnit.strength = clamp(nextUnit.strength + 8, 0, 100)
  nextUnit.organization = clamp(nextUnit.organization + 4, 0, 100)
  log(
    next,
    'operational',
    `${nextUnit.name} received replacements from the conventional reserve.`,
    nextUnit.bloc,
  )
  return next
}

/** Scout reachable frontiers, favoring nearby openings and shared assaults. */
function chooseFront(state: GameState, unit: OperationalUnit): RegionId | null {
  const visited = new Set([unit.regionId])
  const queue = [{ id: unit.regionId, depth: 0 }]
  let best: RegionId | null = null
  let bestScore = -Infinity
  for (const { id, depth } of queue) {
    for (const target of state.regions[id].adjacent) {
      if (visited.has(target)) continue
      visited.add(target)
      const region = state.regions[target]
      if (region.owner === unit.bloc) {
        queue.push({ id: target, depth: depth + 1 })
        continue
      }
      if (!canBlocAttack(state, unit.bloc, region.owner)) continue
      const battle = state.battles['battle-' + target]
      if (battle && battle.attackerBloc !== unit.bloc) continue
      const guards = activeUnitsAt(state, target, region.owner).length
      const score =
        region.strategicValue * 3 -
        depth * 12 -
        localDefense(state, target) -
        guards * 36 +
        (battle ? 16 : 0)
      if (score > bestScore) {
        bestScore = score
        best = target
      }
    }
  }
  return best
}

function issueAiOperationalOrders(state: GameState, includePlayer = false): void {
  // Two-day pulse: one new order per bloc per pulse, committed units continue daily.
  if (state.operational.day % 2 !== 0) return
  const issued = new Set<PlayableBlocId>()
  const ids = Object.keys(state.units).sort()

  for (const id of ids) {
    const unit = state.units[id]
    if (!unit || (!includePlayer && unit.bloc === state.playerBloc)) continue
    if (issued.has(unit.bloc)) continue
    // Exhausted armies recover instead of repeating attacks until destroyed.
    if (unit.strength < 48 || unit.organization < 36 || unit.order || unit.engagedBattleId) continue
    const target = chooseFront(state, unit)
    if (!target) continue
    try {
      applyOrderInPlace(state, id, target, unit.bloc)
      issued.add(unit.bloc)
    } catch {
      // The front can change between selection and issue; the unit waits.
    }
  }
}

function createBattle(
  state: GameState,
  regionId: RegionId,
  attackerBloc: PlayableBlocId,
  attackerUnitId: string,
): OperationalBattle {
  const defenderBloc = state.regions[regionId]?.owner ?? 'neutral'
  const battle: OperationalBattle = {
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
    'combat',
    `Battle for ${REGION_BY_ID[regionId]?.name ?? regionId} begins.`,
    attackerBloc,
  )
  return battle
}

function advanceMovement(state: GameState): void {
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
    const nextOwner = state.regions[nextId]?.owner

    if (!nextOwner || nextOwner === 'neutral') {
      log(
        state,
        'operational',
        `${unit.name} halted at the ${REGION_BY_ID[nextId]?.name ?? nextId} frontier; neutral territory cannot be entered.`,
        unit.bloc,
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

      const battle = Object.values(state.battles).find((candidate) => candidate.regionId === nextId)
      if (battle && battle.defenderBloc === unit.bloc) {
        if (!battle.defenderUnits.includes(unit.id)) battle.defenderUnits.push(unit.id)
        unit.engagedBattleId = battle.id
        unit.order = null
        unit.daysToMove = 0
        unit.stance = 'defensive'
      }
      continue
    }

    // A transit region may have fallen since the order was given.
    if (
      unit.order.kind !== 'attack' ||
      nextId !== unit.order.targetRegionId ||
      !canBlocAttack(state, unit.bloc, nextOwner)
    ) {
      log(
        state,
        'operational',
        `${unit.name} halted. The route to ${state.regions[nextId].name} is closed.`,
        unit.bloc,
      )
      unit.order = null
      unit.daysToMove = 0
      unit.stance = 'defensive'
      continue
    }

    let battle = Object.values(state.battles).find((candidate) => candidate.regionId === nextId)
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

function retreatUnit(state: GameState, unit: OperationalUnit): void {
  const adjacent = REGION_BY_ID[unit.regionId]?.adjacent ?? []
  const retreatId = adjacent
    .filter((regionId) => state.regions[regionId]?.owner === unit.bloc)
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
    log(state, 'combat', `${unit.name} was destroyed.`, unit.bloc)
  }
}

function captureEscalation(regionId: RegionId): number {
  return REGION_BY_ID[regionId].strategicValue >= 5 ? 2 : 1
}

function attackerWins(state: GameState, battle: OperationalBattle): void {
  const region = state.regions[battle.regionId]
  const regionName = region?.name ?? battle.regionId
  const defenderId = battle.defenderBloc
  if (region) {
    region.owner = battle.attackerBloc
    region.garrison = 1
    region.fortification = Math.max(0, region.fortification - 1)
    region.stability = Math.round(clamp(region.stability - 5, 0, 100))
    region.industry = Math.round(clamp(region.industry - 3, 0, 100))
    region.alignments = emptyAlignments()
  }
  state.clock.escalation = Math.round(clamp(state.clock.escalation + captureEscalation(battle.regionId), 0, 100))
  state.clock.warExhaustion = Math.round(clamp(state.clock.warExhaustion + 2, 0, 100))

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
  log(
    state,
    'combat',
    `${BLOC_BY_ID[battle.attackerBloc].shortName} captured ${regionName} from ${BLOC_BY_ID[defenderId].shortName}.`,
    battle.attackerBloc,
  )
}

function defenderWins(state: GameState, battle: OperationalBattle, reason: string): void {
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
  log(state, 'combat', `${reason} at ${regionName}.`, battle.attackerBloc)
}

function resolveBattles(state: GameState): void {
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
      }, 0) + localDefense(state, battle.regionId)

    const roll = nextRandom(state.rngState)
    state.rngState = roll.state
    const delta = clamp((attackerPower - defenderPower) / 5 + (roll.value - 0.5) * 10, -16, 16)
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

    for (const unitId of [...battle.attackerUnits, ...battle.defenderUnits]) {
      const fallen = state.units[unitId]
      if (!fallen || fallen.strength > 0) continue
      fallen.engagedBattleId = null
      fallen.order = null
      fallen.daysToMove = 0
      log(
        state,
        'combat',
        `${fallen.name} lost at ${state.regions[battle.regionId].name}.`,
        fallen.bloc,
      )
    }
    battle.attackerUnits = battle.attackerUnits.filter((id) => state.units[id].strength > 0)
    battle.defenderUnits = battle.defenderUnits.filter((id) => state.units[id].strength > 0)
    if (!battle.attackerUnits.length) {
      defenderWins(state, battle, 'Attack repelled')
    } else if (battle.progress >= 100) {
      attackerWins(state, battle)
    } else if (battle.progress <= 0) {
      defenderWins(state, battle, 'Attack repelled')
    } else if (battle.days >= 20) {
      defenderWins(state, battle, 'Attack exhausted')
    }
  }
}

function recoverUnits(state: GameState): void {
  for (const unit of Object.values(state.units)) {
    if (unit.strength <= 0) continue
    if (unit.engagedBattleId) continue
    if (state.regions[unit.regionId]?.owner === unit.bloc) {
      unit.supply = clamp(unit.supply + 0.6, 0, 100)
      if (!unit.order) {
        unit.organization = clamp(unit.organization + 1.2, 0, 100)
      }
    } else {
      unit.supply = clamp(unit.supply - 0.8, 0, 100)
    }
  }
}

function aiReinforceUnits(state: GameState, includePlayer = false): void {
  for (const blocId of PLAYABLE_IDS) {
    if (!includePlayer && blocId === state.playerBloc) continue
    const bloc = state.blocs[blocId]
    if (bloc.conventional < 4) continue
    const lost = Object.values(state.units).find((u) => u.bloc === blocId && u.strength <= 0)
    if (lost && bloc.conventional >= REBUILD_COST) {
      const base = Object.values(state.regions)
        .filter((r) => r.owner === blocId && !state.battles['battle-' + r.id])
        .sort((a, b) => b.strategicValue - a.strategicValue)[0]
      if (base) {
        rebuildInPlace(state, lost, base.id)
        continue
      }
    }
    const unit = Object.values(state.units)
      .filter(
        (candidate) =>
          candidate.bloc === blocId &&
          candidate.strength > 0 &&
          candidate.strength < 88 &&
          !candidate.engagedBattleId &&
          state.regions[candidate.regionId]?.owner === blocId,
      )
      .sort((a, b) => a.strength - b.strength || a.id.localeCompare(b.id))[0]
    if (!unit) continue
    bloc.conventional -= 2
    unit.strength = clamp(unit.strength + 8, 0, 100)
    unit.organization = clamp(unit.organization + 4, 0, 100)
  }
}

function finishOperational(state: GameState): GameState {
  state.operational.paused = true
  return finalizeGameInPlace(state)
}

function checkOperationalEnd(state: GameState): GameState {
  if (state.phase === 'ended') return state
  if (state.operational.day >= state.operational.maxDays) return finishOperational(state)
  if (state.clock.doomsday <= 0) return finishOperational(state)
  if (dominantBloc(state)) return finishOperational(state)
  const playerRegions = Object.values(state.regions).filter(
    (region) => region.owner === state.playerBloc,
  ).length
  if (playerRegions === 0) return finishOperational(state)
  return state
}

function advanceOperationalWeek(state: GameState): GameState {
  if (state.phase === 'ended') return state
  const includePlayer = state.mode === 'observer'
  let current = resolveAiOrders(state, {
    maxOrders: AI_ORDERS_PER_TURN,
    excludeOrders: ['assault', 'deploy'],
    includePlayer,
  })
  if (current.phase === 'ended') return current
  if (dominantBloc(current)) return finishOperational(current)

  const reports = applyEconomyInPlace(current)
  const aiBlocs = includePlayer
    ? PLAYABLE_IDS
    : PLAYABLE_IDS.filter((blocId) => blocId !== current.playerBloc)
  for (const blocId of aiBlocs) current = autoStartResearch(current, blocId)

  for (const report of reports) {
    if (report.blocId === 'neutral') continue
    current = advanceResearch(current, report.blocId, report.researchIncome).state
    current = advanceCivilResearch(current, report.blocId, report.researchIncome).state
  }

  for (const blocId of aiBlocs) current = autoStartResearch(current, blocId)

  applyGlobalPressureInPlace(current)
  applyTradePactsInPlace(current)
  aiReinforceUnits(current, includePlayer)

  if (current.clock.doomsday <= 0) return finishOperational(current)
  if (current.operational.day >= current.operational.maxDays) return finishOperational(current)

  const selection = selectEvent(current)
  current = selection.state
  if (current.phase === 'event') current.operational.paused = true
  return current
}

/**
 * Advance the operational clock by one day. Pure: the input is never mutated.
 * Weekly strategic resolution runs on days 7, 14, …, 210.
 */
export function tickOperationalDay(state: GameState): GameState {
  if (!state.live) return state
  if (state.phase !== 'orders' || state.operational.paused) return state
  if (state.operational.day >= state.operational.maxDays) {
    return finishOperational(cloneState(state))
  }

  let next = cloneState(state)
  next.operational.day += 1
  next.turn = Math.min(next.maxTurns, Math.floor(next.operational.day / 7) + 1)

  issueAiOperationalOrders(next, next.mode === 'observer')
  advanceMovement(next)
  resolveBattles(next)
  recoverUnits(next)
  next = advanceDiplomacyDay(next)

  if (next.operational.day % 7 === 0) {
    const weekly = advanceOperationalWeek(next)
    if (weekly.phase === 'ended') return weekly
    if (weekly.phase === 'event') {
      weekly.operational.paused = true
      return weekly
    }
    return checkOperationalEnd(weekly)
  }

  return checkOperationalEnd(next)
}

export function operationalPlayerUnits(state: GameState): OperationalUnit[] {
  return Object.values(state.units)
    .filter((unit) => unit.bloc === state.playerBloc)
    .sort((a, b) => a.id.localeCompare(b.id))
}

export function operationalActiveBattles(state: GameState): OperationalBattle[] {
  return Object.values(state.battles).sort((a, b) => a.regionId.localeCompare(b.regionId))
}

export function operationalUnitLabel(unit: OperationalUnit): string {
  return `${unit.name} · ${Math.round(unit.strength)}%`
}

export function operationalSpeedLabel(speed: OperationalSpeed): string {
  return `${speed}x`
}

export function operationalTerrainDefense(regionId: RegionId): number {
  const region = REGION_BY_ID[regionId]
  return region ? TERRAIN_DEFENSE[region.terrain] : 0
}

export function routeDays(unit: OperationalUnit): number {
  if (!unit.order || unit.engagedBattleId) return 0
  return unit.order.path.slice(1).reduce((days, id) => days + travelDays(id), unit.daysToMove)
}

/** Test the actual order rules on an isolated formation, without ticking time or RNG. */
export function previewRoute(state: GameState, unitId: string, targetId: RegionId) {
  const original = state.units[unitId]
  if (!original || state.mode === 'observer' || state.phase !== 'orders') return null
  const unit = { ...original }
  try {
    applyOrderInPlace({ ...state, units: { [unitId]: unit } }, unitId, targetId, state.playerBloc)
  } catch (error) {
    return { error: error instanceof Error ? error.message : 'No route available.' } as const
  }
  if (!unit.order) return null
  const battle = state.battles['battle-' + targetId]
  if (battle && unit.order.kind === 'attack' && battle.attackerBloc !== unit.bloc) {
    return { error: 'Another bloc is already attacking here.' } as const
  }
  const defenders =
    battle?.defenderUnits ?? activeUnitsAt(state, targetId, state.regions[targetId].owner)
  const defense = defenders.reduce(
    (sum, id) => sum + unitPower({ ...state.units[id], stance: 'defensive' }),
    localDefense(state, targetId),
  )
  const attack = (battle?.attackerUnits ?? []).reduce(
    (sum, id) => sum + unitPower(state.units[id]),
    unitPower(unit),
  )
  return {
    order: unit.order,
    days: routeDays(unit),
    escalation: unit.order.kind === 'attack' ? captureEscalation(targetId) : 0,
    attack: Math.round(attack),
    defense: Math.round(defense),
  } as const
}

export const REBUILD_COST = 12

export function rebuildFormation(state: GameState, id: string, regionId: RegionId): GameState {
  const unit = state.units[id]
  if (
    !state.live ||
    state.phase !== 'orders' ||
    state.mode === 'observer' ||
    unit?.bloc !== state.playerBloc ||
    unit.strength > 0
  )
    throw new Error('No lost formation to rebuild.')
  if (state.regions[regionId]?.owner !== unit.bloc || state.battles['battle-' + regionId]) {
    throw new Error('Select an uncontested friendly region to rebuild.')
  }
  if (state.blocs[unit.bloc].conventional < REBUILD_COST)
    throw new Error('Insufficient conventional reserves.')
  const next = cloneState(state)
  rebuildInPlace(next, unit, regionId)
  return next
}

function rebuildInPlace(next: GameState, unit: OperationalUnit, regionId: RegionId) {
  next.blocs[unit.bloc].conventional -= REBUILD_COST
  next.units[unit.id] = {
    ...unit,
    regionId,
    strength: 60,
    organization: 50,
    supply: 70,
    stance: 'balanced',
    order: null,
    daysToMove: 0,
    engagedBattleId: null,
  }
  log(next, 'operational', `${unit.name} reformed in ${next.regions[regionId].name}.`, unit.bloc)
}
