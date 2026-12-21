import { describe, expect, it } from 'vitest'
import { applyEventChoice, emergencyLevy } from '../src/engine/events'
import { EVENT_BY_ID } from '../src/data/events'
import { createGame } from '../src/engine/state'
import { commitSupport, nextReport } from '../src/engine/field'
import {
  issueOperationalOrder,
  tickOperationalDay,
  toggleOperationalPause,
} from '../src/engine/operational'
import { deserializeSave, serializeSave } from '../src/engine/save'
import { HOME, navigate, toScreen, toMap, MAX_ZOOM } from '../src/ui/table'

const start = () => createGame({ seed: 'AFOW-1983', live: true, playerBloc: 'atlantic' })
const frontline = () => nextReport(issueOperationalOrder(start(), 'atlantic-anatolia', 'levant'))
const id = 'battle-levant'
describe('Active fronts', () => {
  it('skips quiet days and stops on first contact with the clock paused', () => {
    const ordered = issueOperationalOrder(start(), 'atlantic-anatolia', 'levant')
    const next = nextReport(ordered)
    expect(next.battles[id].days).toBe(1)
    expect(next.operational.day).toBe(2)
    expect(next.operational.paused).toBe(true)
    expect(ordered.operational.day).toBe(1)
    expect(next.battles).toEqual(tickOperationalDay(toggleOperationalPause(ordered)).battles)
  })
  it('commits once per battle, including across reloads', () => {
    const game = frontline()
    const next = commitSupport(game, id, 'push')
    expect(next.battles[id].progress).toBe(game.battles[id].progress + 18)
    expect(next.clock.escalation).toBe(game.clock.escalation + 3)
    expect(next.blocs.atlantic.conventional).toBe(game.blocs.atlantic.conventional - 5)
    expect(() => commitSupport(deserializeSave(serializeSave(next)), id, 'supply')).toThrow(
      /already/,
    )
    expect(game.battles[id].commitment).toBeUndefined()
  })
  it('resupplies the formations fighting here and honors the Atlantic discount', () => {
    const game = frontline()
    const next = commitSupport(game, id, 'supply')
    expect(next.blocs.atlantic.industry).toBe(game.blocs.atlantic.industry - 16)
    expect(next.units['atlantic-anatolia'].strength).toBe(
      game.units['atlantic-anatolia'].strength + 10,
    )
    expect(next.units['atlantic-rhine']).toEqual(game.units['atlantic-rhine'])
  })
  it('reverses progress for a defender and permits garrison interventions', () => {
    const game = frontline()
    game.playerBloc = 'union'
    game.blocs.union.industry = 24
    expect(() => commitSupport(game, id, 'supply')).toThrow(/formations/)
    const next = commitSupport(game, id, 'push')
    expect(next.battles[id].progress).toBe(game.battles[id].progress - 18)
    expect(next.blocs.union.conventional).toBe(game.blocs.union.conventional - 3)
    const rescue = commitSupport(game, id, 'evacuate')
    expect(rescue.battles[id].progress).toBe(game.battles[id].progress + 8)
    expect(rescue.indicators.medical).toBe(game.indicators.medical + 3)
  })
  it('rejects uninvolved players, observers and overspending', () => {
    const game = frontline()
    game.blocs.atlantic.industry = 1
    expect(() => commitSupport(game, id, 'supply')).toThrow(/reserves/)
    game.playerBloc = 'shanghai'
    expect(() => commitSupport(game, id, 'push')).toThrow(/front/)
    game.playerBloc = 'atlantic'
    game.mode = 'observer'
    expect(() => commitSupport(game, id, 'push')).toThrow(/front/)
    expect(nextReport(game)).toBe(game)
  })
  it('stops for weekly crises and never advances through a pending decision', () => {
    let game = start()
    for (let i = 0; i < 6 && game.operational.day < 7; i++) game = nextReport(game)
    expect(game.operational.day).toBe(7)
    expect(game.phase).toBe('event')
    expect(nextReport(game)).toBe(game)
  })
  it('shows and deducts the exact crisis shortfall penalty', () => {
    const game = start()
    game.phase = 'event'
    game.events.pending = ['grid-brownout']
    game.blocs.atlantic.industry = 7
    const repair = EVENT_BY_ID['grid-brownout'].choices[0]
    expect(emergencyLevy(game, repair.effects)).toBe(5)
    const next = applyEventChoice(game, 'grid-brownout', 'repair')
    expect(next.blocs.atlantic.industry).toBe(0)
    expect(next.blocs.atlantic.stability).toBe(game.blocs.atlantic.stability - 5)
  })
})
describe('War table', () => {
  const frame = { width: 692, height: 314 }
  it('keeps annotations pinned while panning, zooming and rotating together', () => {
    const from = { x: 214, y: 184 },
      to = { x: 286, y: 84 }
    const p = toMap(from, HOME, frame)
    const c = navigate(HOME, frame, from, to, 3.4, 82)
    const screen = toScreen(p, c, frame)
    expect(screen.x).toBeCloseTo(to.x)
    expect(screen.y).toBeCloseTo(to.y)
    expect(toMap(screen, c, frame).x).toBeCloseTo(p.x)
  })
  it('bounds zoom and pan after extreme input', () => {
    const origin = { x: 0, y: 0 }
    const c = navigate(HOME, frame, origin, { x: 1e6, y: 1e6 }, 500, 0)
    expect(c.zoom).toBe(MAX_ZOOM)
    expect(c.center).toEqual(origin)
    expect(navigate(c, frame, origin, origin, 0, 0).zoom).toBe(1)
  })
})
