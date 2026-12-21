import type { GameState, OperationalBattle, PlayableBlocId } from './types'
import { clamp, cloneState } from './state'
import { tickOperationalDay } from './operational'
import { awardMissions } from './missions'

export const DOCTRINES: Record<PlayableBlocId, string> = {
  atlantic: 'Air bridge · Supply runs cost 16 industry instead of 24.',
  union: 'Deep reserves · A push costs 3 conventional reserves instead of 5.',
  shanghai: 'Civil network · Evacuations cost 12 industry instead of 20.',
}
export function ourFront(game: GameState, battle: OperationalBattle) {
  return battle.attackerBloc === game.playerBloc || battle.defenderBloc === game.playerBloc
}
export function fieldOptions(game: GameState, battle: OperationalBattle) {
  const bloc = game.playerBloc
  const attack = battle.attackerBloc === bloc
  const units = attack ? battle.attackerUnits : battle.defenderUnits
  return [
    {
      id: 'push',
      name: attack ? 'Press the attack' : 'Counterattack',
      cost: bloc === 'union' ? 3 : 5,
      resource: 'conventional',
      detail: 'Shift the front up to 18 points in your favor. Adds 3 escalation.',
      units,
    },
    {
      id: 'supply',
      name: 'Supply run',
      cost: bloc === 'atlantic' ? 16 : 24,
      resource: 'industry',
      detail: 'Restore 10 strength, 15 organization and 20 supply to each of your formations here.',
      units,
    },
    {
      id: 'evacuate',
      name: 'Evacuate civilians',
      cost: bloc === 'shanghai' ? 12 : 20,
      resource: 'industry',
      detail: 'Gain 3 medical and 2 government. Yield up to 8 points of ground.',
      units,
    },
  ] as const
}
type Action = NonNullable<OperationalBattle['commitment']>
export function commitSupport(game: GameState, battleId: string, action: Action): GameState {
  const source = game.battles[battleId]
  if (
    !game.live ||
    game.mode === 'observer' ||
    game.phase !== 'orders' ||
    !source ||
    !ourFront(game, source)
  )
    throw new Error('No active front under your command.')
  if (source.commitment) throw new Error('Support already committed.')
  const option = fieldOptions(game, source).find((o) => o.id === action)
  if (!option || game.blocs[game.playerBloc][option.resource] < option.cost)
    throw new Error('Insufficient reserves.')
  if (action === 'supply' && !option.units.length) throw new Error('No formations to supply.')
  const next = cloneState(game)
  const battle = next.battles[battleId]
  battle.commitment = action
  next.blocs[game.playerBloc][option.resource] -= option.cost
  const direction = source.attackerBloc === game.playerBloc ? 1 : -1
  if (action === 'supply') {
    for (const id of option.units) {
      const unit = next.units[id]
      unit.strength = clamp(unit.strength + 10, 0, 100)
      unit.organization = clamp(unit.organization + 15, 0, 100)
      unit.supply = clamp(unit.supply + 20, 0, 100)
    }
  } else {
    // The next daily roll resolves the front, including a chance to reverse it.
    battle.progress = clamp(battle.progress + direction * (action === 'push' ? 18 : -8), 1, 99)
    if (action === 'push') next.clock.escalation = clamp(next.clock.escalation + 3, 0, 100)
    else {
      next.indicators.medical = clamp(next.indicators.medical + 3, 0, 100)
      next.indicators.government = clamp(next.indicators.government + 2, 0, 100)
    }
  }
  next.log.push({
    turn: game.turn,
    bloc: game.playerBloc,
    kind: 'combat',
    message: option.name + ' at ' + game.regions[source.regionId].name + '.',
  })
  return next
}

export function nextReport(game: GameState): GameState {
  if (!game.live || game.phase !== 'orders' || !game.operational.paused || game.mode === 'observer')
    return game
  let next = { ...game, operational: { ...game.operational, paused: false } }
  for (let i = 0; i < 7; i++) {
    const before = next
    next = awardMissions(tickOperationalDay(before))
    if (
      next.phase !== 'orders' ||
      next.operational.day % 7 === 0 ||
      Object.values(next.battles).some((b) => ourFront(next, b) && !before.battles[b.id]) ||
      Object.values(before.battles).some((b) => ourFront(next, b) && !next.battles[b.id]) ||
      Object.values(before.units).some(
        (u) => u.bloc === game.playerBloc && u.order && !next.units[u.id].order,
      ) ||
      next.diplomacy.offers.some(
        (o) =>
          o.status !== 'pending' &&
          before.diplomacy.offers.some((old) => old.id === o.id && old.status === 'pending'),
      )
    )
      break
  }
  return { ...next, operational: { ...next.operational, paused: true } }
}
