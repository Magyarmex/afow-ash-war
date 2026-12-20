import type { Ending, GameEndingId, GameState } from './types'
import { BLOCS } from '../data/blocs'
import { clamp, cloneState, computeCivilizationIndex, militaryPower } from './state'

const PLAYABLE_BLOCS = BLOCS.filter((bloc) => bloc.playable).map((bloc) => bloc.id)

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

  if (state.clock.doomsday <= 0) {
    id = 'midnight'
    title = 'Midnight'
    summary = 'The Doomsday Clock reached midnight. The war became the age of ashes.'
  } else if (militaryVictory >= 55 && civilizationSurvival < 40) {
    id = 'victory-in-the-ashes'
    title = 'Victory in the Ashes'
    summary = 'Your bloc stands alone over a broken world. The victory is real; so is the ruin.'
  } else if (militaryVictory >= 55) {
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

  return { id, title, militaryVictory, civilizationSurvival, summary }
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
