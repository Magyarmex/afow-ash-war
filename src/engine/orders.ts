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

export const MAX_ORDERS_PER_TURN = 2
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
    description: 'Open quiet channels with a neutral region.',
    effect: '+5 alignment (max 100)',
    cost: 4,
    target: 'neutral',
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
  atlantic: ['fortify', 'industrial-grant', 'civil-defense', 'garrison'],
  union: ['industrial-grant', 'garrison', 'fortify', 'civil-defense'],
  shanghai: ['civil-defense', 'industrial-grant', 'fortify', 'garrison'],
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
  if (blocId === state.playerBloc && state.ordersThisTurn >= MAX_ORDERS_PER_TURN) {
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
  if (bloc.political < order.cost) {
    return { ok: false, reason: `Not enough political capital (${order.cost} required).` }
  }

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
    case 'diplomatic-overture':
      if (region.alignment >= 100) {
        return { ok: false, reason: 'This region is already fully aligned.' }
      }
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

  const order = ORDER_BY_ID[orderType]
  const next = cloneState(state)
  const bloc = next.blocs[blocId]
  const region = next.regions[regionId]
  bloc.political -= order.cost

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
    case 'diplomatic-overture':
      region.alignment = Math.min(100, region.alignment + 5)
      break
  }

  if (blocId === next.playerBloc) {
    next.ordersThisTurn += 1
  }

  next.log.push({
    turn: next.turn,
    kind: 'order',
    bloc: blocId,
    message: `${BLOC_BY_ID[blocId].shortName} issued ${order.name} in ${region.name}.`,
  })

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
  blocId: BlocId,
  orderType: OrderType,
): RegionId[] {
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
    case 'diplomatic-overture':
      return []
  }
}

export function resolveAiOrders(state: GameState): GameState {
  let next = cloneState(state)

  for (const bloc of PLAYABLE_BLOCS) {
    if (bloc.id === next.playerBloc) continue
    const priorities = AI_PRIORITY[bloc.id as PlayableBlocId]

    for (const orderType of priorities) {
      const regionId = sortOwned(next, bloc.id, orderType)[0]
      if (!regionId) continue
      const check = canIssueOrder(next, orderType, regionId, bloc.id)
      if (!check.ok) continue
      next = applyOrder(next, bloc.id, orderType, regionId)
      break
    }
  }

  return next
}
