import { describe, expect, it } from 'vitest'
import {
  cancelLiveOrder,
  createLiveWar,
  issueLiveOrder,
  setLiveSpeed,
  tickLiveWar,
  toggleLivePause,
  type LiveWarState,
} from '../src/engine/liveWar'

function running(state: LiveWarState): LiveWarState {
  return toggleLivePause(state)
}

describe('live war prototype', () => {
  it('creates nine formations on the real starting map', () => {
    const state = createLiveWar()
    expect(Object.keys(state.owners)).toHaveLength(48)
    expect(Object.keys(state.units)).toHaveLength(9)
    expect(state.phase).toBe('paused')
    expect(state.day).toBe(1)
    expect(state.units['atlantic-rhine']?.regionId).toBe('rhine')
    expect(state.units['union-danubia']?.regionId).toBe('danubia')
    expect(state.owners.rhine).toBe('atlantic')
    expect(state.owners.danubia).toBe('union')
  })

  it('does not advance while paused and advances one day per tick when running', () => {
    const paused = createLiveWar()
    expect(tickLiveWar(paused)).toBe(paused)
    expect(tickLiveWar(paused).day).toBe(1)

    const active = toggleLivePause(paused)
    expect(active.phase).toBe('running')
    expect(tickLiveWar(active).day).toBe(2)
  })

  it('changes speed without changing the simulation state', () => {
    const state = createLiveWar()
    const fast = setLiveSpeed(state, 4)
    expect(fast.speed).toBe(4)
    expect(fast.day).toBe(state.day)
    expect(fast.units).toEqual(state.units)
  })

  it('moves a formation through friendly territory', () => {
    const ordered = issueLiveOrder(createLiveWar(), 'atlantic-rhine', 'albion')
    expect(ordered.units['atlantic-rhine']?.order?.kind).toBe('move')
    expect(ordered.units['atlantic-rhine']?.order?.path).toEqual(['albion'])

    const moved = tickLiveWar(running(ordered))
    expect(moved.units['atlantic-rhine']?.regionId).toBe('albion')
    expect(moved.units['atlantic-rhine']?.order).toBeNull()
  })

  it('uses a multi-step route through friendly regions', () => {
    const ordered = issueLiveOrder(createLiveWar(), 'atlantic-rhine', 'northreach')
    const unit = ordered.units['atlantic-rhine']
    expect(unit?.order?.kind).toBe('move')
    expect(unit?.order?.path.length).toBeGreaterThan(1)
    expect(unit?.order?.path[unit.order.path.length - 1]).toBe('northreach')
  })

  it('starts a battle when a formation enters an enemy region', () => {
    const ordered = issueLiveOrder(createLiveWar(), 'atlantic-rhine', 'danubia')
    expect(ordered.units['atlantic-rhine']?.order?.kind).toBe('attack')

    const afterOneDay = tickLiveWar(running(ordered))
    const battle = afterOneDay.battles['battle-danubia']
    expect(battle).toBeDefined()
    expect(battle?.attackerBloc).toBe('atlantic')
    expect(battle?.defenderBloc).toBe('union')
    expect(battle?.attackerUnits).toContain('atlantic-rhine')
    expect(battle?.defenderUnits).toContain('union-danubia')
    expect(battle?.progress).toBeGreaterThanOrEqual(0)
    expect(battle?.progress).toBeLessThanOrEqual(100)
  })

  it('prevents a defender from marching away from an active battle', () => {
    const ordered = issueLiveOrder(createLiveWar(), 'atlantic-rhine', 'danubia')
    const afterOneDay = tickLiveWar(running(ordered))
    const battle = afterOneDay.battles['battle-danubia']
    const defender = afterOneDay.units['union-danubia']
    expect(battle).toBeDefined()
    expect(defender?.engagedBattleId).toBe(battle?.id)
    expect(defender?.order).toBeNull()
  })

  it('captures a weakly defended region and changes ownership', () => {
    const state = createLiveWar()
    for (const id of Object.keys(state.units)) {
      if (state.units[id]?.bloc === 'union') delete state.units[id]
    }
    const ordered = issueLiveOrder(state, 'atlantic-rhine', 'danubia')
    let current = running(ordered)
    for (let day = 0; day < 20; day += 1) {
      current = tickLiveWar(current)
      if (current.owners.danubia === 'atlantic') break
    }
    expect(current.owners.danubia).toBe('atlantic')
    expect(current.units['atlantic-rhine']?.regionId).toBe('danubia')
  })

  it('rejects neutral targets and enemy formations', () => {
    const state = createLiveWar()
    expect(() => issueLiveOrder(state, 'atlantic-rhine', 'mediterranean')).toThrow(
      /Neutral territory/,
    )
    expect(() => issueLiveOrder(state, 'union-danubia', 'rhine')).toThrow(
      /not under your command/,
    )
  })

  it('cancels an order and puts the formation on hold', () => {
    const ordered = issueLiveOrder(createLiveWar(), 'atlantic-rhine', 'danubia')
    const cancelled = cancelLiveOrder(ordered, 'atlantic-rhine')
    expect(cancelled.units['atlantic-rhine']?.order).toBeNull()
    expect(cancelled.units['atlantic-rhine']?.stance).toBe('defensive')
  })

  it('lets the AI issue orders after the clock starts', () => {
    const state = tickLiveWar(running(createLiveWar()))
    const aiActive = Object.values(state.units).some(
      (unit) =>
        unit.bloc !== state.playerBloc && (unit.order !== null || unit.engagedBattleId !== null),
    )
    expect(aiActive).toBe(true)
  })

  it('paces the AI to one new order per bloc on each two-day pulse', () => {
    const state = tickLiveWar(running(createLiveWar()))
    for (const bloc of ['union', 'shanghai'] as const) {
      const active = Object.values(state.units).filter(
        (unit) =>
          unit.bloc === bloc &&
          (unit.order !== null || unit.engagedBattleId !== null),
      )
      expect(active.length).toBeLessThanOrEqual(1)
    }
  })

  it('is deterministic for the same seed and orders', () => {
    const first = running(issueLiveOrder(createLiveWar({ seed: 'LIVE-TEST' }), 'atlantic-rhine', 'danubia'))
    const second = running(issueLiveOrder(createLiveWar({ seed: 'LIVE-TEST' }), 'atlantic-rhine', 'danubia'))
    let a = first
    let b = second
    for (let day = 0; day < 8; day += 1) {
      a = tickLiveWar(a)
      b = tickLiveWar(b)
    }
    expect(a).toEqual(b)
  })

  it('ends on the campaign horizon, on defeat, and on territorial victory', () => {
    const timeout = createLiveWar()
    timeout.phase = 'running'
    timeout.day = timeout.maxDays
    expect(tickLiveWar(timeout).outcome).toBe('timeout')

    const defeated = createLiveWar()
    defeated.phase = 'running'
    for (const id of Object.keys(defeated.units)) {
      if (defeated.units[id]?.bloc === defeated.playerBloc) delete defeated.units[id]
    }
    expect(tickLiveWar(defeated).outcome).toBe('defeat')

    const victorious = createLiveWar()
    victorious.phase = 'running'
    let claimed = 0
    for (const regionId of Object.keys(victorious.owners)) {
      if (victorious.owners[regionId] === victorious.playerBloc) continue
      victorious.owners[regionId] = victorious.playerBloc
      claimed += 1
      if (claimed === 4) break
    }
    expect(tickLiveWar(victorious).outcome).toBe('victory')
  })
})
