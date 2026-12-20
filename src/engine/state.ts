import type {
  BlocId,
  BlocState,
  CreateGameOptions,
  EconomyAllocation,
  GameState,
  Indicators,
  PlayableBlocId,
  RegionState,
  SandboxOverrides,
} from './types'
import { BLOCS, BLOC_BY_ID } from '../data/blocs'
import { REGIONS } from '../data/regions'
import { hashSeed } from './rng'

export const GAME_VERSION = 1
export const DEFAULT_MAX_TURNS = 30
export const MAX_DOOMSDAY = 60

export const DEFAULT_ALLOCATION: EconomyAllocation = {
  conventional: 30,
  strategic: 15,
  infrastructure: 20,
  civilDefense: 15,
  research: 20,
}

export const INITIAL_INDICATORS: Indicators = {
  electricity: 80,
  food: 78,
  medical: 75,
  trade: 78,
  government: 72,
  orbital: 61,
}

export const INITIAL_CLOCK = {
  doomsday: 30,
  escalation: 35,
  warExhaustion: 20,
  peaceBattalion: 15,
}

export function clamp(value: number, min: number, max: number): number {
  if (!Number.isFinite(value)) return min
  return Math.min(max, Math.max(min, value))
}

export function cloneState(state: GameState): GameState {
  return JSON.parse(JSON.stringify(state)) as GameState
}

export function createGame(options: CreateGameOptions = {}): GameState {
  const playerBloc: PlayableBlocId = options.playerBloc ?? 'atlantic'
  const definition = BLOC_BY_ID[playerBloc]
  if (!definition || !definition.playable) {
    throw new Error(`Unknown playable bloc: ${String(playerBloc)}`)
  }

  const maxTurns = options.maxTurns ?? DEFAULT_MAX_TURNS
  if (!Number.isInteger(maxTurns) || maxTurns < 1 || maxTurns > 60) {
    throw new Error(`maxTurns must be an integer between 1 and 60; received ${maxTurns}`)
  }

  const mode = options.mode ?? 'alternate'
  if (!['historical', 'alternate', 'sandbox', 'observer'].includes(mode)) {
    throw new Error(`Unknown game mode: ${String(mode)}`)
  }

  const seed = options.seed ?? 'AFOW-1983'
  const sandbox: SandboxOverrides | null =
    mode === 'sandbox' ? { ...(options.sandbox ?? {}) } : null
  const blocs = {} as Record<BlocId, BlocState>
  for (const bloc of BLOCS) {
    blocs[bloc.id] = {
      id: bloc.id,
      industry: bloc.startingIndustry,
      research: bloc.startingResearch,
      political: bloc.startingPolitical,
      stability: bloc.startingStability,
      conventional: bloc.startingConventional,
      strategic: bloc.startingStrategic,
      defense: bloc.startingDefense,
      orbital: bloc.startingOrbital,
      industryBonus: 0,
      researchBonus: 0,
      currentResearch: null,
      researchProgress: 0,
      researched: [],
      relations: { atlantic: 0, union: 0, shanghai: 0, neutral: 0 },
      allocation: { ...DEFAULT_ALLOCATION },
    }
  }

  const regions = {} as Record<string, RegionState>
  for (const region of REGIONS) {
    regions[region.id] = {
      ...region,
      adjacent: [...region.adjacent],
      garrison: 1,
      fortification: 0,
      alignments: { atlantic: 0, union: 0, shanghai: 0 },
    }
  }

  const state: GameState = {
    version: GAME_VERSION,
    seed,
    rngState: hashSeed(seed),
    turn: 1,
    maxTurns,
    phase: 'orders',
    mode,
    playerBloc,
    blocs,
    regions,
    clock: { ...INITIAL_CLOCK },
    indicators: { ...INITIAL_INDICATORS },
    events: { seen: [], pending: [], history: [] },
    log: [
      {
        turn: 1,
        kind: 'system',
        message: `Operation initialized. Seed ${seed}. Player: ${definition.name}.`,
      },
    ],
    ending: null,
    flags: {},
    sandbox,
    labProject: mode === 'sandbox' ? options.labProject ?? null : null,
    ordersThisTurn: 0,
  }

  if (sandbox) {
    const player = state.blocs[playerBloc]
    const fields = [
      'industry',
      'research',
      'political',
      'stability',
      'conventional',
      'strategic',
      'defense',
      'orbital',
    ] as const
    const reported: string[] = []
    for (const field of fields) {
      const value = sandbox[field]
      if (value === undefined) continue
      const limit = field === 'stability' ? 100 : 999
      player[field] = Math.round(clamp(value, 0, limit))
      reported.push(`${field}=${player[field]}`)
    }
    if (sandbox.doomsday !== undefined) {
      state.clock.doomsday = Math.round(clamp(sandbox.doomsday, 0, 60))
      reported.push(`doomsday=${state.clock.doomsday}`)
    }
    state.flags.sandbox = true
    state.log.push({
      turn: 1,
      kind: 'system',
      message: reported.length
        ? `Sandbox overrides applied: ${reported.join(', ')}.`
        : 'Sandbox scenario started with no overrides.',
    })
    if (state.labProject) {
      state.log.push({
        turn: 1,
        kind: 'system',
        message: `Sandbox laboratory loadout: ${state.labProject}.`,
      })
    }
  }

  return state
}

export function computeCivilizationIndex(state: GameState): number {
  const total =
    state.indicators.electricity +
    state.indicators.food +
    state.indicators.medical +
    state.indicators.trade +
    state.indicators.government +
    state.indicators.orbital
  return Math.round(total / 6)
}

export function militaryPower(state: GameState, blocId: BlocId): number {
  const bloc = state.blocs[blocId]
  const ownedRegions = Object.values(state.regions).filter((region) => region.owner === blocId)
  const garrisons = ownedRegions.reduce((sum, region) => sum + region.garrison, 0)
  const fortifications = ownedRegions.reduce((sum, region) => sum + region.fortification, 0)
  return Math.round(
    bloc.conventional +
      bloc.strategic +
      bloc.defense +
      bloc.orbital +
      ownedRegions.length * 4 +
      garrisons * 2 +
      fortifications,
  )
}
