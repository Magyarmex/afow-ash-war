/**
 * AFOW: The Ash War — core simulation types.
 *
 * Everything in GameState is JSON-serializable. No React, no DOM, no
 * functions. The UI reads and writes state through the engine.
 */

export type BlocId = 'atlantic' | 'union' | 'shanghai' | 'neutral'
export type PlayableBlocId = 'atlantic' | 'union' | 'shanghai'
export type RegionId = string
export type TechId = string
export type EventId = string
export type CodexId = string

export type GameMode = 'historical' | 'alternate' | 'sandbox' | 'observer'
export type GamePhase = 'orders' | 'event' | 'ended'

export type OperationalOrderKind = 'move' | 'attack' | 'defend'
export type OperationalSpeed = 0.25 | 0.5 | 1 | 2 | 4

export interface OperationalOrder {
  kind: OperationalOrderKind
  targetRegionId: RegionId
  /** Remaining regions to traverse, starting with the next region. */
  path: RegionId[]
}

export interface OperationalUnit {
  id: string
  name: string
  shortName: string
  bloc: PlayableBlocId
  regionId: RegionId
  strength: number
  organization: number
  supply: number
  stance: 'balanced' | 'defensive' | 'aggressive'
  order: OperationalOrder | null
  daysToMove: number
  engagedBattleId: string | null
}

export interface OperationalBattle {
  commitment?: 'push' | 'supply' | 'evacuate'
  id: string
  regionId: RegionId
  attackerBloc: PlayableBlocId
  defenderBloc: BlocId
  attackerUnits: string[]
  defenderUnits: string[]
  /** Attacker's hold on the region, 0–100. */
  progress: number
  days: number
  lastDelta: number
}

export interface OperationalClock {
  day: number
  maxDays: number
  paused: boolean
  speed: OperationalSpeed
}

/** Minimal shape shared by the campaign and the Live War prototype map. */
export interface OperationalMapState {
  owners: Record<RegionId, BlocId>
  units: Record<string, OperationalUnit>
  battles: Record<string, OperationalBattle>
  playerBloc: PlayableBlocId
}

export type DiplomaticOfferKind =
  | 'non-aggression'
  | 'ceasefire'
  | 'trade'
  | 'alliance'

export type DiplomaticOfferStatus = 'pending' | 'accepted' | 'rejected' | 'withdrawn'

export interface DiplomaticOffer {
  id: string
  from: PlayableBlocId
  to: BlocId
  kind: DiplomaticOfferKind
  status: DiplomaticOfferStatus
  createdDay: number
  responseDay: number
  note: string
}

export interface DiplomaticPact {
  nonAggressionUntil: number
  ceasefireUntil: number
  tradeUntil: number
  alliance: boolean
}

export interface DiplomacyState {
  /** Player's relations with each bloc, 0–100. */
  relations: Record<BlocId, number>
  /** Envoys currently assigned to each bloc. */
  envoys: Record<BlocId, number>
  /** Envoys not currently assigned. */
  envoyPool: number
  offers: DiplomaticOffer[]
  pacts: Record<BlocId, DiplomaticPact>
}

export type OrderType =
  | 'fortify'
  | 'industrial-grant'
  | 'civil-defense'
  | 'garrison'
  | 'deploy'
  | 'assault'
  | 'strategic-strike'
  | 'diplomatic-overture'

export type GameEndingId =
  | 'peace-worth-keeping'
  | 'cost-of-victory'
  | 'victory-in-the-ashes'
  | 'midnight'
  | 'fragile-continuation'
  | 'strategic-defeat'

export type TechBranch = 'conventional' | 'strategic' | 'orbital' | 'defense'

export type RegionGroup =
  | 'north-america'
  | 'south-america'
  | 'europe'
  | 'middle-east'
  | 'africa'
  | 'eurasia'
  | 'south-asia'
  | 'east-asia'
  | 'oceania'

export type Terrain = 'plains' | 'coastal' | 'mountain' | 'desert' | 'arctic' | 'urban'

export type AlignmentMap = Record<PlayableBlocId, number>
export type CivilizationOutcome = 'resilient' | 'fractured' | 'collapsed'

export type LabSlotId = 'frame' | 'seeker' | 'effector' | 'veil' | 'protocol'

export interface LabStats {
  reach: number
  subtlety: number
  resilience: number
  restraint: number
}

export interface LabOption {
  id: string
  name: string
  description: string
  visual: string
  stats: LabStats
}

