import type {
  BlocId,
  GameState,
  Indicators,
  ResearchResult,
  TechBranch,
  TechDefinition,
  TechId,
} from './types'
import { BLOC_BY_ID } from '../data/blocs'
import { TECH_BY_ID, TECHS } from '../data/techs'
import { clamp, cloneState, MAX_DOOMSDAY } from './state'

export type ResearchSlot = 'military' | 'civil'

const BRANCH_PRIORITY: Record<BlocId, TechBranch[]> = {
  atlantic: ['conventional', 'orbital', 'defense', 'strategic'],
  union: ['strategic', 'conventional', 'defense', 'orbital'],
  shanghai: ['orbital', 'conventional', 'defense', 'strategic'],
  neutral: ['defense', 'conventional', 'orbital', 'strategic'],
}

/** Defense research is the civil side of the tree; the other three branches are military. */
export function researchSlotForTech(tech: TechDefinition): ResearchSlot {
  return tech.branch === 'defense' ? 'civil' : 'military'
}

/** The research reserve needed to open a project. */
export function researchStartupCost(tech: TechDefinition): number {
  return Math.max(1, Math.ceil(tech.cost * 0.25))
}

export function availableTechs(state: GameState, blocId: BlocId): TechDefinition[] {
  const bloc = state.blocs[blocId]
  const researched = new Set(bloc.researched)

  return TECHS.filter(
    (tech) =>
      !researched.has(tech.id) &&
      tech.id !== bloc.currentResearch &&
      tech.id !== bloc.currentCivilResearch &&
      tech.prerequisites.every((prerequisite) => researched.has(prerequisite)),
  ).sort((a, b) => {
    const slotDifference =
      (researchSlotForTech(a) === 'military' ? 0 : 1) -
      (researchSlotForTech(b) === 'military' ? 0 : 1)
    return slotDifference || a.tier - b.tier || a.id.localeCompare(b.id)
  })
}

function slotProject(bloc: GameState['blocs'][BlocId], slot: ResearchSlot): TechId | null {
  return slot === 'civil' ? bloc.currentCivilResearch : bloc.currentResearch
}

function slotProgress(bloc: GameState['blocs'][BlocId], slot: ResearchSlot): number {
  return slot === 'civil' ? bloc.civilResearchProgress : bloc.researchProgress
}

function setSlotProject(
  bloc: GameState['blocs'][BlocId],
  slot: ResearchSlot,
  techId: TechId | null,
  progress: number,
): void {
  if (slot === 'civil') {
    bloc.currentCivilResearch = techId
    bloc.civilResearchProgress = progress
  } else {
    bloc.currentResearch = techId
    bloc.researchProgress = progress
  }
}

export function canResearch(
  state: GameState,
  techId: TechId,
  blocId: BlocId = state.playerBloc,
): boolean {
  if (state.mode === 'observer' || state.phase !== 'orders') return false
  const bloc = state.blocs[blocId]
  const tech = TECH_BY_ID[techId]
  if (!tech) return false
  const slot = researchSlotForTech(tech)
  if (slotProject(bloc, slot) !== null) return false
  if (bloc.researched.includes(tech.id)) return false
  if (!tech.prerequisites.every((prerequisite) => bloc.researched.includes(prerequisite))) {
    return false
  }
  return bloc.research >= researchStartupCost(tech)
}

export function startResearch(state: GameState, techId: TechId): GameState {
  if (state.mode === 'observer') {
    throw new Error('Observer mode leaves research decisions to the AI')
  }
  if (state.phase !== 'orders') {
    throw new Error('Research can only start during the orders phase')
  }
  const bloc = state.blocs[state.playerBloc]
  const tech = TECH_BY_ID[techId]

  if (!tech) throw new Error(`Unknown technology: ${techId}`)
  const slot = researchSlotForTech(tech)
  if (bloc.researched.includes(techId)) throw new Error(`${tech.name} is already researched`)
  if (slotProject(bloc, slot) !== null) {
    throw new Error(
      `${slot === 'civil' ? 'Civil' : 'Military'} research is already in progress: ${slotProject(bloc, slot)}`,
    )
  }
  if (!tech.prerequisites.every((prerequisite) => bloc.researched.includes(prerequisite))) {
    throw new Error(`Missing prerequisites for ${tech.name}`)
  }
  const startupCost = researchStartupCost(tech)
  if (bloc.research < startupCost) {
    throw new Error(
      `Not enough research reserve for ${tech.name} (${startupCost} required).`,
    )
  }

  const next = cloneState(state)
  setSlotProject(next.blocs[next.playerBloc], slot, techId, 0)
  next.blocs[next.playerBloc].research -= startupCost
  return next
}

