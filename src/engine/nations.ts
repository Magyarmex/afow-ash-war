import type {
  BlocId,
  DiplomacyState,
  DiplomaticOfferKind,
  GameState,
  PlayableBlocId,
} from './types'
import { BLOC_BY_ID } from '../data/blocs'
import { clamp, cloneState, militaryPower } from './state'

export const ENVOY_POOL = 3
export const OFFER_RESPONSE_DAYS = 2

export const OFFER_COST: Record<DiplomaticOfferKind, number> = {
  'non-aggression': 3,
  ceasefire: 4,
  trade: 4,
  alliance: 6,
}

export const OFFER_LABEL: Record<DiplomaticOfferKind, string> = {
  'non-aggression': 'Non-aggression pact',
  ceasefire: 'Ceasefire',
  trade: 'Trade convention',
  alliance: 'Alliance',
}

export const OFFER_THRESHOLD: Record<DiplomaticOfferKind, number> = {
  'non-aggression': 35,
  ceasefire: 30,
  trade: 45,
  alliance: 60,
}

export function createDiplomacyState(playerBloc: PlayableBlocId): DiplomacyState {
  const relations: Record<BlocId, number> = {
    atlantic: playerBloc === 'atlantic' ? 100 : 32,
    union: playerBloc === 'union' ? 100 : 28,
    shanghai: playerBloc === 'shanghai' ? 100 : 30,
    neutral: 42,
  }
  const envoys: Record<BlocId, number> = {
    atlantic: 0,
    union: 0,
    shanghai: 0,
    neutral: 0,
  }
  return {
    relations,
    envoys,
    envoyPool: ENVOY_POOL,
    offers: [],
    pacts: {
      atlantic: { nonAggressionUntil: 0, ceasefireUntil: 0, tradeUntil: 0, alliance: false },
      union: { nonAggressionUntil: 0, ceasefireUntil: 0, tradeUntil: 0, alliance: false },
      shanghai: { nonAggressionUntil: 0, ceasefireUntil: 0, tradeUntil: 0, alliance: false },
      neutral: { nonAggressionUntil: 0, ceasefireUntil: 0, tradeUntil: 0, alliance: false },
    },
  }
}

export function relationWith(state: GameState, target: BlocId): number {
  return state.diplomacy.relations[target] ?? 0
}

export function pactActive(
  state: GameState,
  target: BlocId,
  kind: 'non-aggression' | 'ceasefire' | 'trade' | 'alliance',
): boolean {
  const pact = state.diplomacy.pacts[target]
  if (!pact) return false
  switch (kind) {
    case 'non-aggression':
      return pact.nonAggressionUntil > state.operational.day
    case 'ceasefire':
      return pact.ceasefireUntil > state.operational.day
    case 'trade':
      return pact.tradeUntil > state.operational.day
    case 'alliance':
      return pact.alliance
  }
}

export function hasAnyPactWith(state: GameState, target: BlocId): boolean {
  return (
    pactActive(state, target, 'non-aggression') ||
    pactActive(state, target, 'ceasefire') ||
    pactActive(state, target, 'trade') ||
    pactActive(state, target, 'alliance')
  )
}

/** The player may not attack a bloc with a live non-aggression or ceasefire pact. */
export function canAttackBloc(state: GameState, target: BlocId): boolean {
  if (target === state.playerBloc) return false
  if (target === 'neutral') return false
  return !(
    pactActive(state, target, 'non-aggression') ||
    pactActive(state, target, 'ceasefire') ||
    pactActive(state, target, 'alliance')
  )
}

/** Whether one bloc may open a new attack on another, respecting player pacts. */
export function canBlocAttack(state: GameState, attacker: PlayableBlocId, target: BlocId): boolean {
  if (attacker === target || target === 'neutral') return false
  if (attacker === state.playerBloc) return canAttackBloc(state, target)
  if (target === state.playerBloc) return canAttackBloc(state, attacker)
  return true
}

export function breakPactsForAttack(state: GameState, target: BlocId): void {
  const pact = state.diplomacy.pacts[target]
  if (!pact) return
  const hadPact =
    pact.nonAggressionUntil > 0 || pact.ceasefireUntil > 0 || pact.tradeUntil > 0 || pact.alliance
  if (!hadPact) return
  pact.nonAggressionUntil = 0
  pact.ceasefireUntil = 0
  pact.tradeUntil = 0
  pact.alliance = false
  state.diplomacy.relations[target] = Math.round(
    clamp(state.diplomacy.relations[target] - 20, 0, 100),
  )
  state.log.push({
    turn: state.turn,
    kind: 'diplomacy',
    message: `${BLOC_BY_ID[state.playerBloc].shortName} broke its understanding with ${BLOC_BY_ID[target].shortName}.`,
  })
}

