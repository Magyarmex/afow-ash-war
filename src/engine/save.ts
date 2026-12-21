import type { GameState, RegionState, SaveEnvelope } from './types'
import { CIVILIZATION_EPILOGUES, civilizationOutcome } from './collapse'
import { GAME_VERSION } from './state'
import { EVENT_BY_ID } from '../data/events'
import { REGION_BY_ID } from '../data/regions'
import { TECH_BY_ID } from '../data/techs'

export const SAVE_FORMAT = 'afow-save'
export const SAVE_VERSION = 1
export const SAVE_KEY = 'afow:save'

export interface SaveStorage {
  getItem(key: string): string | null
  setItem(key: string, value: string): void
  removeItem(key: string): void
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function isNumber(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value)
}

function isString(value: unknown): value is string {
  return typeof value === 'string'
}

function isNullableString(value: unknown): value is string | null {
  return value === null || typeof value === 'string'
}

function hasNumbers(record: Record<string, unknown>, keys: string[]): boolean {
  return keys.every((key) => isNumber(record[key]))
}

function isAllocation(value: unknown): boolean {
  if (!isRecord(value)) return false
  const keys = ['conventional', 'strategic', 'infrastructure', 'civilDefense', 'research']
  let sum = 0
  for (const key of keys) {
    const share = value[key]
    if (!isNumber(share) || share < 0 || share > 100) return false
    sum += share
  }
  return sum === 100
}

function isSandboxOverrides(value: unknown): boolean {
  if (!isRecord(value)) return false
  return [
    'industry',
    'research',
    'political',
    'stability',
    'conventional',
    'strategic',
    'defense',
    'orbital',
    'doomsday',
  ].every((key) => value[key] === undefined || isNumber(value[key]))
}

function isBlocState(value: unknown): boolean {
  if (!isRecord(value)) return false
  if (!['atlantic', 'union', 'shanghai', 'neutral'].includes(value.id as string)) return false
  if (
    !hasNumbers(value, [
      'industry',
      'research',
      'political',
      'stability',
      'conventional',
      'strategic',
      'defense',
      'orbital',
      'industryBonus',
      'researchBonus',
      'researchProgress',
    ])
  ) {
    return false
  }
  if (!isNullableString(value.currentResearch)) return false
  if (
    value.currentResearch !== null &&
    !(value.currentResearch as string in TECH_BY_ID)
  ) {
    return false
  }
  if (!Array.isArray(value.researched) || !value.researched.every(isString)) return false
  if (!value.researched.every((techId) => techId in TECH_BY_ID)) return false
  if (new Set(value.researched).size !== value.researched.length) return false
  if (!isAllocation(value.allocation)) return false
  return true
}

function isRegionState(value: unknown): boolean {
  if (!isRecord(value)) return false
  if (!isString(value.id) || !isString(value.owner)) return false
  if (!(value.id in REGION_BY_ID)) return false
  if (!['atlantic', 'union', 'shanghai', 'neutral'].includes(value.owner)) return false
  if (!Array.isArray(value.adjacent) || !value.adjacent.every(isString)) return false
  if (!value.adjacent.every((regionId) => regionId in REGION_BY_ID)) return false
  if (
    !hasNumbers(value, [
      'population',
      'industry',
      'research',
      'food',
      'stability',
      'infrastructure',
      'strategicValue',
      'garrison',
      'fortification',
    ])
  ) {
    return false
  }
  if (isRecord(value.alignments)) {
    const alignments = value.alignments
    return ['atlantic', 'union', 'shanghai'].every((blocId) =>
      isNumber(alignments[blocId]) &&
      (alignments[blocId] as number) >= 0 &&
      (alignments[blocId] as number) <= 100,
    )
  }
  // M2 saves stored a single player-facing alignment value.
  return isNumber(value.alignment)
}

