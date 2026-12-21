import type {
  BlocDelta,
  BlocId,
  EventDefinition,
  EventEffects,
  EventTrigger,
  GameState,
  Indicators,
  RegionEffect,
} from './types'
import { EVENTS, EVENT_BY_ID } from '../data/events'
import { clamp, cloneState, MAX_DOOMSDAY } from './state'
import { pickOne } from './rng'
import { finalizeGameInPlace } from './ending'
import { addAlignmentInPlace, emptyAlignments } from './diplomacy'

function applyBlocDelta(state: GameState, blocId: BlocId, delta: BlocDelta): void {
  const bloc = state.blocs[blocId]

  if (delta.industry !== undefined) bloc.industry = Math.max(0, bloc.industry + delta.industry)
  if (delta.research !== undefined) bloc.research = Math.max(0, bloc.research + delta.research)
  if (delta.political !== undefined) bloc.political = Math.max(0, bloc.political + delta.political)
  if (delta.conventional !== undefined) {
    bloc.conventional = Math.max(0, bloc.conventional + delta.conventional)
  }
  if (delta.strategic !== undefined) {
    bloc.strategic = Math.max(0, bloc.strategic + delta.strategic)
  }
  if (delta.defense !== undefined) bloc.defense = Math.max(0, bloc.defense + delta.defense)
  if (delta.orbital !== undefined) bloc.orbital = Math.max(0, bloc.orbital + delta.orbital)
  if (delta.stability !== undefined) {
    bloc.stability = Math.round(clamp(bloc.stability + delta.stability, 0, 100))
  }
  if (delta.industryBonus !== undefined) {
    bloc.industryBonus = Math.max(0, bloc.industryBonus + delta.industryBonus)
  }
  if (delta.researchBonus !== undefined) {
    bloc.researchBonus = Math.max(0, bloc.researchBonus + delta.researchBonus)
  }
}

function applyGlobalDelta(
  state: GameState,
  delta: NonNullable<EventEffects['global']>,
): void {
  if (delta.doomsday !== undefined) {
    state.clock.doomsday = Math.round(clamp(state.clock.doomsday + delta.doomsday, 0, MAX_DOOMSDAY))
  }
  if (delta.escalation !== undefined) {
    state.clock.escalation = Math.round(clamp(state.clock.escalation + delta.escalation, 0, 100))
  }
  if (delta.warExhaustion !== undefined) {
    state.clock.warExhaustion = Math.round(
      clamp(state.clock.warExhaustion + delta.warExhaustion, 0, 100),
    )
  }
  if (delta.peaceBattalion !== undefined) {
    state.clock.peaceBattalion = Math.round(
      clamp(state.clock.peaceBattalion + delta.peaceBattalion, 0, 100),
    )
  }
  if (delta.indicators) {
    for (const [key, value] of Object.entries(delta.indicators)) {
      if (value === undefined) continue
      const indicator = key as keyof Indicators
      state.indicators[indicator] = Math.round(
        clamp(state.indicators[indicator] + value, 0, 100),
      )
    }
  }
}

function applyRegionEffect(state: GameState, effect: RegionEffect): void {
  const region = state.regions[effect.regionId]
  if (!region) return

  if (effect.stability !== undefined) {
    region.stability = Math.round(clamp(region.stability + effect.stability, 0, 100))
  }
  if (effect.infrastructure !== undefined) {
    region.infrastructure = Math.round(
      clamp(region.infrastructure + effect.infrastructure, 0, 100),
    )
  }
  if (effect.food !== undefined) {
    region.food = Math.round(clamp(region.food + effect.food, 0, 100))
  }
  if (effect.alignment !== undefined) {
    addAlignmentInPlace(state, effect.regionId, state.playerBloc, effect.alignment)
  }
  if (effect.garrison !== undefined) {
    region.garrison = Math.max(0, region.garrison + effect.garrison)
  }
  if (effect.fortification !== undefined) {
    region.fortification = Math.max(0, region.fortification + effect.fortification)
  }
  if (effect.owner !== undefined) {
    region.owner = effect.owner
    region.alignments = emptyAlignments()
  }
}