export interface LabSlot {
  id: LabSlotId
  name: string
  description: string
  options: LabOption[]
}

export interface LabProject {
  id: string
  name: string
  note: string
  slots: Record<LabSlotId, string>
  preset?: boolean
}

export type CodexClassification = 'Historical' | 'Historically inspired' | 'Original AFOW'
export type CodexCategory = 'technology' | 'event' | 'bloc' | 'region' | 'concept' | 'system'
export type CodexSection =
  | 'Nations and Alliances'
  | 'Conventional Warfare'
  | 'Nuclear Programs'
  | 'Orbital Warfare'
  | 'Biological and Chemical Lore'
  | 'Strategic and Civil Defense'
  | 'The Seven Months'
  | 'The Age of Ashes'
export type EventCategory =
  | 'crisis'
  | 'domestic'
  | 'diplomatic'
  | 'technological'
  | 'military'
  | 'environmental'

export interface Indicators {
  electricity: number
  food: number
  medical: number
  trade: number
  government: number
  orbital: number
}

export interface ClockState {
  /** Minutes to midnight. 0 means midnight. */
  doomsday: number
  /** 0–100. Strategic pressure and the perceived risk of escalation. */
  escalation: number
  /** 0–100. Global war weariness. */
  warExhaustion: number
  /** 0–100. Influence of the fictional Peace Battalion. */
  peaceBattalion: number
}

export interface BlocDefinition {
  id: BlocId
  name: string
  shortName: string
  playable: boolean
  color: string
  doctrine: string
  startingIndustry: number
  startingResearch: number
  startingPolitical: number
  startingStability: number
  startingConventional: number
  startingStrategic: number
  startingDefense: number
  startingOrbital: number
  description: string
  codexId: CodexId
}

export interface EconomyAllocation {
  /** All five shares are percentages of industrial capacity and must sum to 100. */
  conventional: number
  strategic: number
  infrastructure: number
  civilDefense: number
  research: number
}

export interface BlocState {
  id: BlocId
  industry: number
  research: number
  political: number
  stability: number
  conventional: number
  strategic: number
  defense: number
  orbital: number
  industryBonus: number
  researchBonus: number
  currentResearch: TechId | null
  researchProgress: number
  /** Second, parallel research slot for civil projects. */
  currentCivilResearch: TechId | null
  civilResearchProgress: number
  researched: TechId[]
  allocation: EconomyAllocation
}

export interface RegionDefinition {
  id: RegionId
  name: string
  group: RegionGroup
  owner: BlocId
  population: number
  industry: number
  research: number
  food: number
  stability: number
  infrastructure: number
  strategicValue: number
  terrain: Terrain
  adjacent: RegionId[]
  description: string
}

export interface RegionState extends RegionDefinition {
  garrison: number
  fortification: number
  /** Per-bloc influence in a neutral region. An owner is decided when a bloc reaches the alignment threshold. */
  alignments: AlignmentMap
}

export interface TechEffect {
  conventional?: number
  strategic?: number
  defense?: number
  orbital?: number
  industryBonus?: number
  researchBonus?: number
  stability?: number
  doomsday?: number
  escalation?: number
  warExhaustion?: number
  peaceBattalion?: number
  indicators?: Partial<Indicators>
}

export interface TechDefinition {
  id: TechId
  name: string
  branch: TechBranch
  tier: 1 | 2 | 3 | 4
  cost: number
  prerequisites: TechId[]
  description: string
  effect: TechEffect
  codexId: CodexId
  classification: CodexClassification
}

export interface EventTrigger {
  turn?: number
  minTurn?: number
  maxTurn?: number
  bloc?: PlayableBlocId
  minDoomsday?: number
  maxDoomsday?: number
  minEscalation?: number
  maxEscalation?: number
  minWarExhaustion?: number
  maxWarExhaustion?: number
  minStability?: number
  maxStability?: number
  requiresTech?: TechId
  requiresFlag?: string
  requiresOwner?: { regionId: RegionId; owner: BlocId }
  /** At least one of these regions must still be neutral. */
  requiresAnyNeutral?: RegionId[]
}

export interface BlocDelta {
  industry?: number
  research?: number
  political?: number
  stability?: number
  conventional?: number
  strategic?: number
  defense?: number
  orbital?: number
  industryBonus?: number
  researchBonus?: number
}

export interface GlobalDelta {
  doomsday?: number
  escalation?: number
  warExhaustion?: number
  peaceBattalion?: number
  indicators?: Partial<Indicators>
}