export function renouncePact(state: GameState, target: BlocId): GameState {
  if (target === state.playerBloc) throw new Error('You cannot renounce a pact with yourself.')
  const next = cloneState(state)
  const pact = next.diplomacy.pacts[target]
  if (!pact) throw new Error('Unknown nation.')
  pact.nonAggressionUntil = 0
  pact.ceasefireUntil = 0
  pact.tradeUntil = 0
  pact.alliance = false
  next.diplomacy.relations[target] = Math.round(
    clamp(next.diplomacy.relations[target] - 10, 0, 100),
  )
  next.log.push({
    turn: next.turn,
    kind: 'diplomacy',
    message: `${BLOC_BY_ID[next.playerBloc].shortName} renounced its understanding with ${BLOC_BY_ID[target].shortName}.`,
  })
  return next
}

export function setEnvoy(state: GameState, target: BlocId, count: number): GameState {
  if (state.phase !== 'orders') {
    throw new Error('Envoys can only be reassigned during the orders phase.')
  }
  if (state.mode === 'observer') {
    throw new Error('Observer mode leaves diplomacy to the AI.')
  }
  if (target === state.playerBloc) {
    throw new Error('Envoys cannot be assigned to your own command.')
  }
  if (state.diplomacy.relations[target] === undefined) {
    throw new Error('Unknown nation.')
  }
  if (!Number.isInteger(count) || count < 0 || count > ENVOY_POOL) {
    throw new Error('Envoy count must be a whole number between 0 and 3.')
  }
  const current = state.diplomacy.envoys[target] ?? 0
  const nextPool = state.diplomacy.envoyPool + current - count
  if (nextPool < 0) throw new Error('No envoys are available for that assignment.')

  const next = cloneState(state)
  next.diplomacy.envoys[target] = count
  next.diplomacy.envoyPool = nextPool
  return next
}

export function offerCost(kind: DiplomaticOfferKind): number {
  return OFFER_COST[kind]
}

export function canProposeOffer(
  state: GameState,
  target: BlocId,
  kind: DiplomaticOfferKind,
): { ok: boolean; reason?: string } {
  if (state.phase !== 'orders') return { ok: false, reason: 'The operation is not taking orders.' }
  if (target === state.playerBloc)
    return { ok: false, reason: 'You cannot negotiate with yourself.' }
  if (state.mode === 'observer')
    return { ok: false, reason: 'Observer mode leaves diplomacy to the AI.' }
  if (state.diplomacy.relations[target] === undefined) {
    return { ok: false, reason: 'Unknown nation.' }
  }
  if (state.diplomacy.offers.some((offer) => offer.to === target && offer.status === 'pending')) {
    return { ok: false, reason: 'A channel is already open with that nation.' }
  }
  if (pactActive(state, target, kind)) {
    return { ok: false, reason: 'That agreement is already in force.' }
  }
  if (state.blocs[state.playerBloc].political < offerCost(kind)) {
    return { ok: false, reason: 'Not enough political capital for that initiative.' }
  }
  if (state.diplomacy.relations[target] < 10) {
    return { ok: false, reason: 'The channel is too cold to carry an offer.' }
  }
  return { ok: true }
}

export function proposeOffer(
  state: GameState,
  target: BlocId,
  kind: DiplomaticOfferKind,
): GameState {
  const check = canProposeOffer(state, target, kind)
  if (!check.ok) throw new Error(check.reason ?? 'That offer cannot be sent.')

  const next = cloneState(state)
  const cost = offerCost(kind)
  next.blocs[next.playerBloc].political -= cost
  const id = `offer-${next.operational.day}-${next.diplomacy.offers.length}`
  next.diplomacy.offers.push({
    id,
    from: next.playerBloc,
    to: target,
    kind,
    status: 'pending',
    createdDay: next.operational.day,
    responseDay: next.operational.day + OFFER_RESPONSE_DAYS,
    note: '',
  })
  next.log.push({
    turn: next.turn,
    kind: 'diplomacy',
    message: `${BLOC_BY_ID[next.playerBloc].shortName} sent a ${OFFER_LABEL[kind].toLowerCase()} offer to ${BLOC_BY_ID[target].shortName}.`,
  })
  return next
}

export function withdrawOffer(state: GameState, offerId: string): GameState {
  const next = cloneState(state)
  const offer = next.diplomacy.offers.find((candidate) => candidate.id === offerId)
  if (!offer || offer.status !== 'pending') throw new Error('That offer is no longer open.')
  offer.status = 'withdrawn'
  return next
}

function acceptOffer(state: GameState, offer: GameState['diplomacy']['offers'][number]): void {
  const pact = state.diplomacy.pacts[offer.to]
  if (!pact) return
  const day = state.operational.day
  switch (offer.kind) {
    case 'non-aggression':
      pact.nonAggressionUntil = Math.max(pact.nonAggressionUntil, day + 30)
      break
    case 'ceasefire':
      pact.ceasefireUntil = Math.max(pact.ceasefireUntil, day + 14)
      break
    case 'trade':
      pact.tradeUntil = Math.max(pact.tradeUntil, day + 30)
      break
    case 'alliance':
      pact.alliance = true
      break
  }
  offer.status = 'accepted'
  state.diplomacy.relations[offer.to] = Math.round(
    clamp(state.diplomacy.relations[offer.to] + 5, 0, 100),
  )
  state.log.push({
    turn: state.turn,
    kind: 'diplomacy',
    message: `${BLOC_BY_ID[offer.to].shortName} accepted the ${OFFER_LABEL[offer.kind].toLowerCase()}.`,
  })
}