function triggerMatches(state: GameState, trigger: EventTrigger): boolean {
  const player = state.blocs[state.playerBloc]

  if (trigger.turn !== undefined && state.turn !== trigger.turn) return false
  if (trigger.minTurn !== undefined && state.turn < trigger.minTurn) return false
  if (trigger.maxTurn !== undefined && state.turn > trigger.maxTurn) return false
  if (trigger.bloc !== undefined && state.playerBloc !== trigger.bloc) return false

  if (trigger.minDoomsday !== undefined && state.clock.doomsday < trigger.minDoomsday) return false
  if (trigger.maxDoomsday !== undefined && state.clock.doomsday > trigger.maxDoomsday) return false
  if (trigger.minEscalation !== undefined && state.clock.escalation < trigger.minEscalation) {
    return false
  }
  if (trigger.maxEscalation !== undefined && state.clock.escalation > trigger.maxEscalation) {
    return false
  }
  if (trigger.minWarExhaustion !== undefined && state.clock.warExhaustion < trigger.minWarExhaustion) {
    return false
  }
  if (trigger.maxWarExhaustion !== undefined && state.clock.warExhaustion > trigger.maxWarExhaustion) {
    return false
  }
  if (trigger.minStability !== undefined && player.stability < trigger.minStability) return false
  if (trigger.maxStability !== undefined && player.stability > trigger.maxStability) return false

  if (trigger.requiresTech !== undefined && !player.researched.includes(trigger.requiresTech)) {
    return false
  }
  if (trigger.requiresFlag !== undefined && state.flags[trigger.requiresFlag] !== true) {
    return false
  }
  if (trigger.requiresOwner !== undefined) {
    const region = state.regions[trigger.requiresOwner.regionId]
    if (!region || region.owner !== trigger.requiresOwner.owner) return false
  }
  if (trigger.requiresAnyNeutral !== undefined) {
    const anyNeutral = trigger.requiresAnyNeutral.some(
      (regionId) => state.regions[regionId]?.owner === 'neutral',
    )
    if (!anyNeutral) return false
  }

  return true
}

export function eligibleEvents(state: GameState): EventDefinition[] {
  return EVENTS.filter((event) => {
    if (state.events.pending.includes(event.id)) return false
    if (!event.repeatable && state.events.seen.includes(event.id)) return false
    return triggerMatches(state, event.trigger)
  })
}

export interface EventSelection {
  state: GameState
  event: EventDefinition | null
}

export function selectEvent(state: GameState): EventSelection {
  if (state.phase !== 'orders') {
    return { state, event: null }
  }

  const eligible = eligibleEvents(state)
  if (eligible.length === 0) {
    return { state, event: null }
  }

  // The Historical Campaign follows the archive's scripted event order.
  if (state.mode === 'historical') {
    const event = eligible[0]
    if (!event) return { state, event: null }
    const next = cloneState(state)
    next.events.pending = [event.id]
    next.phase = 'event'
    return { state: next, event }
  }

  const pool: string[] = []
  for (const event of eligible) {
    const weight = Math.max(1, Math.round(event.weight))
    for (let i = 0; i < weight; i++) {
      pool.push(event.id)
    }
  }

  const step = pickOne(state.rngState, pool)
  const event = EVENT_BY_ID[step.value]
  if (!event) {
    return { state, event: null }
  }

  const next = cloneState(state)
  next.rngState = step.state
  next.events.pending = [event.id]
  next.phase = 'event'

  return { state: next, event }
}

/** Crisis orders always go through. Emergency levies cover missing reserves. */
export function emergencyLevy(state:GameState,effects:EventEffects) {
  if(!state.live)return 0
  const player=state.blocs[state.playerBloc]
  const missing=(['industry','research','political','conventional','strategic'] as const)
    .reduce((total,key)=>total+Math.max(0,-(effects.bloc?.[key]??0)-player[key]),0)
  return Math.ceil(missing/4)
}

export function applyEventChoice(
  state: GameState,
  eventId: string,
  choiceId: string,
): GameState {
  if (!state.events.pending.includes(eventId)) {
    throw new Error(`Event ${eventId} is not pending`)
  }

  const event = EVENT_BY_ID[eventId]
  if (!event) throw new Error(`Unknown event: ${eventId}`)
  const choice = event.choices.find((candidate) => candidate.id === choiceId)
  if (!choice) throw new Error(`Unknown choice ${choiceId} for event ${eventId}`)

  const next = cloneState(state)
  const effects: EventEffects = choice.effects

  if (effects.bloc) {
    applyBlocDelta(next, next.playerBloc, effects.bloc)
  }
  const levy=emergencyLevy(state,effects)
  if(levy)applyBlocDelta(next,next.playerBloc,{stability:-levy})
  if (effects.global) {
    applyGlobalDelta(next, effects.global)
  }
  for (const regionEffect of effects.regions ?? []) {
    applyRegionEffect(next, regionEffect)
  }
  for (const flag of effects.flags ?? []) {
    next.flags[flag] = true
  }

  if (!next.events.seen.includes(eventId)) {
    next.events.seen.push(eventId)
  }
  next.events.pending = next.events.pending.filter((id) => id !== eventId)
  next.events.history.push({ turn: next.turn, eventId, choiceId })
  next.log.push({
    turn: next.turn,
    kind: 'event',
    message: `${event.title} · ${choice.label}.`+(levy?' Emergency levy cost '+levy+' stability.':''),
  })
  next.phase = 'orders'

  if (next.clock.doomsday <= 0) {
    finalizeGameInPlace(next)
  }

  return next
}
