import type {
  BlocId,
  GameState,
  OrderCheck,
  OrderDefinition,
  OrderType,
  PlayableBlocId,
  RegionId,
} from './types'
import { BLOC_BY_ID, PLAYABLE_BLOCS } from '../data/blocs'
import { cloneState } from './state'
import {
  ASSAULT_MIN_GARRISON,
  DEPLOY_STRENGTH,
  attackStrength,
  findAssaultTarget,
  resolveAssaultInPlace,
} from './combat'
import {
  ALIGNMENT_THRESHOLD,
  OVERTURE_ALIGNMENT_GAIN,
  addAlignmentInPlace,
} from './diplomacy'
import {
  STRATEGIC_STRIKE_POLITICAL_COST,
  STRATEGIC_STRIKE_WARHEADS,
  resolveStrategicStrikeInPlace,
} from './strategic'
import { dominantBloc, finalizeGameInPlace } from './ending'
import { canBlocAttack } from './nations'

export const MAX_ORDERS_PER_TURN = 2
/**
 * One AI order per bloc per turn keeps the original balance intact. The
 * resolver still accepts a higher cap so future difficulty levels can raise
 * the AI tempo without duplicating the order policy.
 */
export const AI_ORDERS_PER_TURN = 1
export const MAX_FORTIFICATION = 6
export const MAX_GARRISON = 8

export const ORDERS: OrderDefinition[] = [
  {
    id: 'fortify',
    name: 'Fortify sector',
    description: 'Build layered defenses around the region’s strategic sites.',
    effect: '+1 fortification (max 6)',
    cost: 3,
    target: 'owned',
  },
  {
    id: 'industrial-grant',
    name: 'Industrial grant',
    description: 'Fund local fabrication and repair capacity.',
    effect: '+2 regional industry (max 100)',
    cost: 4,
    industry: 2,
    target: 'owned',
  },
  {
    id: 'civil-defense',
    name: 'Civil defense',
    description: 'Expand shelters, clinics, and emergency coordination.',
    effect: '+2 regional stability (max 100)',
    cost: 3,
    target: 'owned',
  },
  {
    id: 'garrison',
    name: 'Garrison draft',
    description: 'Raise a local garrison for the region’s defense.',
    effect: '+1 garrison (max 8)',
    cost: 2,
    target: 'owned',
  },
  {
    id: 'diplomatic-overture',
    name: 'Diplomatic overture',
    description: 'Open quiet channels with a neutral region and build influence.',
    effect: `+${OVERTURE_ALIGNMENT_GAIN} alignment; joins your bloc at ${ALIGNMENT_THRESHOLD}`,
    cost: 4,
    target: 'neutral',
  },
  {
    id: 'deploy',
    name: 'Deploy forces',
    description: 'Move conventional strength from the field pool into this region.',
    effect: `+${DEPLOY_STRENGTH} garrison from the field pool (max 8)`,
    cost: 1,
    target: 'owned',
  },
  {
    id: 'assault',
    name: 'Conventional assault',
    description: 'Commit garrison strength against the weakest adjacent rival region.',
    effect: `Commit 1 garrison; requires ${ASSAULT_MIN_GARRISON} garrison; capture on success`,
    cost: 4,
    target: 'owned',
  },
  {
    id: 'strategic-strike',
    name: 'Strategic strike',
    description: 'Launch a strategic warhead against a rival region.',
    effect: `Consume ${STRATEGIC_STRIKE_WARHEADS} warheads; interception uses defense and orbital layers; advances the Doomsday Clock`,
    cost: STRATEGIC_STRIKE_POLITICAL_COST,
    warheads: STRATEGIC_STRIKE_WARHEADS,
    target: 'rival',
  },
]

export const ORDER_BY_ID: Record<OrderType, OrderDefinition> = {} as Record<
  OrderType,
  OrderDefinition
>
for (const order of ORDERS) {
  ORDER_BY_ID[order.id] = order
}

