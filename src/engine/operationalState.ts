import type {
  GameState,
  OperationalBattle,
  OperationalClock,
  OperationalMapState,
  OperationalUnit,
  PlayableBlocId,
  RegionId,
} from './types'
import { REGIONS } from '../data/regions'

export const OPERATIONAL_BASE_MS = 3000
export const OPERATIONAL_SPEEDS = [0.25, 0.5, 1, 2, 4] as const

export interface FormationSeed {
  id: string
  name: string
  shortName: string
  bloc: PlayableBlocId
  regionId: RegionId
  strength: number
  organization: number
  supply: number
}

export const FORMATION_SEEDS: FormationSeed[] = [
  {
    id: 'atlantic-rhine',
    name: '3rd Army',
    shortName: '3A',
    bloc: 'atlantic',
    regionId: 'rhine',
    strength: 82,
    organization: 76,
    supply: 88,
  },
  {
    id: 'atlantic-scandinavia',
    name: '1st Army',
    shortName: '1A',
    bloc: 'atlantic',
    regionId: 'scandinavia',
    strength: 76,
    organization: 72,
    supply: 84,
  },
  {
    id: 'atlantic-anatolia',
    name: '2nd Army',
    shortName: '2A',
    bloc: 'atlantic',
    regionId: 'anatolia',
    strength: 70,
    organization: 68,
    supply: 78,
  },
  {
    id: 'union-danubia',
    name: '2nd Guards',
    shortName: '2G',
    bloc: 'union',
    regionId: 'danubia',
    strength: 80,
    organization: 74,
    supply: 86,
  },
  {
    id: 'union-baltic',
    name: '1st Shock',
    shortName: '1S',
    bloc: 'union',
    regionId: 'baltic',
    strength: 78,
    organization: 72,
    supply: 82,
  },
  {
    id: 'union-caucasus',
    name: '4th Army',
    shortName: '4A',
    bloc: 'union',
    regionId: 'caucasus',
    strength: 68,
    organization: 64,
    supply: 76,
  },
  {
    id: 'shanghai-far-east',
    name: 'Eastern Group',
    shortName: 'EG',
    bloc: 'shanghai',
    regionId: 'far-east',
    strength: 78,
    organization: 70,
    supply: 84,
  },
  {
    id: 'shanghai-yellow-river',
    name: 'Yangtze Group',
    shortName: 'YG',
    bloc: 'shanghai',
    regionId: 'yellow-river',
    strength: 72,
    organization: 68,
    supply: 80,
  },
  {
    id: 'shanghai-indus',
    name: 'Indus Group',
    shortName: 'IG',
    bloc: 'shanghai',
    regionId: 'indus',
    strength: 66,
    organization: 62,
    supply: 74,
  },
]

function fallbackRegion(state: GameState, bloc: PlayableBlocId): RegionId | null {
  return (
    Object.values(state.regions)
      .filter((region) => region.owner === bloc)
      .sort((a, b) => b.strategicValue - a.strategicValue || a.id.localeCompare(b.id))[0]?.id ??
    null
  )
}

export function createOperationalState(
  state: GameState,
  options: { day?: number } = {},
): {
  operational: OperationalClock
  units: Record<string, OperationalUnit>
  battles: Record<string, OperationalBattle>
} {
  const maxDays = state.maxTurns * 7
  const day = Math.max(1, Math.min(maxDays, options.day ?? 1))
  const units: Record<string, OperationalUnit> = {}

  for (const formation of FORMATION_SEEDS) {
    const preferred = state.regions[formation.regionId]
    const regionId =
      preferred?.owner === formation.bloc
        ? formation.regionId
        : fallbackRegion(state, formation.bloc)
    if (!regionId) continue
    units[formation.id] = {
      id: formation.id,
      name: formation.name,
      shortName: formation.shortName,
      bloc: formation.bloc,
      regionId,
      strength: formation.strength,
      organization: formation.organization,
      supply: formation.supply,
      stance: 'balanced',
      order: null,
      daysToMove: 0,
      engagedBattleId: null,
    }
  }

  return {
    operational: {
      day,
      maxDays,
      paused: state.mode !== 'observer',
      speed: 1,
    },
    units,
    battles: {},
  }
}

export function operationalMapState(state: GameState): OperationalMapState {
  const owners: Record<RegionId, GameState['regions'][RegionId]['owner']> = {}
  for (const region of Object.values(state.regions)) owners[region.id] = region.owner
  return {
    owners,
    units: state.units,
    battles: state.battles,
    playerBloc: state.playerBloc,
  }
}

export function regionOwner(state: GameState, regionId: RegionId): GameState['regions'][RegionId]['owner'] | undefined {
  return state.regions[regionId]?.owner
}

export function formationCount(bloc: PlayableBlocId): number {
  return FORMATION_SEEDS.filter((formation) => formation.bloc === bloc).length
}

export function allRegionIds(): RegionId[] {
  return REGIONS.map((region) => region.id)
}
