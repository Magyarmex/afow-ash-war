import type {
  DiplomacyState,
  GameState,
  OperationalBattle,
  OperationalUnit,
  RegionState,
  SaveEnvelope,
} from './types'
import { CIVILIZATION_EPILOGUES, civilizationOutcome } from './collapse'
import { GAME_VERSION } from './state'
import { EVENT_BY_ID } from '../data/events'
import { REGION_BY_ID } from '../data/regions'
import { TECH_BY_ID } from '../data/techs'
import { createOperationalState } from './operationalState'
import { createDiplomacyState } from './nations'

export const SAVE_FORMAT = 'afow-save'
export const SAVE_VERSION = 2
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
      'civilResearchProgress',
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
  if (!isNullableString(value.currentCivilResearch)) return false
  if (
    value.currentCivilResearch !== null &&
    !(value.currentCivilResearch as string in TECH_BY_ID)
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

function isOperationalUnit(value: unknown): value is OperationalUnit {
  if (!isRecord(value)) return false
  if (!isString(value.id) || !isString(value.name) || !isString(value.shortName)) return false
  if (!['atlantic', 'union', 'shanghai'].includes(value.bloc as string)) return false
  if (!isString(value.regionId) || !(value.regionId in REGION_BY_ID)) return false
  if (!hasNumbers(value, ['strength', 'organization', 'supply', 'daysToMove'])) return false
  if (!['balanced', 'defensive', 'aggressive'].includes(value.stance as string)) return false
  if (value.order !== null) {
    if (!isRecord(value.order)) return false
    if (!['move', 'attack', 'defend'].includes(value.order.kind as string)) return false
    if (!isString(value.order.targetRegionId)) return false
    if (
      !Array.isArray(value.order.path) ||
      !value.order.path.every((regionId) => isString(regionId) && regionId in REGION_BY_ID)
    ) {
      return false
    }
  }
  if (!isNullableString(value.engagedBattleId)) return false
  return true
}

function isOperationalBattle(value: unknown): value is OperationalBattle {
  if (!isRecord(value)) return false
  if (!isString(value.id) || !isString(value.regionId) || !(value.regionId in REGION_BY_ID)) {
    return false
  }
  if (!['atlantic', 'union', 'shanghai'].includes(value.attackerBloc as string)) return false
  if (!['atlantic', 'union', 'shanghai', 'neutral'].includes(value.defenderBloc as string)) {
    return false
  }
  if (!Array.isArray(value.attackerUnits) || !value.attackerUnits.every(isString)) return false
  if (!Array.isArray(value.defenderUnits) || !value.defenderUnits.every(isString)) return false
  if (value.commitment!==undefined && (!isString(value.commitment) || !['push','supply','evacuate'].includes(value.commitment)))return false
  if (!hasNumbers(value, ['progress', 'days', 'lastDelta'])) return false
  return (
    (value.progress as number) >= 0 &&
    (value.progress as number) <= 100 &&
    (value.days as number) >= 0
  )
}

function isOperationalState(
  value: unknown,
): value is { day: number; maxDays: number; paused: boolean; speed: number } {
  if (!isRecord(value)) return false
  if (!hasNumbers(value, ['day', 'maxDays'])) return false
  if ((value.day as number) < 1 || (value.maxDays as number) < 1) return false
  if (typeof value.paused !== 'boolean') return false
  return [0.25, 0.5, 1, 2, 4].includes(value.speed as number)
}

function isPact(value: unknown): boolean {
  if (!isRecord(value)) return false
  if (
    !hasNumbers(value, ['nonAggressionUntil', 'ceasefireUntil', 'tradeUntil'])
  ) {
    return false
  }
  return typeof value.alliance === 'boolean'
}

function isDiplomacyState(value: unknown): value is DiplomacyState {
  if (!isRecord(value)) return false
  if (!isRecord(value.relations) || !isRecord(value.envoys) || !isRecord(value.pacts)) {
    return false
  }
  for (const blocId of ['atlantic', 'union', 'shanghai', 'neutral']) {
    const relation = value.relations[blocId]
    const envoys = value.envoys[blocId]
    if (!isNumber(relation) || relation < 0 || relation > 100) return false
    if (!isNumber(envoys) || envoys < 0 || envoys > 3) return false
    if (!isPact(value.pacts[blocId])) return false
  }
  if (!isNumber(value.envoyPool) || value.envoyPool < 0 || value.envoyPool > 3) return false
  if (!Array.isArray(value.offers)) return false
  for (const offer of value.offers) {
    if (!isRecord(offer)) return false
    if (!isString(offer.id) || !isString(offer.from) || !isString(offer.to)) return false
    if (!['non-aggression', 'ceasefire', 'trade', 'alliance'].includes(offer.kind as string)) {
      return false
    }
    if (!['pending', 'accepted', 'rejected', 'withdrawn'].includes(offer.status as string)) {
      return false
    }
    if (!hasNumbers(offer, ['createdDay', 'responseDay'])) return false
    if (!isString(offer.note)) return false
  }
  return true
}

function isGameState(value: unknown): value is GameState {
  if (!isRecord(value)) return false
  if (!isNumber(value.version) || value.version !== GAME_VERSION) return false
  if (!isString(value.seed) || !isNumber(value.rngState)) return false
  if (!isNumber(value.turn) || !isNumber(value.maxTurns)) return false
  if (typeof value.live !== 'boolean') return false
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

  const operational = value.operational
  if (!isOperationalState(operational)) return false
  if (
    (operational.day as number) > (operational.maxDays as number) ||
    (operational.maxDays as number) !== (value.maxTurns as number) * 7
  ) {
    return false
  }
  if (!isRecord(value.units)) return false
  for (const [unitId, unit] of Object.entries(value.units)) {
    if (!isOperationalUnit(unit) || unit.id !== unitId) return false
  }
  if (!isRecord(value.battles)) return false
  for (const [battleId, battle] of Object.entries(value.battles)) {
    if (!isOperationalBattle(battle) || battle.id !== battleId) return false
  }
  if (!isDiplomacyState(value.diplomacy)) return false
  if (!Array.isArray(value.fieldedDesigns) || !value.fieldedDesigns.every(isString)) {
    return false
  }

  if (value.designHistory !== undefined &&
    (!Array.isArray(value.designHistory) || !value.designHistory.every(d =>
      isRecord(d) && isString(d.id) && isString(d.name) && isString(d.modules)))) return false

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

/**
 * M11 and earlier saves predate the operational clock. They are upgraded to
 * the live campaign, keeping their turn, ownership, economy, research, and
 * events. Units are initialized from the current map after validation.
 */
function migrateV1State(state: Record<string, unknown>): void {
  state.version = GAME_VERSION
  state.live = true
  const maxTurns = isNumber(state.maxTurns) ? state.maxTurns : 30
  const turn = isNumber(state.turn) ? state.turn : 1
  if (!isRecord(state.operational)) {
    state.operational = {
      day: Math.min(maxTurns * 7, Math.max(1, (turn - 1) * 7 + 1)),
      maxDays: maxTurns * 7,
      paused: true,
      speed: 1,
    }
  }
  if (!isRecord(state.units)) state.units = {}
  if (!isRecord(state.battles)) state.battles = {}
  if (!isRecord(state.diplomacy)) {
    const playerBloc = state.playerBloc
    if (playerBloc === 'atlantic' || playerBloc === 'union' || playerBloc === 'shanghai') {
      state.diplomacy = createDiplomacyState(playerBloc)
    }
  }
  if (!Array.isArray(state.fieldedDesigns)) state.fieldedDesigns = []
  if (isRecord(state.blocs)) {
    for (const bloc of Object.values(state.blocs)) {
      if (!isRecord(bloc)) continue
      if (bloc.currentCivilResearch === undefined) bloc.currentCivilResearch = null
      if (bloc.civilResearchProgress === undefined) bloc.civilResearchProgress = 0
    }
  }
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
  if (parsed.version !== 1 && parsed.version !== SAVE_VERSION) {
    throw new Error(`Unsupported save version: ${String(parsed.version)}`)
  }
  if (!isRecord(parsed.state)) throw new Error('Save file has no state')
  const legacyVersion = parsed.version === 1
  if (legacyVersion) migrateV1State(parsed.state)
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
  if (legacyVersion) {
    const operational = createOperationalState(state, { day: state.operational.day })
    state.operational = operational.operational
    state.units = operational.units
    state.battles = operational.battles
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