export interface RegionEffect {
  regionId: RegionId
  stability?: number
  infrastructure?: number
  food?: number
  owner?: BlocId
  alignment?: number
  garrison?: number
  fortification?: number
}

export interface EventEffects {
  bloc?: BlocDelta
  global?: GlobalDelta
  regions?: RegionEffect[]
  flags?: string[]
}

export interface EventChoice {
  id: string
  label: string
  description: string
  effects: EventEffects
  resultText: string
}

export interface EventDefinition {
  id: EventId
  title: string
  category: EventCategory
  trigger: EventTrigger
  body: string
  choices: EventChoice[]
  codexId: CodexId
  weight: number
  repeatable?: boolean
}

export interface EventHistoryEntry {
  turn: number
  eventId: EventId
  choiceId: string
}

export interface LogEntry {
  turn: number
  kind:
    | 'system'
    | 'economy'
    | 'research'
    | 'event'
    | 'clock'
    | 'ending'
    | 'order'
    | 'combat'
    | 'diplomacy'
    | 'operational'
  bloc?: BlocId
  message: string
}

export interface OrderDefinition {
  id: OrderType
  name: string
  description: string
  effect: string
  /** Political capital spent when the order is issued. */
  cost: number
  /** Strategic warheads consumed by the order, when applicable. */
  warheads?: number
  /** Industrial reserve consumed by the order, when applicable. */
  industry?: number
  target: 'owned' | 'neutral' | 'rival'
}

export interface OrderCheck {
  ok: boolean
  reason?: string
}

export interface Ending {
  id: GameEndingId
  title: string
  /** 0–100. The player's relative military position. */
  militaryVictory: number
  /** 0–100. The average of the six civilization indicators. */
  civilizationSurvival: number
  civilizationOutcome: CivilizationOutcome
  epilogue: string
  summary: string
}

export interface CodexEntry {
  id: CodexId
  title: string
  category: CodexCategory
  section: CodexSection
  classification: CodexClassification
  summary: string
  body: string
  tags: string[]
  related: CodexId[]
}

export interface GameState {
  version: number
  seed: string
  rngState: number
  turn: number
  maxTurns: number
  /** New M12 campaigns run on the operational clock. Legacy/test saves can run the old turn loop. */
  live: boolean
  phase: GamePhase
  mode: GameMode
  playerBloc: PlayableBlocId
  blocs: Record<BlocId, BlocState>
  regions: Record<RegionId, RegionState>
  clock: ClockState
  indicators: Indicators
  events: {
    seen: EventId[]
    pending: EventId[]
    history: EventHistoryEntry[]
  }
  log: LogEntry[]
  ending: Ending | null
  flags: Record<string, boolean>
  sandbox: SandboxOverrides | null
  labProject: string | null
  operational: OperationalClock
  units: Record<string, OperationalUnit>
  battles: Record<string, OperationalBattle>
  diplomacy: DiplomacyState
  /** Laboratory design IDs that have been fielded in this campaign. */
  fieldedDesigns: string[]
  designHistory?: { id: string; name: string; modules: string }[]
  /** Player orders issued in the current turn. Reset by endTurn. */
  ordersThisTurn: number
}

export interface CreateGameOptions {
  seed?: string
  playerBloc?: PlayableBlocId
  mode?: GameMode
  maxTurns?: number
  sandbox?: SandboxOverrides
  labProject?: string
  /** Start the campaign on the operational clock. */
  live?: boolean
}

export interface SandboxOverrides {
  industry?: number
  research?: number
  political?: number
  stability?: number
  conventional?: number
  strategic?: number
  defense?: number
  orbital?: number
  doomsday?: number
}

export interface SaveEnvelope {
  format: 'afow-save'
  version: number
  savedAt: string
  state: GameState
}

export interface EconomyReport {
  blocId: BlocId
  industryIncome: number
  researchIncome: number
  politicalIncome: number
  industryTotal: number
  researchTotal: number
  conventionalGain: number
  strategicGain: number
  defenseGain: number
  infrastructureGain: number
  civilDefenseGain: number
}

export interface ResearchResult {
  blocId: BlocId
  techId: TechId | null
  completed: boolean
  progress: number
  spent: number
}

export interface ContentCounts {
  blocs: number
  playableBlocs: number
  regions: number
  techs: number
  events: number
  codexEntries: number
  codexSections: number
  codexWords: number
}

export interface ContentValidationResult {
  ok: boolean
  errors: string[]
  counts: ContentCounts
}