function isGameState(value: unknown): value is GameState {
  if (!isRecord(value)) return false
  if (!isNumber(value.version) || value.version !== GAME_VERSION) return false
  if (!isString(value.seed) || !isNumber(value.rngState)) return false
  if (!isNumber(value.turn) || !isNumber(value.maxTurns)) return false
  if (!['orders', 'event', 'ended'].includes(value.phase as string)) return false
  if (!['historical', 'alternate', 'sandbox', 'observer'].includes(value.mode as string)) {
    return false
  }
  if (!['atlantic', 'union', 'shanghai'].includes(value.playerBloc as string)) return false

  if (!isRecord(value.blocs)) return false
  for (const blocId of ['atlantic', 'union', 'shanghai', 'neutral']) {
    if (!isBlocState(value.blocs[blocId])) return false
    if ((value.blocs[blocId] as { id: string }).id !== blocId) return false
  }

  if (!isRecord(value.regions)) return false
  if (Object.keys(value.regions).length !== Object.keys(REGION_BY_ID).length) return false
  for (const [regionId, region] of Object.entries(value.regions)) {
    if (!(regionId in REGION_BY_ID)) return false
    if (!isRegionState(region)) return false
    if ((region as { id: string }).id !== regionId) return false
  }

  if (!isRecord(value.clock)) return false
  if (!hasNumbers(value.clock, ['doomsday', 'escalation', 'warExhaustion', 'peaceBattalion'])) {
    return false
  }
  if (
    (value.clock.doomsday as number) < 0 ||
    (value.clock.doomsday as number) > 60 ||
    (value.clock.escalation as number) < 0 ||
    (value.clock.escalation as number) > 100 ||
    (value.clock.warExhaustion as number) < 0 ||
    (value.clock.warExhaustion as number) > 100 ||
    (value.clock.peaceBattalion as number) < 0 ||
    (value.clock.peaceBattalion as number) > 100
  ) {
    return false
  }

  if (!isRecord(value.indicators)) return false
  if (
    !hasNumbers(value.indicators, [
      'electricity',
      'food',
      'medical',
      'trade',
      'government',
      'orbital',
    ])
  ) {
    return false
  }
  if (
    Object.values(value.indicators).some(
      (indicator) => !isNumber(indicator) || indicator < 0 || indicator > 100,
    )
  ) {
    return false
  }

  if (!isRecord(value.events)) return false
  if (!Array.isArray(value.events.seen) || !value.events.seen.every(isString)) return false
  if (!Array.isArray(value.events.pending) || !value.events.pending.every(isString)) return false
  if (!value.events.pending.every((eventId) => eventId in EVENT_BY_ID)) return false
  if (!value.events.seen.every((eventId) => eventId in EVENT_BY_ID)) return false
  if (!Array.isArray(value.events.history)) return false
  if (!Array.isArray(value.log)) return false
  if (value.phase === 'event' && value.events.pending.length !== 1) return false
  if (value.phase !== 'event' && value.events.pending.length !== 0) return false
  if (value.phase === 'ended') {
    if (!isRecord(value.ending)) return false
    if (
      ![
        'peace-worth-keeping',
        'cost-of-victory',
        'victory-in-the-ashes',
        'midnight',
        'fragile-continuation',
        'strategic-defeat',
      ].includes(value.ending.id as string)
    ) {
      return false
    }
    if (
      !hasNumbers(value.ending, ['militaryVictory', 'civilizationSurvival']) ||
      !isString(value.ending.title) ||
      !isString(value.ending.summary)
    ) {
      return false
    }
    if (
      value.ending.civilizationOutcome !== undefined &&
      !['resilient', 'fractured', 'collapsed'].includes(
        value.ending.civilizationOutcome as string,
      )
    ) {
      return false
    }
    if (value.ending.epilogue !== undefined && !isString(value.ending.epilogue)) {
      return false
    }
  } else if (value.ending !== null) {
    return false
  }
  if (!isRecord(value.flags)) return false
  if (!Object.values(value.flags).every((flag) => typeof flag === 'boolean')) return false
  if (
    value.sandbox !== undefined &&
    value.sandbox !== null &&
    !isSandboxOverrides(value.sandbox)
  ) {
    return false
  }
  if (
    value.labProject !== undefined &&
    value.labProject !== null &&
    !isString(value.labProject)
  ) {
    return false
  }
  if (
    value.ordersThisTurn !== undefined &&
    (!isNumber(value.ordersThisTurn) ||
      value.ordersThisTurn < 0 ||
      value.ordersThisTurn > 2)
  ) {
    return false
  }
  if (
    !isNumber(value.turn) ||
    value.turn < 1 ||
    !isNumber(value.maxTurns) ||
    value.maxTurns < 1 ||
    value.maxTurns > 60 ||
    value.turn > value.maxTurns
  ) {
    return false
  }

  return true
}

