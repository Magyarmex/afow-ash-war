import { describe, expect, it } from 'vitest'
import {
  applyEconomy,
  calculateEconomy,
  setPlayerAllocation,
  validateAllocation,
} from '../src/engine/economy'
import { createGame, DEFAULT_ALLOCATION } from '../src/engine/state'

describe('economy', () => {
  it('calculates the Atlantic starting economy', () => {
    const game = createGame({ seed: 'ECON' })
    const report = calculateEconomy(game, 'atlantic')

    expect(report.industryIncome).toBe(32)
    expect(report.researchIncome).toBe(19)
    expect(report.politicalIncome).toBe(3)
    expect(report.conventionalGain).toBe(2)
    expect(report.strategicGain).toBe(1)
    expect(report.defenseGain).toBe(1)
    expect(report.infrastructureGain).toBe(1)
    expect(report.defenseGain).toBe(report.civilDefenseGain)
  })

  it('applies income without mutating the input state', () => {
    const game = createGame({ seed: 'ECON' })
    const beforeIndustry = game.blocs.atlantic.industry
    const beforeResearch = game.blocs.atlantic.research
    const beforePolitical = game.blocs.atlantic.political

    const next = applyEconomy(game)

    expect(game.blocs.atlantic.industry).toBe(beforeIndustry)
    expect(next.blocs.atlantic.industry).toBe(beforeIndustry + 32)
    expect(next.blocs.atlantic.research).toBe(beforeResearch + 19)
    expect(next.blocs.atlantic.political).toBe(beforePolitical + 3)
    expect(next.indicators.electricity).toBeGreaterThan(game.indicators.electricity)
    expect(next.log.some((entry) => entry.kind === 'economy')).toBe(true)
  })

  it('validates allocations that must sum to 100', () => {
    expect(validateAllocation(DEFAULT_ALLOCATION)).toEqual([])
    expect(validateAllocation({ ...DEFAULT_ALLOCATION, research: 30 })).not.toEqual([])
    expect(validateAllocation({ ...DEFAULT_ALLOCATION, research: -1 })).not.toEqual([])
    expect(validateAllocation({ ...DEFAULT_ALLOCATION, research: 10, conventional: 40 })).toEqual([])
  })

  it('updates the player allocation only when valid', () => {
    const game = createGame({ seed: 'ECON' })
    const updated = setPlayerAllocation(game, {
      ...DEFAULT_ALLOCATION,
      conventional: 40,
      research: 10,
    })

    expect(updated.blocs.atlantic.allocation.conventional).toBe(40)
    expect(updated.blocs.atlantic.allocation.research).toBe(10)
    expect(game.blocs.atlantic.allocation.conventional).toBe(30)
    expect(() => setPlayerAllocation(game, { ...DEFAULT_ALLOCATION, research: 30 })).toThrow()
  })

  it('does not turn a one-percent share into free production', () => {
    const game = createGame({ seed: 'ECON' })
    const squeezed = setPlayerAllocation(game, {
      conventional: 1,
      strategic: 1,
      infrastructure: 1,
      civilDefense: 1,
      research: 96,
    })
    const report = calculateEconomy(squeezed, 'atlantic')

    expect(report.conventionalGain).toBe(0)
    expect(report.strategicGain).toBe(0)
    expect(report.defenseGain).toBe(0)
    expect(report.infrastructureGain).toBe(0)
    expect(report.researchIncome).toBeGreaterThan(0)
  })

  it('produces nothing from an empty industrial base', () => {
    const game = createGame({ seed: 'ECON' })
    for (const region of Object.values(game.regions)) {
      if (region.owner === 'atlantic') region.industry = 0
    }
    game.blocs.atlantic.industryBonus = 0
    const report = calculateEconomy(game, 'atlantic')

    expect(report.industryIncome).toBe(0)
    expect(report.conventionalGain).toBe(0)
    expect(report.strategicGain).toBe(0)
    expect(report.defenseGain).toBe(0)
    expect(report.infrastructureGain).toBe(0)
  })

  it('reduces output when owned regions lose stability', () => {
    const game = createGame({ seed: 'ECON' })
    const healthy = calculateEconomy(game, 'atlantic').industryIncome
    for (const region of Object.values(game.regions)) {
      if (region.owner === 'atlantic') region.stability = 0
    }
    const unstable = calculateEconomy(game, 'atlantic').industryIncome

    expect(unstable).toBeLessThan(healthy)
    expect(unstable).toBeGreaterThan(0)
  })
})