const AI_PRIORITY: Record<PlayableBlocId, OrderType[]> = {
  atlantic: [
    'assault',
    'deploy',
    'diplomatic-overture',
    'fortify',
    'industrial-grant',
    'civil-defense',
    'garrison',
  ],
  union: [
    'assault',
    'deploy',
    'industrial-grant',
    'fortify',
    'diplomatic-overture',
    'civil-defense',
    'garrison',
  ],
  shanghai: [
    'assault',
    'deploy',
    'civil-defense',
    'fortify',
    'industrial-grant',
    'diplomatic-overture',
    'garrison',
  ],
}

function hasRivalNeighbour(state: GameState, regionId: RegionId, blocId: PlayableBlocId) {
  return state.regions[regionId]?.adjacent.some((adjacentId) => {
    const adjacent = state.regions[adjacentId]
    return adjacent !== undefined && adjacent.owner !== 'neutral' && adjacent.owner !== blocId
  })
}

export function canIssueOrder(
  state: GameState,
  orderType: OrderType,
  regionId: RegionId,
  blocId: BlocId = state.playerBloc,
): OrderCheck {
  const order = ORDER_BY_ID[orderType]
  if (!order) return { ok: false, reason: 'Unknown order.' }
  if (state.phase !== 'orders') {
    return { ok: false, reason: 'Orders can only be issued during the orders phase.' }
  }
  if (blocId === 'neutral') {
    return { ok: false, reason: 'Neutral states do not issue orders.' }
  }
  if (
    !state.live &&
    blocId === state.playerBloc &&
    state.ordersThisTurn >= MAX_ORDERS_PER_TURN
  ) {
    return { ok: false, reason: 'No order slots remain this turn.' }
  }

  const region = state.regions[regionId]
  if (!region) return { ok: false, reason: 'Unknown region.' }
  const bloc = state.blocs[blocId]
  if (!bloc) return { ok: false, reason: 'Unknown bloc.' }

  if (order.target === 'owned' && region.owner !== blocId) {
    return { ok: false, reason: 'You do not control this region.' }
  }
  if (order.target === 'neutral' && region.owner !== 'neutral') {
    return { ok: false, reason: 'Diplomatic overtures target neutral regions only.' }
  }
  if (
    order.target === 'rival' &&
    (region.owner === 'neutral' || region.owner === blocId)
  ) {
    return { ok: false, reason: 'Strategic strikes target rival blocs only.' }
  }
  if (
    order.target === 'rival' &&
    region.owner !== 'neutral' &&
    region.owner !== blocId &&
    !canBlocAttack(state, blocId, region.owner)
  ) {
    return { ok: false, reason: 'A standing pact blocks that strike.' }
  }
  if (bloc.political < order.cost) {
    return { ok: false, reason: `Not enough political capital (${order.cost} required).` }
  }
  if (order.industry !== undefined && bloc.industry < order.industry) {
    return {
      ok: false,
      reason: `Not enough industrial reserve (${order.industry} required).`,
    }
  }
  if (order.warheads !== undefined && bloc.strategic < order.warheads) {
    return {
      ok: false,
      reason: `Not enough strategic warheads (${order.warheads} required).`,
    }
  }

  const attackerId = blocId as PlayableBlocId
  switch (orderType) {
    case 'fortify':
      if (region.fortification >= MAX_FORTIFICATION) {
        return { ok: false, reason: 'This region is already fully fortified.' }
      }
      break
    case 'industrial-grant':
      if (region.industry >= 100) {
        return { ok: false, reason: 'Regional industry is already at maximum.' }
      }
      break
    case 'civil-defense':
      if (region.stability >= 100) {
        return { ok: false, reason: 'Regional stability is already at maximum.' }
      }
      break
    case 'garrison':
      if (region.garrison >= MAX_GARRISON) {
        return { ok: false, reason: 'The regional garrison is already at maximum.' }
      }
      break
    case 'deploy':
      if (bloc.conventional < DEPLOY_STRENGTH) {
        return {
          ok: false,
          reason: `Not enough conventional strength in the field pool (${DEPLOY_STRENGTH} required).`,
        }
      }
      if (region.garrison > MAX_GARRISON - DEPLOY_STRENGTH) {
        return { ok: false, reason: 'This garrison has no room for a deployment.' }
      }
      break
    case 'assault':
      if (region.garrison < ASSAULT_MIN_GARRISON) {
        return {
          ok: false,
          reason: `At least ${ASSAULT_MIN_GARRISON} garrison strength is needed to assault.`,
        }
      }
      if (!findAssaultTarget(state, regionId, attackerId)) {
        return { ok: false, reason: 'No adjacent rival region can be assaulted from here.' }
      }
      break
    case 'diplomatic-overture':
      if (region.alignments[attackerId] >= 100) {
        return { ok: false, reason: 'This region is already fully aligned.' }
      }
      break
    case 'strategic-strike':
      break
  }

  return { ok: true }
}

