import type { Ending, GameEndingId, GameState, PlayableBlocId } from './types'
import { BLOCS } from '../data/blocs'
import { clamp, cloneState, computeCivilizationIndex, militaryPower } from './state'
import { CIVILIZATION_EPILOGUES, civilizationOutcome } from './collapse'

const PLAYABLE_BLOCS = BLOCS.filter((bloc) => bloc.playable).map((bloc) => bloc.id)

/** A bloc that controls this many regions has won the conventional war outright. */
export const DECISIVE_REGION_COUNT = 30

/** A command without a territorial base cannot claim a victory ending. */
export const MIN_VICTORY_REGIONS = 8

export function dominantBloc(state: GameState): PlayableBlocId | null {
  for (const blocId of PLAYABLE_BLOCS) {
    const count = Object.values(state.regions).filter((region) => region.owner === blocId).length
    if (count >= DECISIVE_REGION_COUNT) return blocId as PlayableBlocId
  }
  return null
}

export function computeMilitaryVictory(state: GameState): number {
  const powers = PLAYABLE_BLOCS.map((blocId) => militaryPower(state, blocId))
  const total = powers.reduce((sum, power) => sum + power, 0)
  if (total <= 0) return 0
  return Math.round(clamp((militaryPower(state, state.playerBloc) / total) * 100, 0, 100))
}

export function computeEnding(state: GameState): Ending {
  const militaryVictory = computeMilitaryVictory(state)
  const civilizationSurvival = computeCivilizationIndex(state)

  let id: GameEndingId
  let title: string
  let summary: string
  const dominant = dominantBloc(state)
  const playerRegions = Object.values(state.regions).filter(
    (region) => region.owner === state.playerBloc,
  ).length

  if (state.clock.doomsday <= 0) {
    id = 'midnight'
    title = 'Midnight'
    summary = 'The Doomsday Clock reached midnight. The war became the age of ashes.'
  } else if (dominant !== null && dominant !== state.playerBloc) {
    id = 'strategic-defeat'
    title = 'Strategic Defeat'
    summary = 'A rival bloc controls the map. Your command remains, but the conventional war is lost.'
  } else if (playerRegions === 0) {
    id = 'strategic-defeat'
    title = 'Strategic Defeat'
    summary = 'Your command has lost its territorial base. Stockpiles and surviving forces cannot turn a map without ground into a victory.'
  } else if (militaryVictory >= 55 && playerRegions >= MIN_VICTORY_REGIONS && civilizationSurvival < 40) {
    id = 'victory-in-the-ashes'
    title = 'Victory in the Ashes'
    summary = 'Your bloc stands alone over a broken world. The victory is real; so is the ruin.'
  } else if (militaryVictory >= 55 && playerRegions >= MIN_VICTORY_REGIONS) {
    id = 'cost-of-victory'
    title = 'The Cost of Victory'
    summary = 'Your bloc prevailed, but the victory was bought with a measurable loss of civilization.'
  } else if (civilizationSurvival >= 65) {
    id = 'peace-worth-keeping'
    title = 'A Peace Worth Keeping'
    summary = 'The war ended without a decisive victory. The blocs preserved enough of their societies to live with the result.'
  } else {
    id = 'fragile-continuation'
    title = 'Fragile Continuation'
    summary = 'No bloc won, and the peace is thinner than it looks. The indicators show how much was lost.'
  }

  // Midnight is a civilizational outcome as well as a clock reading.
  const outcome = id === 'midnight' ? 'collapsed' : civilizationOutcome(civilizationSurvival)

  return {
    id,
    title,
    militaryVictory,
    civilizationSurvival,
    civilizationOutcome: outcome,
    epilogue: CIVILIZATION_EPILOGUES[outcome],
    summary,
  }
}

export function finalizeGameInPlace(state: GameState): GameState {
  if (state.phase === 'ended' && state.ending) return state

  const ending = computeEnding(state)
  state.ending = ending
  state.phase = 'ended'
  state.events.pending = []
  state.log.push({
    turn: state.turn,
    kind: 'ending',
    message: `Ending: ${ending.title} (military ${ending.militaryVictory}%, civilization ${ending.civilizationSurvival}%).`,
  })
  return state
}

export function finalizeGame(state: GameState): GameState {
  return finalizeGameInPlace(cloneState(state))
}
