import type {
  BlocId,
  BlocState,
  CreateGameOptions,
  DiplomacyState,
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
import { createOperationalState } from './operationalState'

export const GAME_VERSION = 2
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
      currentCivilResearch: null,
      civilResearchProgress: 0,
      researched: [],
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
    live: options.live ?? false,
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
    operational: {
      day: 1,
      maxDays: maxTurns * 7,
      paused: true,
      speed: 1,
    },
    units: {},
    battles: {},
    diplomacy: createInitialDiplomacy(playerBloc),
    fieldedDesigns: [],
    ordersThisTurn: 0,
  }

  const operational = createOperationalState(state)
  state.operational = operational.operational
  state.units = operational.units
  state.battles = operational.battles

  if (sandbox) {
    const player = state.blocs[playerBloc]
    const normalized: SandboxOverrides = {}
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
      normalized[field] = player[field]
      reported.push(`${field}=${player[field]}`)
    }
    if (sandbox.doomsday !== undefined) {
      state.clock.doomsday = Math.round(clamp(sandbox.doomsday, 1, MAX_DOOMSDAY))
      normalized.doomsday = state.clock.doomsday
      reported.push(`doomsday=${state.clock.doomsday}`)
    }
    state.sandbox = normalized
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

function createInitialDiplomacy(playerBloc: PlayableBlocId): DiplomacyState {
  return {
    relations: {
      atlantic: playerBloc === 'atlantic' ? 100 : 32,
      union: playerBloc === 'union' ? 100 : 28,
      shanghai: playerBloc === 'shanghai' ? 100 : 30,
      neutral: 42,
    },
    envoys: { atlantic: 0, union: 0, shanghai: 0, neutral: 0 },
    envoyPool: 3,
    offers: [],
    pacts: {
      atlantic: { nonAggressionUntil: 0, ceasefireUntil: 0, tradeUntil: 0, alliance: false },
      union: { nonAggressionUntil: 0, ceasefireUntil: 0, tradeUntil: 0, alliance: false },
      shanghai: { nonAggressionUntil: 0, ceasefireUntil: 0, tradeUntil: 0, alliance: false },
      neutral: { nonAggressionUntil: 0, ceasefireUntil: 0, tradeUntil: 0, alliance: false },
    },
  }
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
  const territorialPower = ownedRegions.length * 4 + garrisons * 2 + fortifications
  const fieldPower = bloc.conventional + bloc.strategic + bloc.defense + bloc.orbital
  // Pools matter, but a command with no territory cannot turn stockpiles into
  // a victory. Capping field power by the territory that sustains it also
  // prevents a defensive stockpile from reading as strategic victory.
  return Math.round(territorialPower + Math.min(fieldPower, territorialPower * 2))
}