export function applyOrder(
  state: GameState,
  blocId: BlocId,
  orderType: OrderType,
  regionId: RegionId,
): GameState {
  const check = canIssueOrder(state, orderType, regionId, blocId)
  if (!check.ok) throw new Error(check.reason ?? 'Order cannot be issued')
  if (blocId === 'neutral') throw new Error('Neutral states do not issue orders')

  const attackerId = blocId as PlayableBlocId
  const order = ORDER_BY_ID[orderType]
  const next = cloneState(state)
  const bloc = next.blocs[blocId]
  const region = next.regions[regionId]
  bloc.political -= order.cost
  if (order.industry !== undefined) {
    bloc.industry = Math.max(0, bloc.industry - order.industry)
  }
  if (order.warheads !== undefined) {
    bloc.strategic = Math.max(0, bloc.strategic - order.warheads)
  }

  switch (orderType) {
    case 'fortify':
      region.fortification += 1
      break
    case 'industrial-grant':
      region.industry = Math.min(100, region.industry + 2)
      break
    case 'civil-defense':
      region.stability = Math.min(100, region.stability + 2)
      break
    case 'garrison':
      region.garrison += 1
      break
    case 'deploy':
      bloc.conventional = Math.max(0, bloc.conventional - DEPLOY_STRENGTH)
      region.garrison += DEPLOY_STRENGTH
      break
    case 'assault': {
      const targetId = findAssaultTarget(next, regionId, attackerId)
      if (!targetId) throw new Error('No adjacent rival region can be assaulted from here')
      resolveAssaultInPlace(next, attackerId, regionId, targetId)
      break
    }
    case 'diplomatic-overture':
      addAlignmentInPlace(next, regionId, attackerId, OVERTURE_ALIGNMENT_GAIN)
      break
    case 'strategic-strike':
      resolveStrategicStrikeInPlace(next, attackerId, regionId)
      break
  }

  if (!next.live && blocId === next.playerBloc) {
    next.ordersThisTurn += 1
  }

  next.log.push({
    turn: next.turn,
    kind: 'order',
    bloc: blocId,
    message: `${BLOC_BY_ID[blocId].shortName} issued ${order.name} in ${region.name}.`,
  })

  if (next.clock.doomsday <= 0) {
    return finalizeGameInPlace(next)
  }
  if (dominantBloc(next)) {
    return finalizeGameInPlace(next)
  }

  return next
}

export function issueOrder(
  state: GameState,
  orderType: OrderType,
  regionId: RegionId,
): GameState {
  return applyOrder(state, state.playerBloc, orderType, regionId)
}

