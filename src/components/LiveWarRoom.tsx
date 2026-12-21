import { useEffect, useState } from 'react'
import { REGION_BY_ID } from '../data/regions'
import {
  LIVE_WAR_BASE_MS,
  LIVE_WAR_SPEEDS,
  cancelLiveOrder,
  createLiveWar,
  issueLiveOrder,
  liveWarActiveBattles,
  liveWarPlayerUnits,
  setLiveSpeed,
  tickLiveWar,
  toggleLivePause,
  type LiveBattle,
  type LiveUnit,
  type LiveWarSpeed,
  type LiveWarState,
} from '../engine/liveWar'
import type { RegionId } from '../engine/types'
import { blocName, blocShortName, ownerClass } from '../ui/format'
import { playCue } from '../ui/audio'
import type { Preferences } from '../ui/preferences'
import { LiveWarMap } from './LiveWarMap'
import { SoundToggle } from './SoundToggle'
import '../styles/live-war.css'

interface LiveWarRoomProps {
  onExit: () => void
  preferences: Preferences
  onPreferencesChange: (patch: Partial<Preferences>) => void
}

const START_DATE = Date.UTC(1983, 2, 1)
const dateFormatter = new Intl.DateTimeFormat('en-GB', {
  day: '2-digit',
  month: 'short',
  year: 'numeric',
  timeZone: 'UTC',
})

function formatDate(day: number): string {
  return dateFormatter.format(new Date(START_DATE + (day - 1) * 86_400_000)).toUpperCase()
}

function regionName(regionId: RegionId | null | undefined): string {
  if (!regionId) return '—'
  return REGION_BY_ID[regionId]?.name ?? regionId
}

function orderSummary(unit: LiveUnit): string {
  if (unit.strength <= 0) return 'Destroyed'
  if (unit.engagedBattleId) {
    const battle = unit.engagedBattleId.replace(/^battle-/, '')
    return `Engaged at ${regionName(battle)}`
  }
  if (!unit.order) return 'Holding position'
  const verb = unit.order.kind === 'attack' ? 'Attacking' : 'Moving to'
  return `${verb} ${regionName(unit.order.targetRegionId)} · ETA ${unit.daysToMove} day${unit.daysToMove === 1 ? '' : 's'}`
}

function StatBar({
  label,
  value,
  tone,
}: {
  label: string
  value: number
  tone?: string
}) {
  return (
    <div className="live-stat">
      <span className="live-stat__label">{label}</span>
      <strong className="live-stat__value">{Math.round(value)}</strong>
      <span className={`live-stat__bar ${tone ?? ''}`}>
        <span style={{ width: `${Math.max(0, Math.min(100, value))}%` }} />
      </span>
    </div>
  )
}

function BattleSummary({ battle }: { battle: LiveBattle }) {
  return (
    <div className="live-battle-card">
      <div className="live-battle-card__header">
        <span>Battle</span>
        <strong>{Math.round(battle.progress)}%</strong>
      </div>
      <p className="live-battle-card__sides">
        {blocShortName(battle.attackerBloc)} attacking {blocShortName(battle.defenderBloc)}
      </p>
      <div className="live-battle-card__bar">
        <span style={{ width: `${Math.max(0, Math.min(100, battle.progress))}%` }} />
      </div>
      <p className="live-battle-card__meta">
        Day {battle.days} · {battle.attackerUnits.length} attacker
        {battle.attackerUnits.length === 1 ? '' : 's'} · {battle.defenderUnits.length} defender
        {battle.defenderUnits.length === 1 ? '' : 's'}
      </p>
    </div>
  )
}

