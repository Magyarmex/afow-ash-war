import { describe, expect, it } from 'vitest'
import {
  applyGlobalPressureInPlace,
  civilizationOutcome,
} from '../src/engine/collapse'
import { computeEnding } from '../src/engine/ending'
import { createGame } from '../src/engine/state'

describe('civilization collapse', () => {
  it('classifies the three civilization outcomes at their thresholds', () => {
    expect(civilizationOutcome(65)).toBe('resilient')
    expect(civilizationOutcome(64)).toBe('fractured')
    expect(civilizationOutcome(40)).toBe('fractured')
    expect(civilizationOutcome(39)).toBe('collapsed')
  })

  it('attaches an outcome and epilogue to the ending report', () => {
    const game = createGame({ seed: 'COLLAPSE' })
    for (const key of Object.keys(game.indicators) as Array<keyof typeof game.indicators>) {
      game.indicators[key] = 80
    }
    expect(computeEnding(game).civilizationOutcome).toBe('resilient')

    for (const key of Object.keys(game.indicators) as Array<keyof typeof game.indicators>) {
      game.indicators[key] = 30
    }
    const ending = computeEnding(game)
    expect(ending.civilizationOutcome).toBe('collapsed')
    expect(ending.epilogue.length).toBeGreaterThan(0)
  })

  it('applies nuclear-winter, exhaustion, escalation, and severe-collapse pressure', () => {
    const game = createGame({ seed: 'COLLAPSE' })
    game.flags['nuclear-winter'] = true
    game.clock.warExhaustion = 85
    game.clock.escalation = 85
    for (const key of Object.keys(game.indicators) as Array<keyof typeof game.indicators>) {
      game.indicators[key] = 15
    }
    const food = game.indicators.food
    const medical = game.indicators.medical
    const electricity = game.indicators.electricity
    const doomsday = game.clock.doomsday
    const stability = game.blocs.atlantic.stability

    applyGlobalPressureInPlace(game)

    expect(game.indicators.food).toBe(food - 1)
    expect(game.indicators.medical).toBe(medical - 1)
    expect(game.indicators.electricity).toBe(electricity - 1)
    expect(game.clock.doomsday).toBe(doomsday - 1)
    expect(game.blocs.atlantic.stability).toBeLessThan(stability)
  })

  it('cools escalation when the Peace Battalion is strong', () => {
    const game = createGame({ seed: 'COLLAPSE' })
    game.clock.escalation = 50
    game.clock.peaceBattalion = 60

    applyGlobalPressureInPlace(game)

    expect(game.clock.escalation).toBe(49)
  })

  it('feeds broad regional failure into the global indicators', () => {
    const game = createGame({ seed: 'COLLAPSE' })
    for (const region of Object.values(game.regions)) {
      region.food = 10
      region.infrastructure = 10
      region.stability = 10
    }
    const food = game.indicators.food
    const electricity = game.indicators.electricity
    const government = game.indicators.government

    applyGlobalPressureInPlace(game)

    expect(game.indicators.food).toBe(food - 1)
    expect(game.indicators.electricity).toBe(electricity - 1)
    expect(game.indicators.government).toBe(government - 1)
  })
})