function sortOwned(
  state: GameState,
  blocId: PlayableBlocId,
  orderType: OrderType,
): RegionId[] {
  if (orderType === 'strategic-strike') {
    return Object.values(state.regions)
      .filter((region) => region.owner !== 'neutral' && region.owner !== blocId)
      .sort(
        (a, b) =>
          b.strategicValue - a.strategicValue ||
          b.industry - a.industry ||
          a.id.localeCompare(b.id),
      )
      .map((region) => region.id)
  }

  const owned = Object.values(state.regions).filter((region) => region.owner === blocId)

  switch (orderType) {
    case 'fortify':
      return owned
        .filter((region) => region.fortification < MAX_FORTIFICATION)
        .sort(
          (a, b) =>
            b.strategicValue - a.strategicValue ||
            a.fortification - b.fortification ||
            a.id.localeCompare(b.id),
        )
        .map((region) => region.id)
    case 'industrial-grant':
      return owned
        .filter((region) => region.industry < 100)
        .sort(
          (a, b) =>
            a.industry - b.industry ||
            b.strategicValue - a.strategicValue ||
            a.id.localeCompare(b.id),
        )
        .map((region) => region.id)
    case 'civil-defense':
      return owned
        .filter((region) => region.stability < 100)
        .sort(
          (a, b) =>
            a.stability - b.stability ||
            b.strategicValue - a.strategicValue ||
            a.id.localeCompare(b.id),
        )
        .map((region) => region.id)
    case 'garrison':
      return owned
        .filter((region) => region.garrison < MAX_GARRISON)
        .sort(
          (a, b) =>
            b.strategicValue - a.strategicValue ||
            a.garrison - b.garrison ||
            a.id.localeCompare(b.id),
        )
        .map((region) => region.id)
    case 'deploy':
      return owned
        .filter((region) => region.garrison <= MAX_GARRISON - DEPLOY_STRENGTH)
        .sort(
          (a, b) =>
            Number(hasRivalNeighbour(state, b.id, blocId)) -
              Number(hasRivalNeighbour(state, a.id, blocId)) ||
            b.strategicValue - a.strategicValue ||
            a.garrison - b.garrison ||
            a.id.localeCompare(b.id),
        )
        .map((region) => region.id)
    case 'assault':
      return owned
        .filter((region) => findAssaultTarget(state, region.id, blocId) !== null)
        .sort(
          (a, b) =>
            attackStrength(state, blocId, b.id) - attackStrength(state, blocId, a.id) ||
            b.strategicValue - a.strategicValue ||
            a.id.localeCompare(b.id),
        )
        .map((region) => region.id)
    case 'diplomatic-overture':
      return Object.values(state.regions)
        .filter((region) => region.owner === 'neutral')
        .filter((region) => region.alignments[blocId] < 100)
        .sort(
          (a, b) =>
            b.alignments[blocId] - a.alignments[blocId] ||
            b.strategicValue - a.strategicValue ||
            a.id.localeCompare(b.id),
        )
        .map((region) => region.id)
  }
}

export interface AiOrderOptions {
  /** Also choose one order for the player's bloc. Used by AI-vs-AI batches. */
  includePlayer?: boolean
  /** Maximum orders each eligible bloc may issue in this resolution pass. */
  maxOrders?: number
  /** Orders the AI should not consider, e.g. conventional assault in live mode. */
  excludeOrders?: OrderType[]
}

export function resolveAiOrders(
  state: GameState,
  options: AiOrderOptions = {},
): GameState {
  let next = cloneState(state)
  const maxOrders = Math.max(1, options.maxOrders ?? 1)

  for (const bloc of PLAYABLE_BLOCS) {
    if (!options.includePlayer && bloc.id === next.playerBloc) continue
    const blocId = bloc.id as PlayableBlocId
    let issued = 0
    let diplomacyUsed = false
    let strategicUsed = false

    while (issued < maxOrders && next.phase === 'orders') {
      const excluded = new Set(options.excludeOrders ?? [])
      const priorities = AI_PRIORITY[blocId].filter((orderType) => !excluded.has(orderType))
      // Every third turn the AI turns from the front to the conference table.
      // It gets one diplomatic initiative per turn, not one per order slot.
      if (next.turn % 3 === 0 && !diplomacyUsed) priorities.unshift('diplomatic-overture')
      // Strategic weapons are reserved for a mature or already-nuclear crisis.
      if (
        !strategicUsed &&
        next.clock.peaceBattalion < 60 &&
        (next.flags['nuclear-exchange'] ||
          (next.turn >= 24 && next.clock.escalation >= 85))
      ) {
        priorities.unshift('strategic-strike')
      }

      let acted = false
      for (const orderType of priorities) {
        const regionId = sortOwned(next, blocId, orderType)[0]
        if (!regionId) continue
        const check = canIssueOrder(next, orderType, regionId, blocId)
        if (!check.ok) continue
        next = applyOrder(next, blocId, orderType, regionId)
        issued += 1
        if (orderType === 'diplomatic-overture') diplomacyUsed = true
        if (orderType === 'strategic-strike') strategicUsed = true
        acted = true
        break
      }
      if (!acted) break
    }
  }

  return next
}
