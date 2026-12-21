import { lazy, Suspense, useEffect, useMemo, useRef, useState } from 'react'
import { REGION_BY_ID } from '../data/regions'
import { TECH_BY_ID } from '../data/techs'
import { EVENT_BY_ID } from '../data/events'
import {
  OPERATIONAL_BASE_MS,
  OPERATIONAL_SPEEDS,
  operationalMapState,
} from '../engine/operationalState'
import {
  cancelOperationalOrder,
  issueOperationalOrder,
  operationalActiveBattles,
  operationalPlayerUnits,
  reinforceOperationalUnit,
  setOperationalSpeed,
  tickOperationalDay,
  toggleOperationalPause,
} from '../engine/operational'
import { canIssueOrder, issueOrder, ORDER_BY_ID } from '../engine/orders'
import { calculateEconomy } from '../engine/economy'
import { applyEventChoice } from '../engine/events'
import { fieldDesign } from '../engine/design'
import type {
  GameState,
  LabProject,
  OperationalBattle,
  OperationalSpeed,
  OperationalUnit,
  OrderType,
  RegionId,
} from '../engine/types'
import { endingCue, playCue } from '../ui/audio'
import { formatDoomsday } from '../ui/format'
import { blocName, blocShortName, ownerClass } from '../ui/format'
import type { Preferences } from '../ui/preferences'
import { OperationalMap } from './OperationalMap'
import { SoundToggle } from './SoundToggle'
import '../styles/live-war.css'
import '../styles/live-campaign.css'

const ResearchModal = lazy(() =>
  import('./ResearchModal').then((module) => ({ default: module.ResearchModal })),
)
const AllocationModal = lazy(() =>
  import('./AllocationModal').then((module) => ({ default: module.AllocationModal })),
)
const EventModal = lazy(() =>
  import('./EventModal').then((module) => ({ default: module.EventModal })),
)
const EndingModal = lazy(() =>
  import('./EndingModal').then((module) => ({ default: module.EndingModal })),
)
const LogModal = lazy(() =>
  import('./LogModal').then((module) => ({ default: module.LogModal })),
)
const CodexOverlay = lazy(() =>
  import('./CodexOverlay').then((module) => ({ default: module.CodexOverlay })),
)
const LaboratoryOverlay = lazy(() =>
  import('./LaboratoryOverlay').then((module) => ({ default: module.LaboratoryOverlay })),
)
const DiplomacyOverlay = lazy(() =>
  import('./DiplomacyOverlay').then((module) => ({ default: module.DiplomacyOverlay })),
)
const TutorialOverlay = lazy(() =>
  import('./TutorialOverlay').then((module) => ({ default: module.TutorialOverlay })),
)

interface LiveCampaignRoomProps {
  game: GameState
  onChange: (next: GameState) => void
  onExit: () => void
  onNewOperation: () => void
  onOpenHelp: () => void
  saveError: string | null
  preferences: Preferences
  onPreferencesChange: (patch: Partial<Preferences>) => void
  startTutorial?: boolean
  helpOpen?: boolean
}

type OverlayKind = 'research' | 'allocation' | 'log' | null
type CommandMode = 'orders' | 'inspect'

const REGION_ORDERS: OrderType[] = [
  'fortify',
  'industrial-grant',
  'civil-defense',
  'garrison',
  'diplomatic-overture',
  'strategic-strike',
]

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

function orderSummary(unit: OperationalUnit): string {
  if (unit.strength <= 0) return 'Destroyed'
  if (unit.engagedBattleId) {
    const battle = unit.engagedBattleId.replace(/^battle-/, '')
    return `Engaged at ${regionName(battle)}`
  }
  if (!unit.order) return 'Holding position'
  const verb = unit.order.kind === 'attack' ? 'Attacking' : 'Moving to'
  return `${verb} ${regionName(unit.order.targetRegionId)} · ETA ${unit.daysToMove} day${unit.daysToMove === 1 ? '' : 's'}`
}

