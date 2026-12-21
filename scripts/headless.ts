import { EVENT_BY_ID } from '../src/data'
import {
  applyEventChoice,
  availableTechs,
  createGame,
  endTurn,
  hashSeed,
  runLiveAiCampaign,
  startResearch,
} from '../src/engine'
import type { GameMode, GameState, PlayableBlocId } from '../src/engine'

function arg(name: string, fallback: string): string {
  const prefix = `--${name}=`
  const found = process.argv.find((value) => value.startsWith(prefix))
  return found ? found.slice(prefix.length) : fallback
}

function assertFiniteNumbers(value: unknown, path = 'state'): void {
  if (typeof value === 'number') {
    if (!Number.isFinite(value)) {
      throw new Error(`Non-finite number at ${path}: ${String(value)}`)
    }
    return
  }
  if (Array.isArray(value)) {
    value.forEach((item, index) => assertFiniteNumbers(item, `${path}[${index}]`))
    return
  }
  if (typeof value === 'object' && value !== null) {
    for (const [key, child] of Object.entries(value)) {
      assertFiniteNumbers(child, `${path}.${key}`)
    }
  }
}

function run(seed: string, turns: number, bloc: PlayableBlocId, mode: GameMode): GameState {
  let state = createGame({ seed, playerBloc: bloc, mode, maxTurns: turns })
  let endTurns = 0
  let guard = 0

  while (state.phase !== 'ended' && endTurns < turns && guard < 2000) {
    guard++

    if (state.phase === 'event') {
      const eventId = state.events.pending[0]
      if (!eventId) throw new Error('Pending event without an id')
      const event = EVENT_BY_ID[eventId]
      if (!event) throw new Error(`Missing event ${eventId}`)
      const choice = event.choices[0]
      if (!choice) throw new Error(`Event ${eventId} has no choices`)
      state = applyEventChoice(state, eventId, choice.id)
      continue
    }

    if (!state.blocs[state.playerBloc].currentResearch) {
      const available = availableTechs(state, state.playerBloc)
      const tech = available[0]
      if (tech) state = startResearch(state, tech.id)
    }

    state = endTurn(state)
    endTurns++
  }

  if (guard >= 2000) {
    throw new Error('Headless loop exceeded its safety guard')
  }

  return state
}

try {
  const seed = arg('seed', 'AFOW-HEADLESS')
  const turns = Number.parseInt(arg('turns', '30'), 10)
  const bloc = arg('bloc', 'atlantic') as PlayableBlocId
  const mode = arg('mode', 'alternate') as GameMode
  const live = process.argv.includes('--live')

  if (!Number.isInteger(turns) || turns < 1 || turns > 60) {
    throw new Error('--turns must be an integer between 1 and 60')
  }

  const state = live ? runLiveAiCampaign(seed, bloc, turns * 7) : run(seed, turns, bloc, mode)
  assertFiniteNumbers(state)

  if (state.phase !== 'ended' || !state.ending) {
    throw new Error('The headless simulation did not reach an ending')
  }

  const player = state.blocs[state.playerBloc]
  const digest = hashSeed(JSON.stringify(state)).toString(16).padStart(8, '0')

  console.log('AFOW headless simulation')
  console.log(`Seed: ${seed}`)
  console.log(`Bloc: ${bloc}`)
  console.log(`Mode: ${live ? 'observer (live operational clock)' : mode}`)
  console.log(`Turns requested: ${turns}`)
  console.log(`Final turn: ${state.turn}`)
  if (live) {
    console.log(`Final day: ${state.operational.day} / ${state.operational.maxDays}`)
    console.log(`Active units: ${Object.values(state.units).filter((unit) => unit.strength > 0).length}`)
    console.log(`Fielded designs: ${state.fieldedDesigns.length}`)
  }
  console.log(`Phase: ${state.phase}`)
  console.log(`Ending: ${state.ending.title} (${state.ending.id})`)
  console.log(`Military victory: ${state.ending.militaryVictory}%`)
  console.log(`Civilization survival: ${state.ending.civilizationSurvival}%`)
  console.log(`Doomsday: ${state.clock.doomsday} minutes`)
  console.log(`Escalation: ${state.clock.escalation}%`)
  console.log(`Industry: ${player.industry}`)
  console.log(`Research: ${player.research}`)
  console.log(`Political: ${player.political}`)
  console.log(`Technologies: ${player.researched.length}`)
  console.log(`Events seen: ${state.events.seen.length}`)
  console.log(`Log entries: ${state.log.length}`)
  console.log(`State fingerprint: ${digest}`)
} catch (error) {
  console.error(error instanceof Error ? error.message : String(error))
  process.exit(1)
}