export function applyTechEffectInPlace(
  state: GameState,
  blocId: BlocId,
  tech: TechDefinition,
): void {
  const bloc = state.blocs[blocId]
  const effect = tech.effect

  if (effect.conventional !== undefined) {
    bloc.conventional = Math.max(0, bloc.conventional + effect.conventional)
  }
  if (effect.strategic !== undefined) {
    bloc.strategic = Math.max(0, bloc.strategic + effect.strategic)
  }
  if (effect.defense !== undefined) {
    bloc.defense = Math.max(0, bloc.defense + effect.defense)
  }
  if (effect.orbital !== undefined) {
    bloc.orbital = Math.max(0, bloc.orbital + effect.orbital)
  }
  if (effect.industryBonus !== undefined) {
    bloc.industryBonus = Math.max(0, bloc.industryBonus + effect.industryBonus)
  }
  if (effect.researchBonus !== undefined) {
    bloc.researchBonus = Math.max(0, bloc.researchBonus + effect.researchBonus)
  }
  if (effect.stability !== undefined) {
    bloc.stability = Math.round(clamp(bloc.stability + effect.stability, 0, 100))
  }
  if (effect.doomsday !== undefined) {
    state.clock.doomsday = Math.round(clamp(state.clock.doomsday + effect.doomsday, 0, MAX_DOOMSDAY))
  }
  if (effect.escalation !== undefined) {
    state.clock.escalation = Math.round(clamp(state.clock.escalation + effect.escalation, 0, 100))
  }
  if (effect.warExhaustion !== undefined) {
    state.clock.warExhaustion = Math.round(
      clamp(state.clock.warExhaustion + effect.warExhaustion, 0, 100),
    )
  }
  if (effect.peaceBattalion !== undefined) {
    state.clock.peaceBattalion = Math.round(
      clamp(state.clock.peaceBattalion + effect.peaceBattalion, 0, 100),
    )
  }
  if (effect.indicators) {
    for (const [key, value] of Object.entries(effect.indicators)) {
      if (value === undefined) continue
      const indicator = key as keyof Indicators
      state.indicators[indicator] = Math.round(
        clamp(state.indicators[indicator] + value, 0, 100),
      )
    }
  }
}

export interface ResearchAdvance {
  state: GameState
  result: ResearchResult
}

export function advanceResearch(
  state: GameState,
  blocId: BlocId,
  amount: number,
): ResearchAdvance {
  return advanceResearchSlot(state, blocId, 'military', amount)
}

export function advanceCivilResearch(
  state: GameState,
  blocId: BlocId,
  amount: number,
): ResearchAdvance {
  return advanceResearchSlot(state, blocId, 'civil', amount)
}

function advanceResearchSlot(
  state: GameState,
  blocId: BlocId,
  slot: ResearchSlot,
  amount: number,
): ResearchAdvance {
  const next = cloneState(state)
  const bloc = next.blocs[blocId]
  const projectId = slotProject(bloc, slot)

  if (!projectId || amount <= 0) {
    return {
      state: next,
      result: {
        blocId,
        techId: null,
        completed: false,
        progress: slotProgress(bloc, slot),
        spent: 0,
      },
    }
  }

  const tech = TECH_BY_ID[projectId]
  if (!tech) {
    setSlotProject(bloc, slot, null, 0)
    return {
      state: next,
      result: { blocId, techId: null, completed: false, progress: 0, spent: 0 },
    }
  }

  const progress = slotProgress(bloc, slot)
  const remaining = Math.max(0, tech.cost - progress)
  const spent = Math.min(amount, remaining)
  setSlotProject(bloc, slot, projectId, progress + spent)
  let completed = false

  if (progress + spent >= tech.cost) {
    completed = true
    if (!bloc.researched.includes(tech.id)) {
      bloc.researched.push(tech.id)
    }
    setSlotProject(bloc, slot, null, 0)
    applyTechEffectInPlace(next, blocId, tech)
    next.log.push({
      turn: next.turn,
      kind: 'research',
      bloc: blocId,
      message: `${BLOC_BY_ID[blocId].shortName} completed ${tech.name}.`,
    })
  }

  return {
    state: next,
    result: {
      blocId,
      techId: tech.id,
      completed,
      progress: completed ? 0 : progress + spent,
      spent,
    },
  }
}

export function autoStartResearch(state: GameState, blocId: BlocId): GameState {
  let next = state
  const priority = BRANCH_PRIORITY[blocId]

  for (const slot of ['military', 'civil'] as const) {
    const bloc = next.blocs[blocId]
    if (slotProject(bloc, slot) !== null) continue
    const available = availableTechs(next, blocId).filter(
      (candidate) => researchSlotForTech(candidate) === slot,
    )
    if (available.length === 0) continue
    const sorted = [...available].sort((a, b) => {
      const branchDifference = priority.indexOf(a.branch) - priority.indexOf(b.branch)
      if (branchDifference !== 0) return branchDifference
      if (a.tier !== b.tier) return a.tier - b.tier
      return a.id.localeCompare(b.id)
    })
    const tech = sorted.find((candidate) => bloc.research >= researchStartupCost(candidate))
    if (!tech) continue
    next = cloneState(next)
    setSlotProject(next.blocs[blocId], slot, tech.id, 0)
    next.blocs[blocId].research -= researchStartupCost(tech)
  }

  return next
}
