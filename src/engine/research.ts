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

const BRANCH_PRIORITY: Record<BlocId, TechBranch[]> = {
  atlantic: ['conventional', 'orbital', 'defense', 'strategic'],
  union: ['strategic', 'conventional', 'defense', 'orbital'],
  shanghai: ['orbital', 'conventional', 'defense', 'strategic'],
  neutral: ['defense', 'conventional', 'orbital', 'strategic'],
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
      tech.prerequisites.every((prerequisite) => researched.has(prerequisite)),
  ).sort((a, b) => a.tier - b.tier || a.id.localeCompare(b.id))
}

export function canResearch(
  state: GameState,
  techId: TechId,
  blocId: BlocId = state.playerBloc,
): boolean {
  if (state.mode === 'observer' || state.phase !== 'orders') return false
  const bloc = state.blocs[blocId]
  if (bloc.currentResearch !== null) return false
  const tech = TECH_BY_ID[techId]
  if (!tech) return false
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
  if (bloc.researched.includes(techId)) throw new Error(`${tech.name} is already researched`)
  if (bloc.currentResearch !== null) {
    throw new Error(`Research already in progress: ${bloc.currentResearch}`)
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
  next.blocs[next.playerBloc].currentResearch = techId
  next.blocs[next.playerBloc].researchProgress = 0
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
  const next = cloneState(state)
  const bloc = next.blocs[blocId]

  if (!bloc.currentResearch || amount <= 0) {
    return {
      state: next,
      result: {
        blocId,
        techId: null,
        completed: false,
        progress: bloc.researchProgress,
        spent: 0,
      },
    }
  }

  const tech = TECH_BY_ID[bloc.currentResearch]
  if (!tech) {
    bloc.currentResearch = null
    bloc.researchProgress = 0
    return {
      state: next,
      result: { blocId, techId: null, completed: false, progress: 0, spent: 0 },
    }
  }

  const remaining = Math.max(0, tech.cost - bloc.researchProgress)
  const spent = Math.min(amount, remaining)
  bloc.researchProgress += spent
  let completed = false

  if (bloc.researchProgress >= tech.cost) {
    completed = true
    if (!bloc.researched.includes(tech.id)) {
      bloc.researched.push(tech.id)
    }
    bloc.currentResearch = null
    bloc.researchProgress = 0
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
      progress: bloc.researchProgress,
      spent,
    },
  }
}

export function autoStartResearch(state: GameState, blocId: BlocId): GameState {
  const bloc = state.blocs[blocId]
  if (bloc.currentResearch !== null) return state

  const available = availableTechs(state, blocId)
  if (available.length === 0) return state

  const priority = BRANCH_PRIORITY[blocId]
  const sorted = [...available].sort((a, b) => {
    const branchDifference = priority.indexOf(a.branch) - priority.indexOf(b.branch)
    if (branchDifference !== 0) return branchDifference
    if (a.tier !== b.tier) return a.tier - b.tier
    return a.id.localeCompare(b.id)
  })
  const tech = sorted.find((candidate) => bloc.research >= researchStartupCost(candidate))
  if (!tech) return state

  const next = cloneState(state)
  next.blocs[blocId].currentResearch = tech.id
  next.blocs[blocId].researchProgress = 0
  next.blocs[blocId].research -= researchStartupCost(tech)
  return next
}
