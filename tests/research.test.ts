import { describe, expect, it } from 'vitest'
import {
  advanceResearch,
  autoStartResearch,
  availableTechs,
  canResearch,
  startResearch,
} from '../src/engine/research'
import { createGame } from '../src/engine/state'

describe('research', () => {
  it('enforces prerequisites and one current project', () => {
    const game = createGame({ seed: 'RESEARCH' })

    expect(canResearch(game, 'conv-logistics')).toBe(true)
    expect(canResearch(game, 'conv-net')).toBe(false)
    expect(canResearch(game, 'does-not-exist')).toBe(false)

    const started = startResearch(game, 'conv-logistics')
    expect(started.blocs.atlantic.currentResearch).toBe('conv-logistics')
    expect(started.blocs.atlantic.researchProgress).toBe(0)
    expect(() => startResearch(started, 'conv-rail')).toThrow()
    expect(() => startResearch(game, 'conv-net')).toThrow()
    expect(() => startResearch(game, 'does-not-exist')).toThrow()
  })

  it('advances progress and completes a technology', () => {
    const game = startResearch(createGame({ seed: 'RESEARCH' }), 'conv-logistics')
    const partial = advanceResearch(game, 'atlantic', 10)

    expect(partial.state.blocs.atlantic.researchProgress).toBe(10)
    expect(partial.state.blocs.atlantic.researched).not.toContain('conv-logistics')
    expect(partial.result.completed).toBe(false)
    expect(partial.result.spent).toBe(10)

    const complete = advanceResearch(partial.state, 'atlantic', 25)

    expect(complete.state.blocs.atlantic.researched).toContain('conv-logistics')
    expect(complete.state.blocs.atlantic.currentResearch).toBeNull()
    expect(complete.state.blocs.atlantic.researchProgress).toBe(0)
    expect(complete.result.completed).toBe(true)
    expect(complete.result.spent).toBe(20)
    expect(complete.state.blocs.atlantic.conventional).toBe(
      game.blocs.atlantic.conventional + 4,
    )
    expect(complete.state.blocs.atlantic.industryBonus).toBe(
      game.blocs.atlantic.industryBonus + 2,
    )
  })

  it('does nothing without a current project', () => {
    const game = createGame({ seed: 'RESEARCH' })
    const result = advanceResearch(game, 'atlantic', 10)

    expect(result.state.blocs.atlantic.currentResearch).toBeNull()
    expect(result.result.completed).toBe(false)
    expect(result.result.spent).toBe(0)
  })

  it('unlocks tier 2 after its prerequisite', () => {
    const game = startResearch(createGame({ seed: 'RESEARCH' }), 'conv-logistics')
    const complete = advanceResearch(game, 'atlantic', 30).state

    expect(canResearch(complete, 'conv-net')).toBe(true)
    expect(availableTechs(complete, 'atlantic').map((tech) => tech.id)).toContain('conv-net')
  })

  it('auto-starts research for an AI bloc', () => {
    const game = createGame({ seed: 'RESEARCH' })
    const next = autoStartResearch(game, 'union')
    const current = next.blocs.union.currentResearch

    expect(current).not.toBeNull()
    expect(availableTechs(game, 'union').map((tech) => tech.id)).toContain(current)
    expect(game.blocs.union.currentResearch).toBeNull()
  })
})
