import { REGION_BY_ID } from '../data/regions'
import { cloneState, computeCivilizationIndex } from './state'
import type { GameState } from './types'

interface Mission {
  id: string
  name: string
  task: string
  station: 'map' | 'research' | 'diplomacy' | 'design' | 'economy'
  resource: 'industry' | 'research' | 'political' | 'conventional'
  reward: number
  earliestDay?: number
  complete: (game: GameState) => boolean
}

export const MISSIONS: Mission[] = [
  {
    id: 'march',
    name: 'First deployment',
    task: 'Order a formation to move or attack.',
    station: 'map',
    resource: 'political',
    reward: 2,
    complete: (g) =>
      Object.values(g.units).some((u) => u.bloc === g.playerBloc && u.order !== null),
  },
  {
    id: 'research',
    name: 'Twin engines',
    task: 'Run a civil and a military project at the same time.',
    station: 'research',
    resource: 'industry',
    reward: 6,
    complete: (g) =>
      Boolean(g.blocs[g.playerBloc].currentCivilResearch && g.blocs[g.playerBloc].currentResearch),
  },
  {
    id: 'envoy',
    name: 'Back channels',
    task: 'Assign an envoy to another nation.',
    station: 'diplomacy',
    resource: 'research',
    reward: 3,
    complete: (g) => Object.values(g.diplomacy.envoys).some((n) => n > 0),
  },
  {
    id: 'design',
    name: 'Proving ground',
    task: 'Field a design in the Design Bureau.',
    station: 'design',
    resource: 'conventional',
    reward: 5,
    complete: (g) => g.fieldedDesigns.length > 0,
  },
  {
    id: 'front',
    name: 'New ground',
    task: 'Take a region that began under rival control.',
    station: 'map',
    resource: 'political',
    reward: 5,
    complete: (g) =>
      Object.values(g.regions).some(
        (r) =>
          r.owner === g.playerBloc &&
          REGION_BY_ID[r.id].owner !== 'neutral' &&
          REGION_BY_ID[r.id].owner !== g.playerBloc,
      ),
  },
  {
    id: 'accession',
    name: 'Common cause',
    task: 'Use diplomatic overtures to bring a neutral region into your bloc.',
    station: 'map',
    resource: 'industry',
    reward: 8,
    complete: (g) =>
      Object.values(g.regions).some(
        (r) => r.owner === g.playerBloc && REGION_BY_ID[r.id].owner === 'neutral',
      ),
  },
  {
    id: 'pact',
    name: 'The handshake',
    task: 'Secure an accepted offer through diplomacy.',
    station: 'diplomacy',
    resource: 'political',
    reward: 4,
    complete: (g) => g.diplomacy.offers.some((o) => o.status === 'accepted'),
  },
  ...[35, 105, 175].map(
    (day): Mission => ({
      earliestDay: day,
      id: 'lifeline-' + day,
      name: 'Lifeline · Day ' + day,
      task: 'Reach day ' + day + ' or later with at least 75% survival and 60 stability.',
      station: 'economy',
      resource: 'research',
      reward: 8,
      complete: (g) =>
        g.operational.day >= day &&
        computeCivilizationIndex(g) >= 75 &&
        g.blocs[g.playerBloc].stability >= 60,
    }),
  ),
]

export function campaignMissions(game: GameState) {
  // The final day resolves the ending before the player can collect a reward.
  return MISSIONS.filter((m) => (m.earliestDay ?? 1) < game.operational.maxDays)
}

export const missionDone = (game: GameState, mission: Mission) =>
  Boolean(game.flags['mission-' + mission.id])

/** Award on the action that earned it. Saves only need the existing flag dictionary. */
export function awardMissions(game: GameState): GameState {
  if (!game.live || game.mode === 'observer' || game.phase === 'ended') return game
  const earned = campaignMissions(game).filter((m) => !missionDone(game, m) && m.complete(game))
  if (!earned.length) return game
  const next = cloneState(game)
  for (const mission of earned) {
    next.flags['mission-' + mission.id] = true
    next.blocs[next.playerBloc][mission.resource] += mission.reward
    next.log.push({
      turn: game.turn,
      kind: 'system',
      bloc: game.playerBloc,
      message: `${mission.name} complete. +${mission.reward} ${mission.resource}.`,
    })
  }
  return next
}
