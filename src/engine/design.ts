import { LAB_SLOTS, designFieldBonus, designFieldCost } from '../data/lab'
import type { GameState, LabProject } from './types'
import { clamp, cloneState } from './state'

const moduleKey = (project: LabProject) => LAB_SLOTS.map((slot) => project.slots[slot.id]).join('/')

export function alreadyFieldedDesign(
  state: Pick<GameState, 'fieldedDesigns' | 'designHistory'>,
  project: LabProject,
) {
  return (
    state.fieldedDesigns.includes(project.id) ||
    Boolean(state.designHistory?.some((d) => d.modules === moduleKey(project)))
  )
}

/**
 * Field a laboratory draft as a permanent campaign design. Pure: the input
 * state is never mutated. Each design can be fielded once per campaign.
 */
export function fieldDesign(state: GameState, project: LabProject): GameState {
  if (state.mode === 'observer') {
    throw new Error('Observer mode leaves design decisions to the AI.')
  }
  if (state.phase !== 'orders') {
    throw new Error('Designs can only be fielded during the orders phase.')
  }
  if (alreadyFieldedDesign(state, project)) {
    throw new Error('That design has already been fielded.')
  }

  const cost = designFieldCost(project)
  const bloc = state.blocs[state.playerBloc]
  if (bloc.research < cost.research || bloc.industry < cost.industry) {
    throw new Error(
      `Not enough reserves to field this design (${cost.research} research and ${cost.industry} industry required).`,
    )
  }

  const bonus = designFieldBonus(project)
  const next = cloneState(state)
  const target = next.blocs[next.playerBloc]
  target.research -= cost.research
  target.industry -= cost.industry
  target.conventional += bonus.conventional
  target.strategic += bonus.strategic
  target.defense += bonus.defense
  target.stability = Math.round(clamp(target.stability + bonus.stability, 0, 100))
  next.fieldedDesigns.push(project.id)
  next.designHistory ??= []
  next.designHistory.push({
    id: project.id,
    name: project.name || 'Untitled project',
    modules: moduleKey(project),
  })
  next.log.push({
    turn: next.turn,
    kind: 'operational',
    message: `Design fielded: ${project.name || 'Untitled project'}.`,
  })
  return next
}
