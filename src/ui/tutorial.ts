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
  ordersThisTurn: number
  researchId: string | null
  allocationKey: string
}

export const TUTORIAL_STEPS: TutorialStep[] = [
  {
    id: 'map',
    title: 'Read the map',
    body: 'Each region has an owner, terrain, garrison, industry, and strategic value. Click a region on the map or in the region index. The map header and the Dossier tab show what you are looking at.',
    targets: ['[data-tutorial="map"]'],
    completion: 'none',
    hint: 'The selected region begins on Northreach. Try another region from the index.',
  },
  {
    id: 'orders',
    title: 'Issue an order',
    body: 'Orders resolve immediately. You can issue up to two per turn. Each order costs political capital; strategic strikes also consume warheads. Only legal orders are shown, and Show all orders reveals the rest with the reason they are unavailable.',
    targets: ['[data-tutorial="orders"]', '[data-tutorial="orders-tab"]'],
    completion: 'order',
    hint: 'Issue any legal order to continue. Changed your mind? Use Undo last order before ending the turn.',
  },
  {
    id: 'research',
    title: 'Start a research project',
    body: 'Research points accumulate every turn. A current project turns those points into permanent improvements to forces, industry, or survival. You can run one project at a time.',
    targets: ['[data-tutorial="research-modal"]', '[data-tutorial="research"]'],
    completion: 'research',
    hint: 'Open the bureau and start a project. Completed technologies are filed in the Field Archive.',
    action: 'research',
    actionLabel: 'Open Research',
  },
  {
    id: 'economy',
    title: 'Set the industrial line',
    body: 'Each turn, industrial capacity is split across conventional forces, strategic forces, infrastructure, civil defense, and research. The five shares must total 100 percent before the directive can be filed.',
    targets: ['[data-tutorial="economy-modal"]', '[data-tutorial="economy"]'],
    completion: 'allocation',
    hint: 'Adjust a share, keep the total at 100 percent, and file the directive. The default line is a valid choice if you prefer to skip this step.',
    action: 'economy',
    actionLabel: 'Open Economy',
  },
  {
    id: 'turn',
    title: 'End the turn',
    body: 'Ending the turn lets the AI blocs act, applies production and research, advances the clock, and may draw an event. Events pause the campaign until you choose a response and read the outcome.',
    targets: ['[data-tutorial="end-turn"]', '[data-tutorial="event-modal"]'],
    completion: 'turn',
    hint: 'End the turn. If an event appears, choose an option, read the outcome, and continue.',
    action: 'end-turn',
    actionLabel: 'End turn',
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
    ordersThisTurn: state.ordersThisTurn,
    researchId: state.blocs[state.playerBloc].currentResearch,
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
      return (
        baseline.ordersThisTurn >= MAX_ORDERS_PER_TURN ||
        state.ordersThisTurn > baseline.ordersThisTurn
      )
    case 'research':
      return baseline.researchId !== null || player.currentResearch !== null
    case 'allocation':
      return allocationKey(state) !== baseline.allocationKey
    case 'turn':
      return (
        state.phase === 'ended' ||
        (state.turn > baseline.turn && state.phase === 'orders')
      )
    case 'none':
      return true
  }
}
