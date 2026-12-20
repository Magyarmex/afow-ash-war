import { describe, expect, it } from 'vitest'
import { advanceObserver, runAiCampaign } from '../src/engine/ai'
import { eligibleEvents, selectEvent } from '../src/engine/events'
import { createGame } from '../src/engine/state'
import type { GameMode } from '../src/engine/types'

describe('modes and scenarios', () => {
  it('starts and ends every mode', () => {
    const modes: GameMode[] = ['historical', 'alternate', 'sandbox', 'observer']

    for (const mode of modes) {
      const state = runAiCampaign(`MODE-${mode}`, 'atlantic', 30, mode)
      expect(state.phase).toBe('ended')
      expect(state.ending).not.toBeNull()
      expect(state.mode).toBe(mode)
    }
  })

  it('uses a scripted event order in the Historical Campaign', () => {
    const game = createGame({ mode: 'historical', seed: 'HISTORICAL' })
    const first = eligibleEvents(game)[0]
    const selection = selectEvent(game)

    expect(first).toBeDefined()
    expect(selection.event?.id).toBe(first?.id)
    expect(selection.state.phase).toBe('event')

    const sameSeedA = selectEvent(createGame({ mode: 'historical', seed: 'HIST-A' }))
    const sameSeedB = selectEvent(createGame({ mode: 'historical', seed: 'HIST-B' }))
    expect(sameSeedA.event?.id).toBe(sameSeedB.event?.id)
  })

  it('applies and reports sandbox overrides', () => {
    const game = createGame({
      mode: 'sandbox',
      seed: 'SANDBOX',
      sandbox: {
        industry: 123,
        research: 45,
        political: 67,
        stability: 55,
        conventional: 88,
        strategic: 77,
        defense: 66,
        orbital: 44,
        doomsday: 12,
      },
    })

    expect(game.blocs.atlantic.industry).toBe(123)
    expect(game.blocs.atlantic.research).toBe(45)
    expect(game.blocs.atlantic.political).toBe(67)
    expect(game.blocs.atlantic.stability).toBe(55)
    expect(game.blocs.atlantic.conventional).toBe(88)
    expect(game.blocs.atlantic.strategic).toBe(77)
    expect(game.blocs.atlantic.defense).toBe(66)
    expect(game.blocs.atlantic.orbital).toBe(44)
    expect(game.clock.doomsday).toBe(12)
    expect(game.sandbox).toEqual({
      industry: 123,
      research: 45,
      political: 67,
      stability: 55,
      conventional: 88,
      strategic: 77,
      defense: 66,
      orbital: 44,
      doomsday: 12,
    })
    expect(game.flags.sandbox).toBe(true)
    expect(game.log.some((entry) => entry.message.includes('Sandbox overrides applied'))).toBe(true)
  })

  it('reports a sandbox start even with no overrides', () => {
    const game = createGame({ mode: 'sandbox', seed: 'SANDBOX-EMPTY' })

    expect(game.sandbox).toEqual({})
    expect(game.log.some((entry) => entry.message.includes('no overrides'))).toBe(true)
  })

  it('lets Observer run without player input', () => {
    let game = createGame({ mode: 'observer', seed: 'OBSERVER' })
    let steps = 0

    while (game.phase !== 'ended' && steps < 200) {
      game = advanceObserver(game)
      steps++
    }

    expect(game.phase).toBe('ended')
    expect(game.ending).not.toBeNull()
    expect(steps).toBeGreaterThan(1)
  })
})