export function serializeSave(
  state: GameState,
  savedAt: string = new Date().toISOString(),
): string {
  const envelope: SaveEnvelope = {
    format: SAVE_FORMAT,
    version: SAVE_VERSION,
    savedAt,
    state,
  }
  return JSON.stringify(envelope)
}

export function deserializeSave(json: string): GameState {
  let parsed: unknown
  try {
    parsed = JSON.parse(json)
  } catch {
    throw new Error('Save file is not valid JSON')
  }

  if (!isRecord(parsed)) throw new Error('Save file must be a JSON object')
  if (parsed.format !== SAVE_FORMAT) throw new Error('Unsupported save format')
  if (parsed.version !== SAVE_VERSION) {
    throw new Error(`Unsupported save version: ${String(parsed.version)}`)
  }
  if (!isRecord(parsed.state)) throw new Error('Save file has no state')
  if (!isGameState(parsed.state)) {
    throw new Error('Save state is missing required fields or uses an unsupported game version')
  }

  const state = parsed.state as GameState & { ordersThisTurn?: number }
  // M1 saves predate the per-turn order counter. Treat them as a fresh turn.
  if (state.ordersThisTurn === undefined) state.ordersThisTurn = 0
  if (state.sandbox === undefined) state.sandbox = null
  if (state.labProject === undefined) state.labProject = null
  // M2 saves stored one player-facing alignment. M3 uses per-bloc influence.
  for (const region of Object.values(state.regions)) {
    const legacy = region as RegionState & { alignment?: number }
    if (!legacy.alignments) {
      legacy.alignments = { atlantic: 0, union: 0, shanghai: 0 }
      if (typeof legacy.alignment === 'number') {
        legacy.alignments[state.playerBloc] = Math.max(
          0,
          Math.min(100, Math.round(legacy.alignment)),
        )
      }
    }
    delete (legacy as unknown as { alignment?: number }).alignment
  }
  // M3 endings predate civilization outcomes and epilogues.
  if (state.ending) {
    if (!state.ending.civilizationOutcome) {
      state.ending.civilizationOutcome =
        state.ending.id === 'midnight'
          ? 'collapsed'
          : civilizationOutcome(state.ending.civilizationSurvival)
    }
    if (!state.ending.epilogue) {
      state.ending.epilogue = CIVILIZATION_EPILOGUES[state.ending.civilizationOutcome]
    }
  }
  return state
}

export function exportSave(state: GameState, savedAt?: string): string {
  return serializeSave(state, savedAt)
}

export function importSave(json: string): GameState {
  return deserializeSave(json)
}

export function saveToStorage(storage: SaveStorage, state: GameState): void {
  storage.setItem(SAVE_KEY, serializeSave(state))
}

export function loadFromStorage(storage: SaveStorage): GameState | null {
  const raw = storage.getItem(SAVE_KEY)
  if (raw === null) return null
  return deserializeSave(raw)
}

export function deleteSave(storage: SaveStorage): void {
  storage.removeItem(SAVE_KEY)
}

export function hasSave(storage: SaveStorage): boolean {
  return storage.getItem(SAVE_KEY) !== null
}
