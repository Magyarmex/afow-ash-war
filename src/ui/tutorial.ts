import { MAX_ORDERS_PER_TURN } from '../engine/orders'
import type { GameState } from '../engine/types'

export type TutorialCompletion = 'envoy' | 'order' | 'research' | 'allocation' | 'turn' | 'none'
export type TutorialAction = 'diplomacy' | 'design' | 'research' | 'economy' | 'end-turn' | 'manual'

export interface TutorialStep {
  id: string
  title: string
  body: string
  targets: string[]
  completion: TutorialCompletion
  hint: string
  action?: TutorialAction
  actionLabel?: string
}

export interface TutorialBaseline {
  turn: number
  day: number
  ordersThisTurn: number
  researchId: string | null
  researchSignature: string
  orderSignature: string
  allocationKey: string
}

export const TUTORIAL_STEPS: TutorialStep[] = [
  {
    id: 'map',
    title: 'Read the map',
    body: 'This is practice. Your saved campaign stays safe. Formations lists your three armies. Drag to pan, scroll or pinch to zoom. Locate centers your selection. Expand opens a paused table where Plan draws arrows.',
    targets: ['[data-tutorial="map"]'],
    completion: 'none',
    hint: '',
  },
  {
    id: 'orders',
    title: 'Issue an order',
    body: 'The 2nd Army starts in Anatolia. Below the map, choose Levant as your destination. Compare your power with the defenders, then press Attack.',
    targets: ['[data-tutorial="orders"]', '[data-tutorial="map"]'],
    completion: 'order',
    hint: 'Confirm a route to move or attack. The clock stays paused.',
  },
  {
    id: 'research',
    title: 'Start a research project',
    body: 'Open Research and start one project. Civil and military teams work in parallel. You pay once, then both gain progress every week.',
    targets: ['[data-tutorial="research-modal"]', '[data-tutorial="research"]'],
    completion: 'research',
    hint: 'Start a project, then close the bureau.',
    action: 'research',
    actionLabel: 'Open Research',
  },
  {
    id: 'economy',
    title: 'Set the industrial line',
    body: 'Pick Innovation to speed up research or Protect civilians to invest in defense and infrastructure. Review the weekly output.',
    targets: ['[data-tutorial="economy-modal"]', '[data-tutorial="economy"]'],
    completion: 'allocation',
    hint: 'Select a plan and press File directive.',
    action: 'economy',
    actionLabel: 'Open Economy',
  },
  {
    id: 'envoy',
    title: 'Build a relationship',
    body: 'In Diplomacy, press + beside a nation. Each envoy raises relations daily. A pact unlocks relief summits, which slow the rush to midnight.',
    hint: 'Assign an envoy, then close Diplomacy.',
    targets: ['[data-tutorial="diplomacy"]'],
    completion: 'envoy',
    action: 'diplomacy',
    actionLabel: 'Open Diplomacy',
  },
  {
    id: 'design',
    title: 'Field a design',
    body: 'Explore the Design Bureau. Changing modules changes both cost and bonuses. Field a draft when you have enough industry and research, or save it for Sandbox.',
    hint: '',
    targets: ['[data-tutorial="design"]'],
    completion: 'none',
    action: 'design',
    actionLabel: 'Open Design Bureau',
  },
  {
    id: 'turn',
    title: 'Run the clock',
    body: 'Press +1 day to watch your formation advance, or Resume to let time run. Press P to pause. Next report skips quiet days. Select a front and use Battle orders to intervene once.',
    targets: ['[data-tutorial="end-turn"]', '[data-tutorial="event-modal"]'],
    completion: 'turn',
    hint: 'Advance at least one day.',
  },
  {
    id: 'ending',
    title: 'Win the war. Save the world.',
    body: 'Open Objectives for bonus missions and a forecast. Aim for 55% military power and at least 8 regions. Keep survival at 65% for a lasting peace.',
    targets: ['[data-tutorial="hud-clock"]'],
    completion: 'none',
    hint: '',
    action: 'manual',
    actionLabel: 'Open Field Manual',
  },
]

export function allocationKey(state: GameState): string {
  return JSON.stringify(state.blocs[state.playerBloc].allocation)
}

export function tutorialBaseline(state: GameState): TutorialBaseline {
  return {
    turn: state.turn,
    day: state.operational.day,
    ordersThisTurn: state.ordersThisTurn,
    researchId: state.blocs[state.playerBloc].currentResearch,
    researchSignature: `${state.blocs[state.playerBloc].currentResearch ?? ''}|${state.blocs[state.playerBloc].currentCivilResearch ?? ''}`,
    orderSignature: Object.values(state.units)
      .filter((unit) => unit.bloc === state.playerBloc && unit.order !== null)
      .map((unit) => `${unit.id}:${unit.order?.kind}:${unit.order?.targetRegionId}`)
      .sort()
      .join(','),
    allocationKey: allocationKey(state),
  }
}

export function tutorialStepComplete(
  step: TutorialStep,
  state: GameState,
  baseline: TutorialBaseline,
): boolean {
  const player = state.blocs[state.playerBloc]
  switch (step.completion) {
    case 'envoy':
      return Object.values(state.diplomacy.envoys).some((n) => n > 0)
    case 'order':
      if (state.live) {
        return (
          Object.values(state.units)
            .filter((unit) => unit.bloc === state.playerBloc && unit.order !== null)
            .map((unit) => `${unit.id}:${unit.order?.kind}:${unit.order?.targetRegionId}`)
            .sort()
            .join(',') !== baseline.orderSignature
        )
      }
      return (
        baseline.ordersThisTurn >= MAX_ORDERS_PER_TURN ||
        state.ordersThisTurn > baseline.ordersThisTurn
      )
    case 'research':
      if (state.live) {
        return (
          `${player.currentResearch ?? ''}|${player.currentCivilResearch ?? ''}` !==
          baseline.researchSignature
        )
      }
      return baseline.researchId !== null || player.currentResearch !== null
    case 'allocation':
      return allocationKey(state) !== baseline.allocationKey
    case 'turn':
      if (state.live) {
        return state.phase === 'ended' || state.operational.day > baseline.day
      }
      return state.phase === 'ended' || (state.turn > baseline.turn && state.phase === 'orders')
    case 'none':
      return true
  }
}
