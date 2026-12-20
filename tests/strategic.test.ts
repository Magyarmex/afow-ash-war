import { describe, expect, it } from 'vitest'
import { canIssueOrder, issueOrder, resolveAiOrders } from '../src/engine/orders'
import { createGame } from '../src/engine/state'

function clearDefences(game: ReturnType<typeof createGame>) {
  game.regions.danubia.fortification = 0
  game.blocs.union.defense = 0
  game.blocs.union.orbital = 0
}

describe('strategic layer', () => {
  it('requires warheads, political capital, and a rival target', () => {
    const game = createGame({ seed: 'STRATEGIC' })
    game.blocs.atlantic.strategic = 0
    expect(canIssueOrder(game, 'strategic-strike', 'danubia')).toMatchObject({ ok: false })

    game.blocs.atlantic.strategic = 40
    game.blocs.atlantic.political = 0
    expect(canIssueOrder(game, 'strategic-strike', 'danubia')).toMatchObject({ ok: false })

    game.blocs.atlantic.political = 14
    expect(canIssueOrder(game, 'strategic-strike', 'rhine')).toMatchObject({ ok: false })
    expect(canIssueOrder(game, 'strategic-strike', 'caribbean')).toMatchObject({ ok: false })
    expect(canIssueOrder(game, 'strategic-strike', 'danubia')).toMatchObject({ ok: true })
  })

  it('resolves a hit with region damage, nuclear winter, and warhead spending', () => {
    const game = createGame({ seed: 'STRATEGIC' })
    game.rngState = 4
    clearDefences(game)
    const industry = game.regions.danubia.industry
    const food = game.indicators.food
    const doomsday = game.clock.doomsday
    const escalation = game.clock.escalation
    const strategic = game.blocs.atlantic.strategic

    const next = issueOrder(game, 'strategic-strike', 'danubia')

    expect(next.regions.danubia.owner).toBe('union')
    expect(next.regions.danubia.industry).toBeLessThan(industry)
    expect(next.flags['nuclear-winter']).toBe(true)
    expect(next.flags['nuclear-exchange']).toBe(true)
    expect(next.indicators.food).toBeLessThan(food)
    expect(next.clock.doomsday).toBe(doomsday - 3)
    expect(next.clock.escalation).toBeGreaterThan(escalation)
    expect(next.blocs.atlantic.strategic).toBe(strategic - 2)
    expect(next.blocs.atlantic.political).toBe(game.blocs.atlantic.political - 6)
    expect(next.log.some((entry) => entry.message.includes('Nuclear winter'))).toBe(true)
    expect(game.regions.danubia.industry).toBe(industry)
  })

  it('intercepts a strike when defence and orbital layers are strong', () => {
    const game = createGame({ seed: 'STRATEGIC' })
    game.rngState = 99
    game.regions.danubia.fortification = 6
    game.blocs.union.defense = 100
    game.blocs.union.orbital = 100
    const industry = game.regions.danubia.industry
    const food = game.indicators.food

    const next = issueOrder(game, 'strategic-strike', 'danubia')

    expect(next.regions.danubia.industry).toBe(industry)
    expect(next.indicators.food).toBe(food)
    expect(next.flags['nuclear-winter']).toBeUndefined()
    expect(next.clock.doomsday).toBe(game.clock.doomsday - 3)
    expect(next.log.some((entry) => entry.message.includes('intercepted'))).toBe(true)
  })

  it('ends the campaign at midnight when a strike empties the Doomsday Clock', () => {
    const game = createGame({ seed: 'STRATEGIC' })
    game.rngState = 4
    clearDefences(game)
    game.clock.doomsday = 2

    const next = issueOrder(game, 'strategic-strike', 'danubia')

    expect(next.phase).toBe('ended')
    expect(next.ending?.id).toBe('midnight')
    expect(next.ending?.civilizationOutcome).toBe('collapsed')
    expect(next.ending?.epilogue.length).toBeGreaterThan(0)
  })

  it('lets the AI use strategic weapons once the crisis is mature', () => {
    const game = createGame({ seed: 'STRATEGIC-AI' })
    game.turn = 24
    game.clock.escalation = 90
    game.blocs.union.strategic = 40
    game.blocs.union.political = 14

    const next = resolveAiOrders(game)

    expect(next.blocs.union.strategic).toBeLessThan(40)
    expect(next.log.some((entry) => entry.message.includes('strategic strike'))).toBe(true)
  })
})
