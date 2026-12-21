import { MAX_ORDERS_PER_TURN } from '../engine/orders'
import type { GameState } from '../engine/types'

export type TutorialCompletion = 'order' | 'research' | 'allocation' | 'turn' | 'none'
export type TutorialAction = 'research' | 'economy' | 'end-turn' | 'manual'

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
    body: 'Each region has an owner, terrain, garrison, industry, and strategic value. The map is now the war: formations, routes, and battles are visible. Select a formation, then choose a region.',
    targets: ['[data-tutorial="map"]'],
    completion: 'none',
    hint: 'The selected region begins on Northreach. Try another region from the index.',
  },
  {
    id: 'orders',
    title: 'Issue an order',
    body: 'Select a friendly formation, then click a region. A friendly region is a move; a rival region is an attack. The clock runs on its own, and Space pauses it. Regional orders such as fortify and industrial grant remain immediate.',
    targets: ['[data-tutorial="orders"]', '[data-tutorial="map"]'],
    completion: 'order',
    hint: 'Issue a move or attack order to continue. An engaged formation cannot be given a new order.',
  },
  {
    id: 'research',
    title: 'Start a research project',
    body: 'Research points accumulate every week. Military and civil projects now run in parallel, each in its own slot. Completed technologies permanently improve forces, industry, or survival.',
    targets: ['[data-tutorial="research-modal"]', '[data-tutorial="research"]'],
    completion: 'research',
    hint: 'Open the bureau and start a project. Completed technologies are filed in the Field Archive.',
    action: 'research',
    actionLabel: 'Open Research',
  },
  {
    id: 'economy',
    title: 'Set the industrial line',
    body: 'Each week, industrial capacity is split across conventional forces, strategic forces, infrastructure, civil defense, and research. The five shares must total 100 percent before the directive can be filed.',
    targets: ['[data-tutorial="economy-modal"]', '[data-tutorial="economy"]'],
    completion: 'allocation',
    hint: 'Adjust a share, keep the total at 100 percent, and file the directive. The default line is a valid choice if you prefer to skip this step.',
    action: 'economy',
    actionLabel: 'Open Economy',
  },
  {
    id: 'turn',
    title: 'Run the clock',
    body: 'Resuming the clock lets the AI blocs act, applies weekly production and research, and may draw an event. Events pause the campaign until you choose a response and read the outcome.',
    targets: ['[data-tutorial="end-turn"]', '[data-tutorial="event-modal"]'],
    completion: 'turn',
    hint: 'Resume the clock. If an event appears, choose an option, read the outcome, and continue.',
    action: 'end-turn',
    actionLabel: 'Resume clock',
  },
  {
    id: 'ending',
    title: 'Win the war. Save the world.',
    body: 'The ending report measures military position and civilization survival separately. A high military score does not guarantee a survivable peace. Strategic strikes move the Doomsday Clock toward midnight, and nuclear winter keeps draining food, medicine, and power.',
    targets: ['[data-tutorial="hud-clock"]'],
    completion: 'none',
    hint: 'Use the Field Manual for modes, shortcuts, and settings. The Field Archive explains the systems; the Laboratory builds fictional sandbox loadouts.',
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
      return (
        state.phase === 'ended' ||
        (state.turn > baseline.turn && state.phase === 'orders')
      )
    case 'none':
      return true
  }
}