export function LiveWarRoom({
  onExit,
  preferences,
  onPreferencesChange,
}: LiveWarRoomProps) {
  const [state, setState] = useState<LiveWarState>(() => createLiveWar())
  const [selectedUnitId, setSelectedUnitId] = useState<string | null>('atlantic-rhine')
  const [selectedRegionId, setSelectedRegionId] = useState<RegionId | null>('rhine')
  const [message, setMessage] = useState<string | null>(null)

  const isRunning = state.phase === 'running'
  const playerUnits = liveWarPlayerUnits(state).filter((unit) => unit.strength > 0)
  const battles = liveWarActiveBattles(state)
  const selectedUnit = selectedUnitId ? state.units[selectedUnitId] : undefined
  const selectedRegion = selectedRegionId ? REGION_BY_ID[selectedRegionId] : undefined
  const selectedRegionOwner = selectedRegion
    ? state.owners[selectedRegion.id] ?? selectedRegion.owner
    : 'neutral'
  const selectedBattle = selectedRegionId
    ? battles.find((battle) => battle.regionId === selectedRegionId)
    : undefined
  const selectedRegionUnits = selectedRegionId
    ? Object.values(state.units)
        .filter((unit) => unit.regionId === selectedRegionId && unit.strength > 0)
        .sort((a, b) => a.id.localeCompare(b.id))
    : []
  const ownedCount = Object.values(state.owners).filter(
    (owner) => owner === state.playerBloc,
  ).length
  const logEntries = [...state.log].slice(-8).reverse()
  const outcomeLabel =
    state.outcome === 'victory'
      ? 'Victory'
      : state.outcome === 'defeat'
        ? 'Defeat'
        : 'Window closed'

  useEffect(() => {
    if (state.phase !== 'running') return
    const interval = window.setInterval(
      () => setState((current) => tickLiveWar(current)),
      Math.round(LIVE_WAR_BASE_MS / state.speed),
    )
    return () => window.clearInterval(interval)
  }, [state.phase, state.speed])

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.code !== 'Space') return
      const target = event.target as HTMLElement | null
      if (target?.closest('button, input, textarea, select, [role="button"]')) return
      if (target?.isContentEditable) return
      event.preventDefault()
      setState((current) => toggleLivePause(current))
      playCue('toggle')
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [])

  useEffect(() => {
    if (!message) return
    const timer = window.setTimeout(() => setMessage(null), 4000)
    return () => window.clearTimeout(timer)
  }, [message])

  const announce = (next: LiveWarState) => {
    setMessage(next.log[next.log.length - 1]?.message ?? null)
  }

  const handlePause = () => {
    setState((current) => toggleLivePause(current))
    playCue('toggle')
  }

  const handleSpeed = (speed: LiveWarSpeed) => {
    setState((current) => setLiveSpeed(current, speed))
    playCue('select')
  }

  const handleUnitSelect = (unitId: string) => {
    const unit = state.units[unitId]
    if (!unit) return
    setSelectedUnitId(unitId)
    setSelectedRegionId(unit.regionId)
    playCue('select')
  }

  const handleRegionSelect = (regionId: RegionId) => {
    setSelectedRegionId(regionId)
    if (!selectedUnitId) {
      const friendly = Object.values(state.units).find(
        (unit) =>
          unit.regionId === regionId &&
          unit.bloc === state.playerBloc &&
          unit.strength > 0,
      )
      if (friendly) setSelectedUnitId(friendly.id)
      return
    }
    const unit = state.units[selectedUnitId]
    if (!unit || unit.bloc !== state.playerBloc) return
    try {
      const next = issueLiveOrder(state, selectedUnitId, regionId)
      setState(next)
      announce(next)
      playCue('order')
    } catch (caught) {
      playCue('error')
      setMessage(caught instanceof Error ? caught.message : 'The order could not be issued.')
    }
  }

  const handleFrontSelect = (regionId: RegionId) => {
    setSelectedRegionId(regionId)
    const friendly = Object.values(state.units).find(
      (unit) =>
        unit.regionId === regionId &&
        unit.bloc === state.playerBloc &&
        unit.strength > 0,
    )
    if (friendly) setSelectedUnitId(friendly.id)
    playCue('select')
  }

  const handleHold = () => {
    if (!selectedUnitId) return
    try {
      const next = cancelLiveOrder(state, selectedUnitId)
      setState(next)
      announce(next)
      playCue('order')
    } catch (caught) {
      playCue('error')
      setMessage(caught instanceof Error ? caught.message : 'The order could not be cancelled.')
    }
  }

  const restart = () => {
    const next = createLiveWar()
    setState(next)
    setSelectedUnitId('atlantic-rhine')
    setSelectedRegionId('rhine')
    setMessage('Live War prototype reset. The operational clock is paused.')
    playCue('confirm')
  }

  return (
    <main className="game-root live-war">
      <header className="game-topbar live-war__topbar">
        <div className="game-brand">
          <span className="game-brand__mark">AFOW</span>
          <div>
            <strong>
              Live War <span className="live-war__badge">Prototype</span>
            </strong>
            <span>
              Operational clock / {blocName(state.playerBloc)} / {state.seed}
            </span>
          </div>
        </div>

        <div className="live-war__clock" aria-label="Operational clock">
          <div className="live-war__date">
            <span>{formatDate(state.day)}</span>
            <strong>
              Day {state.day} / {state.maxDays}
            </strong>
            <small>Week {Math.ceil(state.day / 7)}</small>
          </div>
          <div className="live-war__speed" role="group" aria-label="Clock controls">
            <button
              type="button"
              className="live-war__pause"
              data-cue="toggle"
              onClick={handlePause}
              disabled={state.phase === 'ended'}
            >
              {state.phase === 'ended' ? 'Ended' : isRunning ? 'Pause' : 'Resume'}
            </button>
            {LIVE_WAR_SPEEDS.map((speed) => (
              <button
                key={speed}
                type="button"
                className={state.speed === speed ? 'is-active' : undefined}
                aria-pressed={state.speed === speed}
                onClick={() => handleSpeed(speed)}
              >
                {speed}x
              </button>
            ))}
          </div>
        </div>

        <div className="game-topbar__actions">
          <SoundToggle
            preferences={preferences}
            onPreferencesChange={onPreferencesChange}
            compact
          />
          <button
            type="button"
            className="stamp-button stamp-button--ghost"
            data-cue="confirm"
            onClick={restart}
          >
            Restart
          </button>
          <button
            type="button"
            className="stamp-button stamp-button--ghost"
            data-cue="back"
            onClick={onExit}
          >
            Title
          </button>
        </div>
      </header>

      <p className="game-alert game-alert--info live-war__hint" role="status">
        <strong>Prototype:</strong> select a formation, then click a region. Click an enemy
        region to attack; click your own region to move. Press Space to pause. The clock is
        paused at start, and reloading resets the run.
      </p>

      <div className="war-room__body live-war__body">
        <aside className="region-rail live-war__rail" aria-label="Formations and fronts">
          <div className="region-rail__header">
            <div>
              <p className="section-kicker">Order of battle</p>
              <strong>{playerUnits.length} friendly formations</strong>
            </div>
            <span className="region-rail__hint">Live</span>
          </div>

          <div className="live-war__rail-section">
            <p className="section-kicker">Friendly formations</p>
            <div className="live-unit-list">
              {playerUnits.length === 0 ? (
                <p className="empty-note">No friendly formations remain.</p>
              ) : (
                playerUnits.map((unit) => (
                  <button
                    key={unit.id}
                    type="button"
                    className={
                      selectedUnitId === unit.id
                        ? 'live-unit-button is-selected'
                        : 'live-unit-button'
                    }
                    aria-pressed={selectedUnitId === unit.id}
                    onClick={() => handleUnitSelect(unit.id)}
                  >
                    <span className="live-unit-button__name">{unit.name}</span>
                    <span className="live-unit-button__meta">
                      {regionName(unit.regionId)} · {Math.round(unit.strength)}% · org{' '}
                      {Math.round(unit.organization)}
                    </span>
                    <span className="live-unit-button__bar">
                      <span style={{ width: `${Math.max(0, Math.min(100, unit.strength))}%` }} />
                    </span>
                  </button>
                ))
              )}
            </div>
          </div>

          <div className="live-war__rail-section live-war__rail-section--fronts">
            <p className="section-kicker">Active fronts</p>
            <div className="live-front-list">
              {battles.length === 0 ? (
                <p className="empty-note">
                  No active battles. Move a formation to the front and click an enemy region.
                </p>
              ) : (
                battles.map((battle) => (
                  <button
                    key={battle.id}
                    type="button"
                    className={
                      selectedRegionId === battle.regionId
                        ? 'live-front-button is-selected'
                        : 'live-front-button'
                    }
                    onClick={() => handleFrontSelect(battle.regionId)}
                  >
                    <span className="live-front-button__name">
                      {regionName(battle.regionId)}
                    </span>
                    <span className="live-front-button__meta">
                      {blocShortName(battle.attackerBloc)} vs {blocShortName(battle.defenderBloc)}
                    </span>
                    <span className="live-front-button__bar">
                      <span
                        style={{
                          width: `${Math.max(0, Math.min(100, battle.progress))}%`,
                        }}
                      />
                    </span>
                    <span className="live-front-button__percent">
                      {Math.round(battle.progress)}%
                    </span>
                  </button>
                ))
              )}
            </div>
          </div>
        </aside>

        <section className="map-panel" aria-label="Live war map">
          <header className="map-panel__header">
            <div>
              <p className="section-kicker">Operational map / live</p>
              <h2>{selectedRegion?.name ?? 'Select a region'}</h2>
            </div>
            <div className="map-panel__meta">
              <span>
                {selectedRegion
                  ? blocName(selectedRegionOwner)
                  : 'No region selected'}
              </span>
              <span>
                {battles.length} active battle{battles.length === 1 ? '' : 's'}
              </span>
            </div>
          </header>
          <div className="map-panel__canvas">
            <LiveWarMap
              state={state}
              selectedRegionId={selectedRegionId}
              selectedUnitId={selectedUnitId}
              onSelectRegion={handleRegionSelect}
              onSelectUnit={handleUnitSelect}
            />
            <div className="map-panel__overlay" aria-hidden="true">
              <span>
                {ownedCount} regions / {playerUnits.length} formations
              </span>
              <span>Pausable operational clock</span>
            </div>
          </div>
          <div className="map-panel__legend">
            <span>
              <i className={`legend-swatch ${ownerClass('atlantic')}`} /> Atlantic
            </span>
            <span>
              <i className={`legend-swatch ${ownerClass('union')}`} /> Union
            </span>
            <span>
              <i className={`legend-swatch ${ownerClass('shanghai')}`} /> Shanghai
            </span>
            <span>
              <i className={`legend-swatch ${ownerClass('neutral')}`} /> Neutral
            </span>
            <span className="map-panel__hint">Select a formation, then a region.</span>
          </div>
        </section>

        <aside className="right-panel live-war__panel" aria-label="Formation and region details">
          <div className="right-panel__tabs">
            <span className="live-war__panel-title">Command</span>
            <span className="right-panel__selected">
              {selectedUnit ? selectedUnit.name : 'No formation selected'}
            </span>
          </div>

          <div className="right-panel__content">
            {selectedUnit ? (
              <section className="live-unit-card">
                <header className="live-unit-card__header">
                  <div>
                    <p className="section-kicker">Selected formation</p>
                    <h2>{selectedUnit.name}</h2>
                  </div>
                  <span className={`live-unit-card__owner ${ownerClass(selectedUnit.bloc)}`}>
                    {blocShortName(selectedUnit.bloc)}
                  </span>
                </header>
                <p className="live-unit-card__order">{orderSummary(selectedUnit)}</p>
                <div className="live-unit-card__stats">
                  <StatBar label="Strength" value={selectedUnit.strength} tone="tone-amber" />
                  <StatBar
                    label="Organization"
                    value={selectedUnit.organization}
                    tone="tone-sage"
                  />
                  <StatBar label="Supply" value={selectedUnit.supply} tone="tone-amber" />
                </div>
                <div className="live-unit-card__actions">
                  <button
                    type="button"
                    className="stamp-button stamp-button--ghost"
                    data-cue="order"
                    disabled={
                      selectedUnit.bloc !== state.playerBloc ||
                      selectedUnit.strength <= 0 ||
                      selectedUnit.engagedBattleId !== null
                    }
                    onClick={handleHold}
                  >
                    Hold position
                  </button>
                </div>
              </section>
            ) : (
              <section className="live-unit-card live-unit-card--empty">
                <p className="section-kicker">No formation selected</p>
                <p>Select a friendly formation on the map or in the order of battle.</p>
              </section>
            )}

            <section className="live-region-card">
              <p className="section-kicker">Region file</p>
              <h3>{selectedRegion?.name ?? 'No region selected'}</h3>
              {selectedRegion ? (
                <>
                  <p className="live-region-card__meta">
                    {blocName(selectedRegionOwner)} · {selectedRegion.terrain} · strategic value{' '}
                    {selectedRegion.strategicValue}
                  </p>
                  {selectedBattle ? <BattleSummary battle={selectedBattle} /> : null}
                  {selectedRegionUnits.length > 0 ? (
                    <ul className="live-region-units">
                      {selectedRegionUnits.map((unit) => (
                        <li key={unit.id}>
                          <span>{unit.name}</span>
                          <strong>
                            {blocShortName(unit.bloc)} · {Math.round(unit.strength)}%
                          </strong>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="empty-note">No formations in this region.</p>
                  )}
                </>
              ) : (
                <p className="empty-note">Select a region on the map to open its file.</p>
              )}
            </section>

            <section className="live-log">
              <p className="section-kicker">Dispatches</p>
              <ul>
                {logEntries.map((entry, index) => (
                  <li key={`${entry.day}-${entry.kind}-${index}`}>
                    <span>D{entry.day}</span>
                    {entry.message}
                  </li>
                ))}
              </ul>
            </section>
          </div>
        </aside>
      </div>

      {message ? (
        <p className="game-toast" role="status" aria-live="polite">
          {message}
        </p>
      ) : null}

      {state.phase === 'ended' ? (
        <div
          className="live-war__overlay"
          role="dialog"
          aria-modal="true"
          aria-labelledby="live-war-end-title"
        >
          <div className="live-war__overlay-card">
            <p className="section-kicker">Operation ended</p>
            <h2 id="live-war-end-title">{outcomeLabel}</h2>
            <p>{state.log[state.log.length - 1]?.message}</p>
            <dl className="live-war__overlay-stats">
              <div>
                <dt>Days</dt>
                <dd>
                  {state.day} / {state.maxDays}
                </dd>
              </div>
              <div>
                <dt>Regions</dt>
                <dd>{ownedCount}</dd>
              </div>
              <div>
                <dt>Formations</dt>
                <dd>{playerUnits.length}</dd>
              </div>
            </dl>
            <div className="live-war__overlay-actions">
              <button
                type="button"
                className="stamp-button"
                data-cue="confirm"
                onClick={restart}
              >
                Run again
              </button>
              <button
                type="button"
                className="stamp-button stamp-button--ghost"
                data-cue="back"
                onClick={onExit}
              >
                Title
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </main>
  )
}
