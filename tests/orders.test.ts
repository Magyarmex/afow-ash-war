import { describe, expect, it } from 'vitest'
import { EVENT_BY_ID } from '../src/data/events'
import { applyEventChoice } from '../src/engine/events'
import { availableTechs, startResearch } from '../src/engine/research'
import { endTurn } from '../src/engine/turn'
import {
  MAX_ORDERS_PER_TURN,
  applyOrder,
  canIssueOrder,
  issueOrder,
  resolveAiOrders,
} from '../src/engine/orders'
import { createGame } from '../src/engine/state'

describe('region orders', () => {
  it('starts a game with no orders issued and no order slots spent', () => {
    const game = createGame({ seed: 'ORDERS' })

    expect(game.ordersThisTurn).toBe(0)
    expect(MAX_ORDERS_PER_TURN).toBeGreaterThan(0)
  })

  it('checks ownership, target type, political cost, and the per-turn limit', () => {
    const game = createGame({ seed: 'ORDERS' })

    expect(canIssueOrder(game, 'fortify', 'northreach')).toMatchObject({ ok: true })
    expect(canIssueOrder(game, 'fortify', 'caribbean')).toMatchObject({ ok: false })
    expect(canIssueOrder(game, 'diplomatic-overture', 'northreach')).toMatchObject({ ok: false })
    expect(canIssueOrder(game, 'diplomatic-overture', 'caribbean')).toMatchObject({ ok: true })
    expect(canIssueOrder(game, 'fortify', 'missing-region')).toMatchObject({ ok: false })

    const poor = createGame({ seed: 'ORDERS' })
    poor.blocs[poor.playerBloc].political = 0
    expect(canIssueOrder(poor, 'fortify', 'northreach')).toMatchObject({ ok: false })

    const capped = createGame({ seed: 'ORDERS' })
    capped.ordersThisTurn = MAX_ORDERS_PER_TURN
    expect(canIssueOrder(capped, 'fortify', 'northreach')).toMatchObject({ ok: false })
  })

  it('spends political capital, changes the region, and logs the order', () => {
    const game = createGame({ seed: 'ORDERS' })
    const before = game.blocs.atlantic.political
    const next = issueOrder(game, 'fortify', 'northreach')

    expect(next.blocs.atlantic.political).toBe(before - 3)
    expect(next.regions.northreach.fortification).toBe(game.regions.northreach.fortification + 1)
    expect(next.ordersThisTurn).toBe(1)
    expect(next.log.at(-1)).toMatchObject({ kind: 'order', bloc: 'atlantic' })
    expect(game.regions.northreach.fortification).toBe(0)
  })

  it('charges industrial reserve for an industrial grant', () => {
    const game = createGame({ seed: 'ORDERS' })
    const beforeIndustry = game.blocs.atlantic.industry
    const beforeRegion = game.regions.northreach.industry
    const next = issueOrder(game, 'industrial-grant', 'northreach')

    expect(next.blocs.atlantic.industry).toBe(beforeIndustry - 2)
    expect(next.regions.northreach.industry).toBe(beforeRegion + 2)

    const broke = createGame({ seed: 'ORDERS' })
    broke.blocs.atlantic.industry = 1
    expect(canIssueOrder(broke, 'industrial-grant', 'northreach')).toMatchObject({ ok: false })
  })

  it('caps orders per turn and lets the turn loop reset the slots', () => {
    let game = createGame({ seed: 'ORDERS' })
    game = issueOrder(game, 'fortify', 'northreach')
    game = issueOrder(game, 'garrison', 'great-lakes')

    expect(game.ordersThisTurn).toBe(MAX_ORDERS_PER_TURN)
    expect(canIssueOrder(game, 'fortify', 'pacifica')).toMatchObject({ ok: false })
    expect(() => issueOrder(game, 'fortify', 'pacifica')).toThrow()

    const next = endTurn(game)
    expect(next.ordersThisTurn).toBe(0)
  })

  it('raises alignment on neutral regions through diplomatic overtures', () => {
    const game = createGame({ seed: 'ORDERS' })
    const next = issueOrder(game, 'diplomatic-overture', 'caribbean')

    expect(next.regions.caribbean.alignments.atlantic).toBe(5)
    expect(next.blocs.atlantic.political).toBe(game.blocs.atlantic.political - 4)
  })

  it('applies AI orders without spending the player order slots', () => {
    const game = createGame({ seed: 'ORDERS' })
    const next = applyOrder(game, 'union', 'fortify', 'baltic')

    expect(next.regions.baltic.fortification).toBe(game.regions.baltic.fortification + 1)
    expect(next.ordersThisTurn).toBe(0)
    expect(next.log.at(-1)).toMatchObject({ kind: 'order', bloc: 'union' })
  })

  it('resolves AI orders deterministically and does not touch the player political pool', () => {
    const game = createGame({ seed: 'ORDERS' })
    const first = resolveAiOrders(game)
    const second = resolveAiOrders(game)

    expect(first).toEqual(second)
    expect(first.blocs.atlantic.political).toBe(game.blocs.atlantic.political)
    expect(
      first.log.filter(
        (entry) => entry.kind === 'order' && entry.bloc !== first.playerBloc,
      ).length,
    ).toBeGreaterThan(0)
  })

  it('plays five full turns with orders, research, events, and AI responses', () => {
    let game = createGame({ seed: 'FIVE-TURNS' })
    let playerOrders = 0

    for (let turn = 1; turn <= 5; turn++) {
      expect(game.turn).toBe(turn)
      expect(game.phase).toBe('orders')

      if (!game.blocs[game.playerBloc].currentResearch) {
        const tech = availableTechs(game, game.playerBloc)[0]
        expect(tech).toBeDefined()
        if (tech) game = startResearch(game, tech.id)
      }

      if (canIssueOrder(game, 'fortify', 'northreach').ok) {
        game = issueOrder(game, 'fortify', 'northreach')
        playerOrders++
      }

      game = endTurn(game)
      if (game.phase === 'event') {
        const eventId = game.events.pending[0]
        const event = eventId ? EVENT_BY_ID[eventId] : undefined
        expect(event).toBeDefined()
        if (event) game = applyEventChoice(game, event.id, event.choices[0].id)
      }
    }

    expect(game.turn).toBe(6)
    expect(game.phase).toBe('orders')
    expect(playerOrders).toBe(5)
    expect(game.events.history.length).toBeGreaterThanOrEqual(5)
    expect(
      game.log.filter((entry) => entry.kind === 'order' && entry.bloc !== game.playerBloc)
        .length,
    ).toBeGreaterThan(0)
    expect(game.blocs[game.playerBloc].researched.length).toBeGreaterThan(0)
    expect(game.regions.northreach.fortification).toBe(5)
  })
})
