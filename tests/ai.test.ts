import { describe, expect, it } from 'vitest'
import { advanceObserver, runAiCampaign } from '../src/engine/ai'
import { createGame } from '../src/engine/state'
import { resolveAiOrders } from '../src/engine/orders'

describe('AI campaign', () => {
  it('runs AI-vs-AI campaigns to an ending across blocs and seeds', () => {
    const endings = new Set<string>()
    const blocs = ['atlantic', 'union', 'shanghai'] as const

    for (let index = 0; index < 6; index++) {
      const state = runAiCampaign(`AI-BATCH-${index}`, blocs[index % blocs.length])

      expect(state.phase).toBe('ended')
      expect(state.ending).not.toBeNull()
      expect(state.turn).toBeLessThanOrEqual(state.maxTurns)
      if (state.ending) endings.add(state.ending.id)
    }

    expect(endings.size).toBeGreaterThan(0)
  })

  it('uses conventional orders and combat during AI campaigns', () => {
    const campaigns = Array.from({ length: 6 }, (_, index) =>
      runAiCampaign(`AI-COMBAT-${index}`, index % 2 === 0 ? 'atlantic' : 'union'),
    )
    const allLogs = campaigns.flatMap((state) => state.log)

    expect(allLogs.some((entry) => entry.kind === 'combat')).toBe(true)
    expect(allLogs.some((entry) => entry.kind === 'diplomacy')).toBe(true)
    expect(allLogs.some((entry) => entry.kind === 'order' && entry.message.includes('Deploy'))).toBe(
      true,
    )
  })

  it('can include the player bloc in AI order selection', () => {
    const game = createGame({ seed: 'AI-PLAYER' })
    game.regions.rhine.garrison = 2
    game.blocs.atlantic.conventional = 40

    const next = resolveAiOrders(game, { includePlayer: true })

    expect(next.ordersThisTurn).toBe(1)
    expect(next.blocs.atlantic.political).toBeLessThan(game.blocs.atlantic.political)
  })

  it('uses strategic strikes when the crisis is late and escalation is high', () => {
    const game = createGame({ seed: 'AI-STRATEGIC' })
    game.turn = 24
    game.clock.escalation = 90
    for (const bloc of Object.values(game.blocs)) {
      bloc.political = 100
      bloc.strategic = 10
    }

    const next = resolveAiOrders(game, { includePlayer: true })

    expect(next.clock.escalation).toBeGreaterThan(game.clock.escalation)
    expect(
      next.log.some(
        (entry) => entry.kind === 'order' && entry.message.includes('Strategic strike'),
      ),
    ).toBe(true)
  })

  it('gives every bloc at most one order per AI pass', () => {
    const game = createGame({ seed: 'AI-PARITY', mode: 'observer' })
    const next = advanceObserver(game)
    const counts = new Map<string, number>()
    for (const entry of next.log) {
      if (entry.kind !== 'order' || entry.turn !== 1) continue
      counts.set(entry.bloc, (counts.get(entry.bloc) ?? 0) + 1)
    }

    expect(counts.size).toBeGreaterThan(0)
    expect(Math.max(...counts.values())).toBeLessThanOrEqual(1)
  })

  it('lets a strong Peace Battalion restrain late strategic strikes', () => {
    const game = createGame({ seed: 'AI-STRATEGIC' })
    game.turn = 24
    game.clock.escalation = 90
    game.clock.peaceBattalion = 60
    for (const bloc of Object.values(game.blocs)) {
      bloc.political = 100
      bloc.strategic = 10
    }

    const next = resolveAiOrders(game, { includePlayer: true })

    expect(
      next.log.some(
        (entry) => entry.kind === 'order' && entry.message.includes('Strategic strike'),
      ),
    ).toBe(false)
  })
})