function rememberOnboarding(): void {
  try {
    window.localStorage.setItem('afow:onboarding', 'seen')
  } catch {
    // The Field Manual remains available even when storage is refused.
  }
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

function BattleSummary({ battle }: { battle: OperationalBattle }) {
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

export function LiveCampaignRoom({
  game,
  onChange,
  onExit,
  onNewOperation,
  onOpenHelp,
  saveError,
  preferences,
  onPreferencesChange,
  startTutorial = false,
  helpOpen = false,
}: LiveCampaignRoomProps) {
  const playerUnits = useMemo(
    () => operationalPlayerUnits(game).filter((unit) => unit.strength > 0),
    [game],
  )
  const battles = useMemo(() => operationalActiveBattles(game), [game])
  const [selectedUnitId, setSelectedUnitId] = useState<string | null>(
    () => playerUnits[0]?.id ?? null,
  )
  const [selectedRegionId, setSelectedRegionId] = useState<RegionId | null>(
    () => playerUnits[0]?.regionId ?? 'rhine',
  )
  const [commandMode, setCommandMode] = useState<CommandMode>(() =>
    game.mode === 'observer' ? 'inspect' : 'orders',
  )
  const [overlay, setOverlay] = useState<OverlayKind>(null)
  const [codexOpen, setCodexOpen] = useState(false)
  const [codexEntryId, setCodexEntryId] = useState<string | null>(null)
  const [labOpen, setLabOpen] = useState(false)
  const [diplomacyOpen, setDiplomacyOpen] = useState(false)
  const [showTutorial, setShowTutorial] = useState(
    startTutorial && game.mode !== 'observer',
  )
  const [message, setMessage] = useState<string | null>(null)
  const [showOnboarding, setShowOnboarding] = useState(() => {
    try {
      return window.localStorage.getItem('afow:onboarding') !== 'seen'
    } catch {
      return true
    }
  })
  const lastTurnRef = useRef(game.turn)
  const lastResearchedRef = useRef(game.blocs[game.playerBloc].researched.length)
  const nuclearWinterRef = useRef(Boolean(game.flags['nuclear-winter']))

  const player = game.blocs[game.playerBloc]
  const economy = calculateEconomy(game, game.playerBloc)
  const selectedUnit =
    (selectedUnitId ? game.units[selectedUnitId] : undefined) ?? playerUnits[0]
  const effectiveSelectedUnitId = selectedUnit?.id ?? null
  const selectedRegion = selectedRegionId ? game.regions[selectedRegionId] : undefined
  const selectedRegionOwner = selectedRegion?.owner ?? 'neutral'
  const selectedBattle = selectedRegionId
    ? battles.find((battle) => battle.regionId === selectedRegionId)
    : undefined
  const selectedRegionUnits = selectedRegionId
    ? Object.values(game.units)
        .filter((unit) => unit.regionId === selectedRegionId && unit.strength > 0)
        .sort((a, b) => a.id.localeCompare(b.id))
    : []
  const ownedCount = Object.values(game.regions).filter(
    (region) => region.owner === game.playerBloc,
  ).length
  const logEntries = [...game.log].slice(-8).reverse()
  const pendingEvent = game.events.pending[0] ?? null
  const isObserver = game.mode === 'observer'
  const isRunning = game.phase === 'orders' && !game.operational.paused
  const hasOverlay =
    overlay !== null ||
    codexOpen ||
    labOpen ||
    diplomacyOpen ||
    helpOpen ||
    game.phase !== 'orders'

  useEffect(() => {
    if (!game.live || game.phase !== 'orders' || game.operational.paused) return
    if (hasOverlay) return
    const timer = window.setTimeout(
      () => onChange(tickOperationalDay(game)),
      Math.round(OPERATIONAL_BASE_MS / game.operational.speed),
    )
    return () => window.clearTimeout(timer)
  }, [game, onChange, hasOverlay])

  useEffect(() => {
    if (pendingEvent) playCue('event')
  }, [pendingEvent])

  useEffect(() => {
    if (!isObserver || game.phase !== 'event' || !pendingEvent) return
    const event = EVENT_BY_ID[pendingEvent]
    const choice = event?.choices[0]
    if (!choice) return
    try {
      onChange(applyEventChoice(game, pendingEvent, choice.id))
    } catch {
      // An unreadable archive event stays on screen rather than stalling the clock.
    }
  }, [game, isObserver, onChange, pendingEvent])

  useEffect(() => {
    if (game.phase === 'ended' && game.ending) playCue(endingCue(game.ending.id))
  }, [game.phase, game.ending])

  useEffect(() => {
    if (game.turn > lastTurnRef.current) playCue('turn')
    lastTurnRef.current = game.turn
  }, [game.turn])

  useEffect(() => {
    if (game.flags['nuclear-winter'] && !nuclearWinterRef.current) {
      nuclearWinterRef.current = true
      playCue('warning')
      setMessage('Nuclear winter has begun. Food, medical capacity, and power are falling.')
    }
  }, [game.flags])

  useEffect(() => {
    const researched = game.blocs[game.playerBloc].researched
    if (researched.length > lastResearchedRef.current) {
      const completed = researched[researched.length - 1]
      playCue('research-complete')
      setMessage(`Research complete: ${TECH_BY_ID[completed]?.name ?? completed}.`)
    }
    lastResearchedRef.current = researched.length
  }, [game.blocs, game.playerBloc])

  useEffect(() => {
    if (!message) return
    const timer = window.setTimeout(() => setMessage(null), 4000)
    return () => window.clearTimeout(timer)
  }, [message])

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.code !== 'Space') return
      const target = event.target as HTMLElement | null
      if (target?.closest('button, input, textarea, select, [role="button"]')) return
      if (target?.isContentEditable) return
      if (hasOverlay || game.phase === 'ended') return
      event.preventDefault()
      onChange(toggleOperationalPause(game))
      playCue('toggle')
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [game, hasOverlay, onChange])

  const announce = (next: GameState) => {
    setMessage(next.log[next.log.length - 1]?.message ?? null)
  }

  const handlePause = () => {
    onChange(toggleOperationalPause(game))
    playCue('toggle')
  }

  const handleSpeed = (speed: OperationalSpeed) => {
    onChange(setOperationalSpeed(game, speed))
    playCue('select')
  }

  const handleUnitSelect = (unitId: string) => {
    const unit = game.units[unitId]
    if (!unit) return
    setSelectedUnitId(unitId)
    setSelectedRegionId(unit.regionId)
    playCue('select')
  }

  const handleRegionSelect = (regionId: RegionId) => {
    setSelectedRegionId(regionId)
    if (isObserver || commandMode === 'inspect' || !effectiveSelectedUnitId) {
      const friendly = Object.values(game.units).find(
        (unit) =>
          unit.regionId === regionId &&
          unit.bloc === game.playerBloc &&
          unit.strength > 0,
      )
      if (friendly) setSelectedUnitId(friendly.id)
      playCue('select')
      return
    }
    const unit = game.units[effectiveSelectedUnitId]
    if (!unit || unit.bloc !== game.playerBloc) return
    try {
      const next = issueOperationalOrder(game, effectiveSelectedUnitId, regionId)
      onChange(next)
      announce(next)
      playCue('order')
    } catch (caught) {
      playCue('error')
      setMessage(caught instanceof Error ? caught.message : 'The order could not be issued.')
    }
  }

  const handleFrontSelect = (regionId: RegionId) => {
    setSelectedRegionId(regionId)
    const friendly = Object.values(game.units).find(
      (unit) =>
        unit.regionId === regionId &&
        unit.bloc === game.playerBloc &&
        unit.strength > 0,
    )
    if (friendly) setSelectedUnitId(friendly.id)
    playCue('select')
  }

  const handleHold = () => {
    if (isObserver) return
    if (!effectiveSelectedUnitId) return
    try {
      const next = cancelOperationalOrder(game, effectiveSelectedUnitId)
      onChange(next)
      announce(next)
      playCue('order')
    } catch (caught) {
      playCue('error')
      setMessage(caught instanceof Error ? caught.message : 'The order could not be cancelled.')
    }
  }

  const handleReinforce = () => {
    if (isObserver) return
    if (!effectiveSelectedUnitId) return
    try {
      const next = reinforceOperationalUnit(game, effectiveSelectedUnitId)
      onChange(next)
      announce(next)
      playCue('order')
    } catch (caught) {
      playCue('error')
      setMessage(caught instanceof Error ? caught.message : 'The formation could not be reinforced.')
    }
  }

  const handleRegionOrder = (orderType: OrderType) => {
    if (isObserver) return
    if (!selectedRegionId) return
    const check = canIssueOrder(game, orderType, selectedRegionId)
    if (!check.ok) {
      playCue('error')
      setMessage(check.reason ?? 'That order is not available.')
      return
    }
    try {
      const next = issueOrder(game, orderType, selectedRegionId)
      onChange(next)
      announce(next)
      playCue('order')
    } catch (caught) {
      playCue('error')
      setMessage(caught instanceof Error ? caught.message : 'The order could not be issued.')
    }
  }

  const handleEventChange = (next: GameState) => {
    onChange(next)
    playCue('event-resolve')
  }

  const handleFieldDesign = (project: LabProject) => {
    const next = fieldDesign(game, project)
    onChange(next)
    setMessage(`Design fielded: ${project.name || 'Untitled project'}.`)
    playCue('research-complete')
  }

  const openResearch = () => {
    setOverlay('research')
    playCue('select')
  }

  const openEconomy = () => {
    setOverlay('allocation')
    playCue('select')
  }

  const openCodex = (entryId?: string) => {
    setCodexEntryId(entryId ?? null)
    setCodexOpen(true)
    playCue('archive')
  }

  const closeTutorial = () => {
    setShowTutorial(false)
    try {
      window.localStorage.setItem('afow:tutorial', 'complete')
    } catch {
      // Completion is best-effort.
    }
  }

  const modeLabel = {
    alternate: 'Alternate History',
    historical: 'Historical Campaign',
    sandbox: 'Sandbox',
    observer: 'Observer',
  }[game.mode]

  return (
    <main className="game-root live-war live-campaign">
      <header className="game-topbar live-war__topbar">
        <div className="game-brand">
          <span className="game-brand__mark">AFOW</span>
          <div>
            <strong>
              The Living War <span className="live-war__badge">Live</span>
            </strong>
            <span>
              Operational command / {blocName(game.playerBloc)} / {modeLabel}
            </span>
          </div>
        </div>

        <div
          className="live-war__clock"
          aria-label="Operational clock"
          data-tutorial="hud-clock"
        >
          <div className="live-war__date">
            <span>{formatDate(game.operational.day)}</span>
            <strong>
              Day {game.operational.day} / {game.operational.maxDays}
            </strong>
            <small>
              Week {Math.min(game.maxTurns, Math.ceil(game.operational.day / 7))} · Doomsday{' '}
              {formatDoomsday(game.clock.doomsday)}
            </small>
          </div>
          <div className="live-war__speed" role="group" aria-label="Clock controls">
            <button
              type="button"
              className="live-war__pause"
              data-cue="toggle"
              data-tutorial="end-turn"
              onClick={handlePause}
              disabled={game.phase === 'ended'}
            >
              {game.phase === 'ended' ? 'Ended' : isRunning ? 'Pause' : 'Resume'}
            </button>
            {OPERATIONAL_SPEEDS.map((speed) => (
              <button
                key={speed}
                type="button"
                className={game.operational.speed === speed ? 'is-active' : undefined}
                aria-pressed={game.operational.speed === speed}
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
            data-cue="back"
            onClick={onExit}
          >
            Title
          </button>
        </div>
      </header>

      <nav className="game-nav live-campaign__nav" aria-label="Command sections">
        <button
          type="button"
          className="game-nav__item"
          data-cue="select"
          data-tutorial="research"
          onClick={openResearch}
          disabled={isObserver || game.phase !== 'orders'}
        >
          Research
        </button>
        <button
          type="button"
          className="game-nav__item"
          data-cue="select"
          onClick={() => {
            setLabOpen(true)
            playCue('select')
          }}
          disabled={isObserver || game.phase !== 'orders'}
        >
          Design Bureau{game.fieldedDesigns.length > 0 ? ` · ${game.fieldedDesigns.length}` : ''}
        </button>
        <button
          type="button"
          className="game-nav__item"
          data-cue="select"
          onClick={() => {
            setDiplomacyOpen(true)
            playCue('select')
          }}
          disabled={isObserver || game.phase !== 'orders'}
        >
          Diplomacy
        </button>
        <button
          type="button"
          className="game-nav__item"
          data-cue="select"
          data-tutorial="economy"
          onClick={openEconomy}
          disabled={isObserver || game.phase !== 'orders'}
        >
          Economy
        </button>
        <button
          type="button"
          className="game-nav__item"
          data-cue="archive"
          onClick={() => openCodex()}
        >
          Field Archive
        </button>
        <button
          type="button"
          className="game-nav__item"
          data-cue="select"
          onClick={() => {
            setOverlay('log')
            playCue('select')
          }}
        >
          Field Log
        </button>
        <button
          type="button"
          className="game-nav__item"
          data-cue="help"
          onClick={onOpenHelp}
        >
          Field Manual
        </button>
      </nav>

      <p className="game-alert game-alert--info live-war__hint" role="status">
        {isObserver ? (
          <>
            <strong>Observer mode:</strong> the AI commands every bloc. Pause or change the speed
            to watch; archive events resolve automatically.
          </>
        ) : (
          <>
            <strong>Live campaign:</strong> select a formation, then click a region. Click a
            rival region to attack and your own region to move. Switch to Inspect to read the map
            without issuing an order. Press Space to pause; an open overlay holds the clock.
          </>
        )}
      </p>

      {saveError ? (
        <p className="game-alert game-alert--error" role="alert">
          {saveError}
        </p>
      ) : null}

      <section className="live-campaign__hud" aria-label="Strategic status">
        <div>
          <span className="live-campaign__hud-label">Industry</span>
          <strong>{player.industry}</strong>
          <small>+{economy.industryIncome}/week</small>
        </div>
        <div>
          <span className="live-campaign__hud-label">Research</span>
          <strong>{player.research}</strong>
          <small>+{economy.researchIncome}/week</small>
        </div>
        <div>
          <span className="live-campaign__hud-label">Political</span>
          <strong>{player.political}</strong>
          <small>+{economy.politicalIncome}/week</small>
        </div>
        <div>
          <span className="live-campaign__hud-label">Stability</span>
          <strong>{player.stability}</strong>
          <small>{player.stability >= 50 ? 'Holding' : 'Under strain'}</small>
        </div>
        <div>
          <span className="live-campaign__hud-label">Conventional</span>
          <strong>{player.conventional}</strong>
          <small>Replacement pool</small>
        </div>
        <div>
          <span className="live-campaign__hud-label">Strategic</span>
          <strong>{player.strategic}</strong>
          <small>{game.clock.escalation} escalation</small>
        </div>
        <div>
          <span className="live-campaign__hud-label">Regions</span>
          <strong>{ownedCount}</strong>
          <small>{playerUnits.length} formations</small>
        </div>
      </section>

      {showOnboarding && !showTutorial ? (
        <div className="live-campaign__onboarding" role="status">
          <span>
            {isObserver
              ? 'Observer mode is running. The AI controls every bloc; you may pause, change speed, and read the archive.'
              : 'New command? The Field Manual explains the clock, direct orders, research, design, and diplomacy.'}
          </span>
          <button
            type="button"
            className="stamp-button stamp-button--ghost"
            data-cue="help"
            onClick={() => {
              rememberOnboarding()
              setShowOnboarding(false)
              onOpenHelp()
            }}
          >
            Open manual
          </button>
          <button
            type="button"
            className="stamp-button stamp-button--ghost"
            data-cue="back"
            onClick={() => {
              rememberOnboarding()
              setShowOnboarding(false)
            }}
          >
            Dismiss
          </button>
        </div>
      ) : null}

      <div className="war-room__body live-war__body">
        <aside className="region-rail live-war__rail" aria-label="Formations and fronts">
          <div className="region-rail__header">
            <div>
              <p className="section-kicker">Order of battle</p>
              <strong>
                {playerUnits.length} {isObserver ? 'controlled' : 'friendly'} formations
              </strong>
            </div>
            <span className="region-rail__hint">Live</span>
          </div>

          <div className="live-war__rail-section">
            <p className="section-kicker">
              {isObserver ? 'Controlled formations' : 'Friendly formations'}
            </p>
            <div className="live-unit-list">
              {playerUnits.length === 0 ? (
                <p className="empty-note">No friendly formations remain.</p>
              ) : (
                playerUnits.map((unit) => (
                  <button
                    key={unit.id}
                    type="button"
                    className={
                      effectiveSelectedUnitId === unit.id
                        ? 'live-unit-button is-selected'
                        : 'live-unit-button'
                    }
                    aria-pressed={effectiveSelectedUnitId === unit.id}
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
                  No active battles. Move a formation to the front and click a rival region.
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

          <div className="live-campaign__objective">
            <p className="section-kicker">Campaign objective</p>
            <p>
              Hold the coalition together and reach a survivable ending. The war is not won by
              the map alone.
            </p>
          </div>
        </aside>

        <section
          className="map-panel"
          aria-label="Operational map"
          data-tutorial="map"
        >
          <header className="map-panel__header">
            <div>
              <p className="section-kicker">Operational map / live</p>
              <h2>{selectedRegion?.name ?? 'Select a region'}</h2>
            </div>
            <div className="map-panel__meta">
              <span>{blocName(selectedRegionOwner)}</span>
              <span>
                {battles.length} active battle{battles.length === 1 ? '' : 's'}
              </span>
            </div>
          </header>
          <div className="map-panel__canvas">
            <OperationalMap
              state={operationalMapState(game)}
              selectedRegionId={selectedRegionId}
              selectedUnitId={effectiveSelectedUnitId}
              onSelectRegion={handleRegionSelect}
              onSelectUnit={handleUnitSelect}
              onSelectBattle={handleFrontSelect}
            />
            <div className="map-panel__overlay" aria-hidden="true">
              <span>
                {ownedCount} regions / {playerUnits.length} formations
              </span>
              <span>{isRunning ? 'Clock running' : 'Clock paused'}</span>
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
            {!isObserver ? (
              <div className="live-campaign__mode" role="group" aria-label="Map click mode">
                <button
                  type="button"
                  className={commandMode === 'orders' ? 'is-active' : undefined}
                  aria-pressed={commandMode === 'orders'}
                  onClick={() => setCommandMode('orders')}
                >
                  Orders
                </button>
                <button
                  type="button"
                  className={commandMode === 'inspect' ? 'is-active' : undefined}
                  aria-pressed={commandMode === 'inspect'}
                  onClick={() => setCommandMode('inspect')}
                >
                  Inspect
                </button>
              </div>
            ) : null}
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
            <section className="live-unit-card" data-tutorial="orders">
              {selectedUnit ? (
                <>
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
                  {!isObserver ? (
                  <div className="live-unit-card__actions">
                    <button
                      type="button"
                      className="stamp-button stamp-button--ghost"
                      data-cue="order"
                      disabled={
                        selectedUnit.bloc !== game.playerBloc ||
                        selectedUnit.strength <= 0 ||
                        selectedUnit.engagedBattleId !== null
                      }
                      onClick={handleHold}
                    >
                      Hold position
                    </button>
                    <button
                      type="button"
                      className="stamp-button stamp-button--ghost"
                      data-cue="order"
                      disabled={
                        selectedUnit.bloc !== game.playerBloc ||
                        selectedUnit.strength <= 0 ||
                        selectedUnit.engagedBattleId !== null ||
                        player.conventional < 2
                      }
                      onClick={handleReinforce}
                    >
                      Reinforce · 2 conv.
                    </button>
                  </div>
                  ) : null}
                </>
              ) : (
                <p className="empty-note">
                  Select a friendly formation on the map or in the order of battle.
                </p>
              )}
            </section>

            <section className="live-region-card">
              <p className="section-kicker">Region file</p>
              <h3>{selectedRegion?.name ?? 'No region selected'}</h3>
              {selectedRegion ? (
                <>
                  <p className="live-region-card__meta">
                    {blocName(selectedRegionOwner)} · {selectedRegion.terrain} · strategic value{' '}
                    {selectedRegion.strategicValue} · garrison {selectedRegion.garrison} ·
                    fortification {selectedRegion.fortification}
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

                  {!isObserver ? (
                  <div className="live-campaign__region-orders">
                    <p className="section-kicker">Region orders</p>
                    <p className="live-campaign__small">
                      Immediate orders cost political capital. Unit movement and combat run on
                      the clock.
                    </p>
                    <div className="live-campaign__order-grid">
                      {REGION_ORDERS.map((orderType) => {
                        const definition = ORDER_BY_ID[orderType]
                        const check = canIssueOrder(game, orderType, selectedRegion.id)
                        return (
                          <button
                            key={orderType}
                            type="button"
                            className="live-campaign__order"
                            data-cue="order"
                            disabled={!check.ok}
                            title={check.ok ? definition.effect : check.reason}
                            onClick={() => handleRegionOrder(orderType)}
                          >
                            <span>{definition.name}</span>
                            <small>{definition.cost} political</small>
                          </button>
                        )
                      })}
                    </div>
                  </div>
                  ) : null}
                </>
              ) : (
                <p className="empty-note">Select a region on the map to open its file.</p>
              )}
            </section>

            <section className="live-log">
              <p className="section-kicker">Dispatches</p>
              <ul>
                {logEntries.map((entry, index) => (
                  <li key={`${entry.turn}-${entry.kind}-${index}`}>
                    <span>T{entry.turn}</span>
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

      {game.phase === 'event' && !isObserver ? (
        <Suspense fallback={null}>
          <EventModal game={game} onChange={handleEventChange} onOpenCodex={openCodex} />
        </Suspense>
      ) : null}

      {game.phase === 'ended' ? (
        <Suspense fallback={null}>
          <EndingModal game={game} onTitle={onExit} onNewOperation={onNewOperation} />
        </Suspense>
      ) : null}

      {overlay === 'research' ? (
        <Suspense fallback={null}>
          <ResearchModal
            game={game}
            onChange={onChange}
            onClose={() => setOverlay(null)}
            onOpenCodex={openCodex}
          />
        </Suspense>
      ) : null}
      {overlay === 'allocation' ? (
        <Suspense fallback={null}>
          <AllocationModal
            game={game}
            onChange={onChange}
            onClose={() => setOverlay(null)}
          />
        </Suspense>
      ) : null}
      {overlay === 'log' ? (
        <Suspense fallback={null}>
          <LogModal game={game} onClose={() => setOverlay(null)} />
        </Suspense>
      ) : null}

      {codexOpen ? (
        <Suspense fallback={null}>
          <CodexOverlay
            onClose={() => {
              setCodexOpen(false)
              setCodexEntryId(null)
            }}
            initialEntryId={codexEntryId}
          />
        </Suspense>
      ) : null}

      {labOpen ? (
        <Suspense fallback={null}>
          <LaboratoryOverlay
            onClose={() => setLabOpen(false)}
            campaign={{
              research: player.research,
              industry: player.industry,
              fielded: game.fieldedDesigns,
              onField: handleFieldDesign,
            }}
          />
        </Suspense>
      ) : null}

      {diplomacyOpen ? (
        <Suspense fallback={null}>
          <DiplomacyOverlay
            game={game}
            onChange={onChange}
            onClose={() => setDiplomacyOpen(false)}
          />
        </Suspense>
      ) : null}

      {showTutorial ? (
        <Suspense fallback={null}>
          <TutorialOverlay
            game={game}
            onClose={closeTutorial}
            onOpenResearch={openResearch}
            onOpenEconomy={openEconomy}
            onOpenManual={onOpenHelp}
            onEndTurn={() => {
              if (game.operational.paused) handlePause()
            }}
            onCloseOverlays={() => setOverlay(null)}
          />
        </Suspense>
      ) : null}
    </main>
  )
}
