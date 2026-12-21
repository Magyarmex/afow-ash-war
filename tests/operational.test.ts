import { describe, expect, it } from 'vitest'
import { createGame, cloneState } from '../src/engine/state'
import {
  cancelOperationalOrder,
  issueOperationalOrder,
  operationalPlayerUnits,
  tickOperationalDay,
  toggleOperationalPause,
} from '../src/engine/operational'
import {
  advanceCivilResearch,
  advanceResearch,
  autoStartResearch,
  startResearch,
} from '../src/engine/research'
import {
  advanceDiplomacyDay,
  canBlocAttack,
  evaluateDiplomaticOffers,
  pactActive,
  proposeOffer,
  setEnvoy,
} from '../src/engine/nations'
import { deserializeSave, serializeSave } from '../src/engine/save'
import { applyEventChoice } from '../src/engine/events'
import { EVENT_BY_ID } from '../src/data/events'

function liveGame(removeAi = false) {
  const game = cloneState(createGame({ seed: 'LIVE-CAMPAIGN', live: true }))
  if (removeAi) {
    for (const [id, unit] of Object.entries(game.units)) {
      if (unit.bloc !== game.playerBloc) delete game.units[id]
    }
  }
  game.operational.paused = false
  return game
}

describe('operational campaign', () => {
  it('creates a paused live campaign with formations on the real map', () => {
    const game = createGame({ seed: 'LIVE', live: true })

    expect(game.live).toBe(true)
    expect(game.operational.day).toBe(1)
    expect(game.operational.paused).toBe(true)
    expect(Object.keys(game.units)).toHaveLength(9)
    expect(operationalPlayerUnits(game)).toHaveLength(3)
    expect(game.regions.rhine.owner).toBe('atlantic')
  })

  it('ticks only while running and pauses the clock', () => {
    const game = liveGame(true)
    const paused = toggleOperationalPause(game)
    expect(paused.operational.paused).toBe(true)
    expect(tickOperationalDay(paused)).toBe(paused)

    const running = toggleOperationalPause(paused)
    const next = tickOperationalDay(running)
    expect(next.operational.day).toBe(2)
  })

  it('moves a formation through friendly territory', () => {
    let game = liveGame(true)
    game = issueOperationalOrder(game, 'atlantic-scandinavia', 'albion')
    expect(game.units['atlantic-scandinavia'].order?.kind).toBe('move')

    game = tickOperationalDay(game)
    expect(game.units['atlantic-scandinavia'].regionId).toBe('albion')
    expect(game.units['atlantic-scandinavia'].order).toBeNull()
  })

  it('starts a battle, pins defenders, and captures the region', () => {
    let game = liveGame(true)
    game = issueOperationalOrder(game, 'atlantic-rhine', 'danubia')
    expect(game.units['atlantic-rhine'].order?.kind).toBe('attack')

    let captured = false
    for (let day = 0; day < 30; day++) {
      game = tickOperationalDay(game)
      if (game.regions.danubia.owner === 'atlantic') {
        captured = true
        break
      }
      if (game.phase !== 'orders') break
    }
    expect(captured).toBe(true)
    expect(game.regions.danubia.owner).toBe('atlantic')
    expect(game.units['atlantic-rhine'].regionId).toBe('danubia')
  })

  it('rejects neutral targets and lets a player cancel an order', () => {
    let game = liveGame(true)
    expect(() => issueOperationalOrder(game, 'atlantic-scandinavia', 'caribbean')).toThrow(
      /Neutral territory/,
    )
    game = issueOperationalOrder(game, 'atlantic-scandinavia', 'albion')
    game = cancelOperationalOrder(game, 'atlantic-scandinavia')
    expect(game.units['atlantic-scandinavia'].order).toBeNull()
  })

  it('resolves a strategic week on day seven and draws an event', () => {
    let game = liveGame(true)
    for (let day = 0; day < 7; day++) {
      game = tickOperationalDay(game)
      if (game.phase === 'event') {
        const eventId = game.events.pending[0]
        const event = eventId ? EVENT_BY_ID[eventId] : undefined
        if (event) game = applyEventChoice(game, event.id, event.choices[0]?.id ?? '')
      }
    }
    expect(game.turn).toBe(2)
    expect(game.operational.day).toBe(7)
    expect(game.events.history.length).toBeGreaterThanOrEqual(1)
  })

  it('runs two research slots and fills both for the AI', () => {
    let game = createGame({ seed: 'LIVE-RESEARCH', live: true })
    game.blocs.atlantic.research = 40
    game = startResearch(game, 'conv-logistics')
    game = startResearch(game, 'civ-grid')
    expect(game.blocs.atlantic.currentResearch).toBe('conv-logistics')
    expect(game.blocs.atlantic.currentCivilResearch).toBe('civ-grid')

    game = advanceResearch(game, 'atlantic', 10).state
    game = advanceCivilResearch(game, 'atlantic', 10).state
    expect(game.blocs.atlantic.researchProgress).toBe(10)
    expect(game.blocs.atlantic.civilResearchProgress).toBe(10)

    const aiBase = createGame({ seed: 'AI-RESEARCH', live: true })
    aiBase.blocs.union.research = 40
    const ai = autoStartResearch(aiBase, 'union')
    expect(ai.blocs.union.currentResearch).not.toBeNull()
    expect(ai.blocs.union.currentCivilResearch).not.toBeNull()
  })

  it('opens diplomatic offers, assigns envoys, and enforces pacts', () => {
    let game = liveGame(true)
    game = setEnvoy(game, 'union', 1)
    expect(game.diplomacy.envoys.union).toBe(1)
    expect(game.diplomacy.envoyPool).toBe(2)

    game = advanceDiplomacyDay(game)
    expect(game.diplomacy.relations.union).toBeGreaterThan(28)

    game = proposeOffer(game, 'union', 'ceasefire')
    const offer = game.diplomacy.offers[0]
    expect(offer).toBeDefined()
    if (!offer) return
    offer.responseDay = game.operational.day
    game = evaluateDiplomaticOffers(game)
    expect(game.diplomacy.offers[0]?.status).toBe('accepted')
    expect(pactActive(game, 'union', 'ceasefire')).toBe(true)
    expect(canBlocAttack(game, 'atlantic', 'union')).toBe(false)
    expect(canBlocAttack(game, 'union', 'atlantic')).toBe(false)
  })

  it('round-trips live state and migrates an M11 save into the live campaign', () => {
    const live = createGame({ seed: 'LIVE-SAVE', live: true })
    expect(deserializeSave(serializeSave(live))).toEqual(live)

    const legacy = createGame({ seed: 'MIGRATE' })
    const envelope = JSON.parse(serializeSave(legacy)) as {
      version: number
      state: Record<string, unknown>
    }
    envelope.version = 1
    const state = envelope.state
    delete state.live
    delete state.operational
    delete state.units
    delete state.battles
    delete state.diplomacy
    delete state.fieldedDesigns
    for (const bloc of Object.values(state.blocs as Record<string, Record<string, unknown>>)) {
      delete bloc.currentCivilResearch
      delete bloc.civilResearchProgress
    }

    const migrated = deserializeSave(JSON.stringify(envelope))
    expect(migrated.live).toBe(true)
    expect(migrated.operational.day).toBe(1)
    expect(Object.keys(migrated.units)).toHaveLength(9)
    expect(migrated.diplomacy.relations.union).toBeDefined()
  })
})
