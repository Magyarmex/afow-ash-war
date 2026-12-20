import { describe, expect, it } from 'vitest'
import {
  ASSAULT_MIN_GARRISON,
  DEPLOY_STRENGTH,
  assaultTargets,
  findAssaultTarget,
} from '../src/engine/combat'
import { canIssueOrder, issueOrder } from '../src/engine/orders'
import { createGame } from '../src/engine/state'

describe('conventional forces', () => {
  it('deploys conventional strength into a region garrison', () => {
    const game = createGame({ seed: 'COMBAT' })
    const next = issueOrder(game, 'deploy', 'rhine')

    expect(next.blocs.atlantic.conventional).toBe(
      game.blocs.atlantic.conventional - DEPLOY_STRENGTH,
    )
    expect(next.regions.rhine.garrison).toBe(game.regions.rhine.garrison + DEPLOY_STRENGTH)
    expect(next.blocs.atlantic.political).toBe(game.blocs.atlantic.political - 1)
    expect(next.ordersThisTurn).toBe(1)
  })

  it('requires a pool, room in the garrison, and enough garrison to assault', () => {
    const poor = createGame({ seed: 'COMBAT' })
    poor.blocs.atlantic.conventional = 0
    expect(canIssueOrder(poor, 'deploy', 'rhine')).toMatchObject({ ok: false })

    const crowded = createGame({ seed: 'COMBAT' })
    crowded.regions.rhine.garrison = 7
    expect(canIssueOrder(crowded, 'deploy', 'rhine')).toMatchObject({ ok: false })

    const weak = createGame({ seed: 'COMBAT' })
    expect(weak.regions.rhine.garrison).toBeLessThan(ASSAULT_MIN_GARRISON)
    expect(canIssueOrder(weak, 'assault', 'rhine')).toMatchObject({ ok: false })

    const isolated = createGame({ seed: 'COMBAT' })
    isolated.regions.northreach.garrison = 2
    expect(canIssueOrder(isolated, 'assault', 'northreach')).toMatchObject({ ok: false })
  })

  it('finds only adjacent rival regions and picks the weakest defence', () => {
    const game = createGame({ seed: 'COMBAT' })
    game.regions.rhine.garrison = 4

    expect(assaultTargets(game, 'rhine', 'atlantic')).toContain('danubia')
    expect(assaultTargets(game, 'rhine', 'atlantic')).not.toContain('mediterranean')
    expect(findAssaultTarget(game, 'rhine', 'atlantic')).toBe('danubia')
  })

  it('captures a region when the assault wins and spends garrison strength', () => {
    const game = createGame({ seed: 'COMBAT' })
    game.regions.rhine.garrison = 8
    game.blocs.atlantic.conventional = 60
    game.regions.danubia.garrison = 1
    game.regions.danubia.fortification = 0
    const escalation = game.clock.escalation
    const rng = game.rngState

    const next = issueOrder(game, 'assault', 'rhine')

    expect(next.regions.danubia.owner).toBe('atlantic')
    expect(next.regions.danubia.garrison).toBe(1)
    expect(next.regions.rhine.garrison).toBe(7)
    expect(next.clock.escalation).toBeGreaterThan(escalation)
    expect(next.rngState).not.toBe(rng)
    expect(next.log.some((entry) => entry.kind === 'combat')).toBe(true)
    expect(next.log.at(-2)?.kind).toBe('combat')
    expect(game.regions.danubia.owner).toBe('union')
  })

  it('fails an assault against an overwhelming defence without flipping the region', () => {
    const game = createGame({ seed: 'COMBAT' })
    game.regions.rhine.garrison = ASSAULT_MIN_GARRISON
    game.blocs.atlantic.conventional = 0
    game.regions.danubia.garrison = 8
    game.regions.danubia.fortification = 6
    game.regions.danubia.terrain = 'mountain'
    game.blocs.union.defense = 100

    const next = issueOrder(game, 'assault', 'rhine')

    expect(next.regions.danubia.owner).toBe('union')
    expect(next.regions.rhine.garrison).toBe(ASSAULT_MIN_GARRISON - 1)
    expect(next.regions.danubia.garrison).toBe(7)
    expect(next.log.some((entry) => entry.kind === 'combat')).toBe(true)
  })
})
