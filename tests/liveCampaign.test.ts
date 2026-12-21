import { describe, expect, it } from 'vitest'
import { LAB_PRESETS } from '../src/data/lab'
import { runLiveAiCampaign } from '../src/engine/ai'
import { fieldDesign } from '../src/engine/design'
import { canIssueOrder } from '../src/engine/orders'
import { issueOperationalOrder, tickOperationalDay } from '../src/engine/operational'
import { availableTechs, startResearch } from '../src/engine/research'
import { createGame } from '../src/engine/state'
import {
  TUTORIAL_STEPS,
  tutorialBaseline,
  tutorialStepComplete,
} from '../src/ui/tutorial'

describe('live campaign integration', () => {
  it('runs a complete live AI campaign to an ending', () => {
    const state = runLiveAiCampaign('LIVE-AI-CAMPAIGN', 'atlantic', 210)

    expect(state.phase).toBe('ended')
    expect(state.ending).toBeDefined()
    expect(state.operational.day).toBeGreaterThan(0)
    expect(state.operational.day).toBeLessThanOrEqual(210)
    expect(Object.keys(state.units).length).toBeGreaterThan(0)
  })

  it('drives the nominal player bloc in observer mode', () => {
    let game = createGame({ seed: 'LIVE-OBSERVER', mode: 'observer', live: true })
    expect(game.operational.paused).toBe(false)

    game = tickOperationalDay(game)
    const playerUnits = Object.values(game.units).filter(
      (unit) => unit.bloc === game.playerBloc,
    )
    expect(
      playerUnits.some(
        (unit) => unit.order !== null || unit.engagedBattleId !== null,
      ),
    ).toBe(true)
  })

  it('completes live tutorial steps from direct orders, research, and the clock', () => {
    let game = createGame({ seed: 'LIVE-TUTORIAL', live: true })
    const ordersStep = TUTORIAL_STEPS.find((step) => step.id === 'orders')
    const researchStep = TUTORIAL_STEPS.find((step) => step.id === 'research')
    const turnStep = TUTORIAL_STEPS.find((step) => step.id === 'turn')
    expect(ordersStep).toBeDefined()
    expect(researchStep).toBeDefined()
    expect(turnStep).toBeDefined()
    if (!ordersStep || !researchStep || !turnStep) return

    const orderBaseline = tutorialBaseline(game)
    expect(tutorialStepComplete(ordersStep, game, orderBaseline)).toBe(false)
    game = issueOperationalOrder(game, 'atlantic-scandinavia', 'albion')
    expect(tutorialStepComplete(ordersStep, game, orderBaseline)).toBe(true)

    const researchBaseline = tutorialBaseline(game)
    const tech = availableTechs(game, game.playerBloc)[0]
    expect(tech).toBeDefined()
    if (!tech) return
    game = startResearch(game, tech.id)
    expect(tutorialStepComplete(researchStep, game, researchBaseline)).toBe(true)

    const turnBaseline = tutorialBaseline(game)
    game.operational.paused = false
    game = tickOperationalDay(game)
    expect(tutorialStepComplete(turnStep, game, turnBaseline)).toBe(true)
  })

  it('fields a design once and spends campaign reserves', () => {
    const game = createGame({ seed: 'LIVE-DESIGN', live: true })
    game.blocs.atlantic.research = 100
    game.blocs.atlantic.industry = 100
    const project = LAB_PRESETS[0]
    if (!project) throw new Error('Missing lab preset')
    const before = game.blocs.atlantic

    const next = fieldDesign(game, project)
    expect(next.fieldedDesigns).toContain(project.id)
    expect(next.blocs.atlantic.research).toBeLessThan(before.research)
    expect(next.blocs.atlantic.industry).toBeLessThan(before.industry)
    expect(next.blocs.atlantic.conventional).toBeGreaterThan(before.conventional)
    expect(() => fieldDesign(next, project)).toThrow(/already been fielded/)
  })

  it('blocks a strategic strike against a nation under a standing pact', () => {
    const game = createGame({ seed: 'LIVE-PACT-STRIKE', live: true })
    game.diplomacy.pacts.union.ceasefireUntil = game.operational.day + 10

    const check = canIssueOrder(game, 'strategic-strike', 'caucasus')
    expect(check.ok).toBe(false)
    expect(check.reason).toMatch(/pact/)
  })
})
