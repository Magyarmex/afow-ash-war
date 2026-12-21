import type {
  BlocId,
  EconomyAllocation,
  EconomyReport,
  GameState,
} from './types'
import { clamp, cloneState } from './state'

const ALLOCATION_KEYS = [
  'conventional',
  'strategic',
  'infrastructure',
  'civilDefense',
  'research',
] as const

export function validateAllocation(allocation: EconomyAllocation): string[] {
  const errors: string[] = []
  let sum = 0

  for (const key of ALLOCATION_KEYS) {
    const value = allocation[key]
    if (!Number.isFinite(value)) {
      errors.push(`${key} must be a finite number`)
      continue
    }
    if (value < 0 || value > 100) {
      errors.push(`${key} must be between 0 and 100`)
    }
    sum += value
  }

  if (sum !== 100) {
    errors.push(`Allocation must sum to 100; received ${sum}`)
  }

  return errors
}

export function calculateEconomy(state: GameState, blocId: BlocId): EconomyReport {
  const bloc = state.blocs[blocId]
  const ownedRegions = Object.values(state.regions).filter((region) => region.owner === blocId)
  // Regional stability matters only once a region is in real trouble. Above
  // 40 it has no effect, so normal campaigns keep their established economy.
  const stabilityFactor = (stability: number): number =>
    stability >= 40 ? 1 : 0.5 + 0.5 * (Math.max(0, stability) / 40)
  const industrialBase = ownedRegions.reduce(
    (sum, region) => sum + region.industry * stabilityFactor(region.stability),
    0,
  )
  const researchBase = ownedRegions.reduce(
    (sum, region) => sum + region.research * stabilityFactor(region.stability),
    0,
  )

  const industryIncome = Math.max(0, Math.floor(industrialBase * 0.04 + bloc.industryBonus))
  const researchIncome = Math.max(
    0,
    Math.floor(
      researchBase * 0.02 +
        bloc.researchBonus +
        industryIncome * (bloc.allocation.research / 100) * 0.5,
    ),
  )
  const politicalIncome = Math.max(
    0,
    Math.floor(bloc.stability / 30 + state.indicators.government / 60),
  )

  const gain = (share: number, multiplier: number): number => {
    if (share <= 0 || industryIncome <= 0) return 0
    return Math.floor(industryIncome * (share / 100) * multiplier)
  }

  const conventionalGain = gain(bloc.allocation.conventional, 0.3)
  const strategicGain = gain(bloc.allocation.strategic, 0.3)
  const civilDefenseGain = gain(bloc.allocation.civilDefense, 0.3)
  const infrastructureGain = gain(bloc.allocation.infrastructure, 0.2)

  return {
    blocId,
    industryIncome,
    researchIncome,
    politicalIncome,
    industryTotal: bloc.industry + industryIncome,
    researchTotal: bloc.research + researchIncome,
    conventionalGain,
    strategicGain,
    defenseGain: civilDefenseGain,
    infrastructureGain,
    civilDefenseGain,
  }
}

/**
 * Apply one turn of production in place. Callers that need purity should use
 * applyEconomy; the turn loop already owns a cloned state.
 */
export function applyEconomyInPlace(state: GameState): EconomyReport[] {
  const reports = Object.values(state.blocs).map((bloc) => calculateEconomy(state, bloc.id))

  for (const report of reports) {
    const bloc = state.blocs[report.blocId]
    bloc.industry += report.industryIncome
    bloc.research += report.researchIncome
    bloc.political += report.politicalIncome
    bloc.conventional += report.conventionalGain
    bloc.strategic += report.strategicGain
    bloc.defense += report.defenseGain
    bloc.stability = Math.round(
      clamp(bloc.stability + Math.floor(report.civilDefenseGain / 2), 0, 100),
    )
    state.indicators.electricity = Math.round(
      clamp(state.indicators.electricity + report.infrastructureGain, 0, 100),
    )
    state.indicators.trade = Math.round(
      clamp(state.indicators.trade + report.infrastructureGain, 0, 100),
    )
  }

  const playerReport = reports.find((report) => report.blocId === state.playerBloc)
  if (playerReport) {
    state.log.push({
      turn: state.turn,
      kind: 'economy',
      message: `Economy: +${playerReport.industryIncome} industry, +${playerReport.researchIncome} research, +${playerReport.politicalIncome} political.`,
    })
  }

  return reports
}

export function applyEconomy(state: GameState): GameState {
  const next = cloneState(state)
  applyEconomyInPlace(next)
  return next
}

export function setPlayerAllocation(
  state: GameState,
  allocation: EconomyAllocation,
): GameState {
  if (state.mode === 'observer') {
    throw new Error('Observer mode leaves economic decisions to the AI')
  }
  if (state.phase !== 'orders') {
    throw new Error('Allocation can only change during the orders phase')
  }
  const errors = validateAllocation(allocation)
  if (errors.length > 0) {
    throw new Error(`Invalid allocation: ${errors.join('; ')}`)
  }

  const next = cloneState(state)
  next.blocs[next.playerBloc].allocation = { ...allocation }
  return next
}
