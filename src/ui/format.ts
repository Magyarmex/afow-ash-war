import { BLOC_BY_ID } from '../data/blocs'
import { REGIONS, REGION_BY_ID } from '../data/regions'
import { MAX_DOOMSDAY } from '../engine/state'
import type {
  BlocId,
  EventEffects,
  RegionGroup,
  RegionId,
  SandboxOverrides,
} from '../engine/types'

const GROUP_CODES: Record<RegionGroup, string> = {
  'north-america': 'NA',
  'south-america': 'SA',
  europe: 'EU',
  'middle-east': 'ME',
  africa: 'AF',
  eurasia: 'EA',
  'south-asia': 'SAS',
  'east-asia': 'EAS',
  oceania: 'OC',
}

const GROUP_LABELS: Record<RegionGroup, string> = {
  'north-america': 'North America',
  'south-america': 'South America',
  europe: 'Europe',
  'middle-east': 'Middle East',
  africa: 'Africa',
  eurasia: 'Eurasia',
  'south-asia': 'South Asia',
  'east-asia': 'East Asia',
  oceania: 'Oceania',
}

export function regionCode(regionId: RegionId): string {
  const region = REGION_BY_ID[regionId]
  if (!region) return '—'
  const index = REGIONS.filter((candidate) => candidate.group === region.group).findIndex(
    (candidate) => candidate.id === regionId,
  )
  return `${GROUP_CODES[region.group]}-${String(index + 1).padStart(2, '0')}`
}

export function regionGroupLabel(group: RegionGroup): string {
  return GROUP_LABELS[group]
}

export function blocName(blocId: BlocId): string {
  return BLOC_BY_ID[blocId].name
}

export function blocShortName(blocId: BlocId): string {
  return BLOC_BY_ID[blocId].shortName
}

export function formatDoomsday(minutes: number): string {
  if (minutes <= 0) return '12:00'
  if (minutes >= MAX_DOOMSDAY) return '11:00'
  return `11:${String(60 - Math.round(minutes)).padStart(2, '0')}`
}

export function formatCountdown(minutes: number): string {
  if (minutes <= 0) return 'Midnight'
  return `T-minus ${Math.round(minutes)} min`
}

export function signed(value: number): string {
  return value > 0 ? `+${value}` : String(value)
}

export function stabilityLabel(value: number): string {
  if (value >= 70) return 'Stable'
  if (value >= 45) return 'Strained'
  if (value >= 20) return 'Fragile'
  return 'Collapsing'
}

export function ownerClass(owner: BlocId): string {
  return `owner-${owner}`
}

const SANDBOX_LABELS: Record<keyof SandboxOverrides, string> = {
  industry: 'Industry',
  research: 'Research',
  political: 'Political',
  stability: 'Stability',
  conventional: 'Conventional',
  strategic: 'Strategic',
  defense: 'Defense',
  orbital: 'Orbital',
  doomsday: 'Doomsday',
}

export function sandboxSummary(overrides: SandboxOverrides): string {
  const entries = Object.entries(overrides) as Array<[keyof SandboxOverrides, number]>
  if (entries.length === 0) return 'No overrides'
  return entries.map(([key, value]) => `${SANDBOX_LABELS[key]} ${value}`).join(' · ')
}

const EFFECT_LABELS = {
  industry: 'Industry',
  research: 'Research',
  political: 'Political',
  stability: 'Stability',
  conventional: 'Conventional',
  strategic: 'Warheads',
  defense: 'Defense',
  orbital: 'Orbital',
  industryBonus: 'Industry bonus',
  researchBonus: 'Research bonus',
} as const

const INDICATOR_LABELS = {
  electricity: 'Power',
  food: 'Food',
  medical: 'Medical',
  trade: 'Trade',
  government: 'Governance',
  orbital: 'Orbital',
} as const

/**
 * Turn an event's abstract effects into a compact preview. The engine still
 * owns every number; this only makes the tradeoff legible before a choice.
 */
export function describeEventEffects(effects: EventEffects): string[] {
  const lines: string[] = []

  if (effects.bloc) {
    for (const [key, value] of Object.entries(effects.bloc)) {
      if (typeof value !== 'number' || value === 0) continue
      const label = EFFECT_LABELS[key as keyof typeof EFFECT_LABELS] ?? key
      lines.push(`${label} ${signed(value)}`)
    }
  }

  if (effects.global) {
    for (const key of ['doomsday', 'escalation', 'warExhaustion', 'peaceBattalion'] as const) {
      const value = effects.global[key]
      if (typeof value !== 'number' || value === 0) continue
      const label =
        key === 'doomsday'
          ? 'Minutes to midnight'
          : key === 'warExhaustion'
            ? 'War exhaustion'
            : key === 'peaceBattalion'
              ? 'Peace Battalion'
              : 'Escalation'
      lines.push(`${label} ${signed(value)}`)
    }
    for (const [key, value] of Object.entries(effects.global.indicators ?? {})) {
      if (typeof value !== 'number' || value === 0) continue
      const label = INDICATOR_LABELS[key as keyof typeof INDICATOR_LABELS] ?? key
      lines.push(`${label} ${signed(value)}`)
    }
  }

  for (const regionEffect of effects.regions ?? []) {
    const regionName = REGION_BY_ID[regionEffect.regionId]?.name ?? regionEffect.regionId
    if (regionEffect.owner !== undefined) {
      lines.push(`${regionName} → ${blocName(regionEffect.owner)}`)
    }
    for (const key of [
      'stability',
      'infrastructure',
      'food',
      'alignment',
      'garrison',
      'fortification',
    ] as const) {
      const value = regionEffect[key]
      if (typeof value !== 'number' || value === 0) continue
      const label =
        key === 'alignment'
          ? 'alignment'
          : key === 'infrastructure'
            ? 'infrastructure'
            : key
      lines.push(`${regionName} ${label} ${signed(value)}`)
    }
  }

  if ((effects.flags?.length ?? 0) > 0) {
    lines.push('Unlocks a future file')
  }

  return [...new Set(lines)]
}
