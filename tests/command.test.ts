import { describe, expect, it } from 'vitest'
import { LAB_PRESETS } from '../src/data/lab'
import { fieldDesign } from '../src/engine/design'
import { createGame } from '../src/engine/state'
import { campaignMissions, awardMissions, MISSIONS, missionDone } from '../src/engine/missions'
import {
  issueOperationalOrder,
  previewRoute,
  REBUILD_COST,
  rebuildFormation,
  routeDays,
  tickOperationalDay,
} from '../src/engine/operational'
import { holdSummit, setEnvoy, summitStatus, SUMMIT_COST } from '../src/engine/nations'
import { deserializeSave, serializeSave } from '../src/engine/save'
import { startResearch } from '../src/engine/research'
import { runLiveAiCampaign } from '../src/engine/ai'

const campaign = () => createGame({ seed: 'command', playerBloc: 'atlantic', live: true })

describe('command edition', () => {
  it('omits objectives that would unlock at or after the ending', () => {
    const game = campaign()
    expect(campaignMissions(game)).toHaveLength(10)
    game.operational.maxDays = 35
    expect(campaignMissions(game)).toHaveLength(7)
    game.operational.maxDays = 42
    expect(campaignMissions(game)).toHaveLength(8)
  })
  it('remembers design names and refuses duplicate modules under fresh draft IDs', () => {
    const game = campaign()
    game.blocs.atlantic.industry = 100
    game.blocs.atlantic.research = 100
    const project = LAB_PRESETS[0]
    const loaded = deserializeSave(serializeSave(fieldDesign(game, project)))
    expect(loaded.designHistory?.[0].name).toBe(project.name)
    expect(() => fieldDesign(loaded, { ...project, id: 'another', name: 'Another' })).toThrow(
      /already/,
    )
  })
  it('links capture pressure in the preview to strategic value', () => {
    const game = campaign()
    const plans = Object.values(game.units)
      .filter((u) => u.bloc === game.playerBloc)
      .flatMap((u) => Object.values(game.regions).map((r) => previewRoute(game, u.id, r.id)))
      .filter((p) => p?.order?.kind === 'attack')
    expect(new Set(plans.map((p) => p?.escalation))).toEqual(new Set([1, 2]))
  })

  it('previews the entire route without mutating the order, state or RNG', () => {
    const game = campaign()
    const before = serializeSave(game, 'test')
    const id = 'atlantic-rhine'
    const plan = previewRoute(game, id, 'maghreb')
    expect(plan?.order?.kind).toBe('attack')
    expect(plan?.days).toBe(2)
    expect(plan?.attack).toBeGreaterThan(plan!.defense!)
    expect(previewRoute(game, id, 'caribbean')?.error).toMatch(/Neutral/)
    expect(serializeSave(game, 'test')).toBe(before)
    const issued = issueOperationalOrder(game, id, 'maghreb')
    expect(issued.units[id].order).toEqual(plan?.order)
    expect(routeDays(issued.units[id])).toBe(plan?.days)
    game.diplomacy.pacts.union.alliance = true
    expect(previewRoute(game, id, 'danubia')?.error).toMatch(/pact/)
  })
  it('halts instead of opening an unplanned battle when a transit region falls', () => {
    const game = issueOperationalOrder(campaign(), 'atlantic-rhine', 'maghreb')
    const transit = game.units['atlantic-rhine'].order!.path[0]
    game.regions[transit].owner = 'union'
    game.operational.paused = false
    const next = tickOperationalDay(game)
    expect(next.units['atlantic-rhine'].order).toBeNull()
    expect(next.units['atlantic-rhine'].engagedBattleId).toBeNull()
  })
  it('awards once on completion, even across save/reload', () => {
    let game = campaign()
    expect(awardMissions(game)).toBe(game)
    const ordered = issueOperationalOrder(game, 'atlantic-anatolia', 'levant')
    game = awardMissions(ordered)
    expect(game.blocs.atlantic.political).toBe(ordered.blocs.atlantic.political + 2)
    game = awardMissions(setEnvoy(game, 'union', 1))
    game = awardMissions(startResearch(game, 'civ-grid'))
    game.blocs.atlantic.research += 10
    game = awardMissions(startResearch(game, 'conv-logistics'))
    const loaded = deserializeSave(serializeSave(game))
    expect(MISSIONS.filter((m) => missionDone(loaded, m)).map((m) => m.id)).toEqual([
      'march',
      'research',
      'envoy',
    ])
    expect(awardMissions(loaded)).toBe(loaded)
    ordered.mode = 'observer'
    expect(awardMissions(ordered)).toBe(ordered)
  })
  it('requires a standing pact, political capital and an unused relief period', () => {
    const game = campaign()
    expect(() => holdSummit(game)).toThrow(/pact/)
    game.diplomacy.pacts.shanghai.alliance = true
    const held = holdSummit(game)
    expect(held.blocs.atlantic.political).toBe(game.blocs.atlantic.political - SUMMIT_COST)
    expect(held.clock.escalation).toBe(game.clock.escalation - 12)
    expect(held.clock.warExhaustion).toBe(game.clock.warExhaustion - 5)
    expect(() => holdSummit(deserializeSave(serializeSave(held)))).toThrow(/31/)
    held.operational.day = 31
    expect(summitStatus(held).reason).toBe('')
    held.blocs.atlantic.political = 0
    expect(() => holdSummit(held)).toThrow(/capital/)
  })
  it('rebuilds only lost formations on friendly ground and charges the reserve', () => {
    const game = campaign()
    const id = 'atlantic-rhine'
    expect(() => rebuildFormation(game, id, 'rhine')).toThrow()
    game.units[id].strength = 0
    expect(() => rebuildFormation(game, id, 'danubia')).toThrow()
    const rebuilt = rebuildFormation(game, id, 'albion')
    expect(rebuilt.blocs.atlantic.conventional).toBe(
      game.blocs.atlantic.conventional - REBUILD_COST,
    )
    expect(rebuilt.units[id].strength).toBe(60)
    expect(rebuilt.units[id].regionId).toBe('albion')
    expect(game.units[id].strength).toBe(0)
  })
  it('keeps AI fronts active beyond the opening weeks', () => {
    const game = runLiveAiCampaign('command')
    expect(game.log.some((entry) => entry.turn > 10 && entry.kind === 'combat')).toBe(true)
    expect(deserializeSave(serializeSave(game))).toEqual(game)
  })
})