function rejectOffer(state: GameState, offer: GameState['diplomacy']['offers'][number]): void {
  offer.status = 'rejected'
  state.diplomacy.relations[offer.to] = Math.round(
    clamp(state.diplomacy.relations[offer.to] - 3, 0, 100),
  )
  state.log.push({
    turn: state.turn,
    kind: 'diplomacy',
    message: `${BLOC_BY_ID[offer.to].shortName} declined the ${OFFER_LABEL[offer.kind].toLowerCase()}.`,
  })
}

/**
 * The receiving nation weighs relations, war weariness, relative military
 * position, and the type of ask. This is deliberately transparent: the
 * diplomacy screen shows the relation and the expected threshold.
 */
export function offerScore(state: GameState, target: BlocId, kind: DiplomaticOfferKind): number {
  const relation = state.diplomacy.relations[target] ?? 0
  const playerPower = militaryPower(state, state.playerBloc)
  const targetPower = militaryPower(state, target)
  const powerEdge = targetPower > 0 ? (playerPower - targetPower) / Math.max(1, targetPower) : 0
  const kindBias =
    kind === 'ceasefire' ? 18 : kind === 'non-aggression' ? 8 : kind === 'trade' ? -4 : -12
  const score =
    relation +
    (state.clock.warExhaustion - 50) * 0.35 +
    powerEdge * 18 +
    kindBias +
    state.operational.day * 0.05
  return score
}

export function evaluateDiplomaticOffers(state: GameState): GameState {
  const next = cloneState(state)
  for (const offer of next.diplomacy.offers) {
    if (offer.status !== 'pending') continue
    if (offer.responseDay > next.operational.day) continue
    if (offerScore(next, offer.to, offer.kind) >= OFFER_THRESHOLD[offer.kind])
      acceptOffer(next, offer)
    else rejectOffer(next, offer)
  }
  return next
}

export function advanceDiplomacyDay(state: GameState): GameState {
  const next = cloneState(state)
  for (const target of Object.keys(next.diplomacy.envoys) as BlocId[]) {
    const envoys = next.diplomacy.envoys[target] ?? 0
    if (envoys <= 0 || target === next.playerBloc) continue
    next.diplomacy.relations[target] = Math.round(
      clamp(next.diplomacy.relations[target] + envoys, 0, 100),
    )
  }
  return evaluateDiplomaticOffers(next)
}

export function applyTradePactsInPlace(state: GameState): void {
  for (const target of Object.keys(state.diplomacy.pacts) as BlocId[]) {
    if (target === state.playerBloc) continue
    if (!pactActive(state, target, 'trade')) continue
    state.blocs[state.playerBloc].industry += 2
    state.blocs[state.playerBloc].research += 2
    state.blocs[target].industry += 2
    state.blocs[target].research += 2
  }
}

export function playerRelationRows(state: GameState): Array<{
  target: BlocId
  name: string
  relation: number
  envoys: number
  offers: GameState['diplomacy']['offers']
}> {
  return (Object.keys(state.diplomacy.relations) as BlocId[])
    .filter((target) => target !== state.playerBloc)
    .map((target) => ({
      target,
      name: BLOC_BY_ID[target].name,
      relation: state.diplomacy.relations[target] ?? 0,
      envoys: state.diplomacy.envoys[target] ?? 0,
      offers: state.diplomacy.offers.filter((offer) => offer.to === target),
    }))
}

/** One joint relief initiative per 30-day period, backed by a standing pact. */
export const SUMMIT_COST = 6
export function summitStatus(game: GameState) {
  const period = Math.floor((game.operational.day - 1) / 30)
  const key = 'summit-' + period
  let reason = ''
  if (game.mode === 'observer' || game.phase !== 'orders' || !game.live)
    reason = 'No command authority.'
  else if (game.flags[key])
    reason =
      (period + 1) * 30 < game.operational.maxDays
        ? `Available again on day ${(period + 1) * 30 + 1}.`
        : 'Final summit held.'
  else if (!Object.keys(game.diplomacy.pacts).some((id) => hasAnyPactWith(game, id as BlocId)))
    reason = 'Secure a pact first.'
  else if (game.blocs[game.playerBloc].political < SUMMIT_COST)
    reason = 'Insufficient political capital.'
  return { key, reason }
}

export function holdSummit(game: GameState): GameState {
  const { key, reason } = summitStatus(game)
  if (reason) throw new Error(reason)
  const next = cloneState(game)
  next.flags[key] = true
  next.blocs[game.playerBloc].political -= SUMMIT_COST
  next.clock.escalation = Math.max(0, next.clock.escalation - 12)
  next.clock.warExhaustion = Math.max(0, next.clock.warExhaustion - 5)
  next.log.push({
    turn: game.turn,
    kind: 'diplomacy',
    bloc: game.playerBloc,
    message: 'Relief summit held. Escalation fell by up to 12 and exhaustion by up to 5.',
  })
  return next
}
