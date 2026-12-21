import { lazy, Suspense, useEffect, useMemo, useRef, useState } from 'react'
import { PLAYABLE_BLOCS } from '../data/blocs'
import { EVENT_BY_ID } from '../data/events'
import { TECH_BY_ID } from '../data/techs'
import { calculateEconomy } from '../engine/economy'
import { advanceObserver } from '../engine/ai'
import { MAX_ORDERS_PER_TURN } from '../engine/orders'
import { militaryPower } from '../engine/state'
import { endTurn } from '../engine/turn'
import { endingCue, playCue } from '../ui/audio'
import { restoreUndoState } from '../ui/undo'
import type { Preferences } from '../ui/preferences'
import type {
  GameState,
  Indicators,
  RegionGroup,
  RegionId,
  RegionState,
} from '../engine/types'
import {
  blocName,
  formatCountdown,
  formatDoomsday,
  ownerClass,
  regionCode,
  regionGroupLabel,
  sandboxSummary,
  stabilityLabel,
} from '../ui/format'
import { BlocEmblem, type Bloc } from './BlocEmblems'
import { DoomsdayDial } from './DoomsdayDial'
import { SoundToggle } from './SoundToggle'

const CodexOverlay = lazy(() =>
  import('./CodexOverlay').then((module) => ({ default: module.CodexOverlay })),
)
const LaboratoryOverlay = lazy(() =>
  import('./LaboratoryOverlay').then((module) => ({ default: module.LaboratoryOverlay })),
)
const TutorialOverlay = lazy(() =>
  import('./TutorialOverlay').then((module) => ({ default: module.TutorialOverlay })),
)
const EndingModal = lazy(() =>
  import('./EndingModal').then((module) => ({ default: module.EndingModal })),
)
const EventModal = lazy(() =>
  import('./EventModal').then((module) => ({ default: module.EventModal })),
)
const LogModal = lazy(() =>
  import('./LogModal').then((module) => ({ default: module.LogModal })),
)
const WorldMap = lazy(() =>
  import('./WorldMap').then((module) => ({ default: module.WorldMap })),
)
const ResearchModal = lazy(() =>
  import('./ResearchModal').then((module) => ({ default: module.ResearchModal })),
)
const AllocationModal = lazy(() =>
  import('./AllocationModal').then((module) => ({ default: module.AllocationModal })),
)
const OrderPanel = lazy(() =>
  import('./OrderPanel').then((module) => ({ default: module.OrderPanel })),
)
const RegionDossier = lazy(() =>
  import('./RegionDossier').then((module) => ({ default: module.RegionDossier })),
)

interface WarRoomProps {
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

type ModalKind = 'research' | 'allocation' | 'log' | null
type RightTab = 'orders' | 'dossier'

const INDICATOR_ROWS: Array<{ key: keyof Indicators; label: string }> = [
  { key: 'electricity', label: 'Power' },
  { key: 'food', label: 'Food' },
  { key: 'medical', label: 'Medical' },
  { key: 'trade', label: 'Trade' },
  { key: 'government', label: 'Governance' },
  { key: 'orbital', label: 'Orbital' },
]

const GROUP_ORDER: RegionGroup[] = [
  'north-america',
  'south-america',
  'europe',
  'middle-east',
  'africa',
  'eurasia',
  'south-asia',
  'east-asia',
  'oceania',
]

function rememberOnboarding(): void {
  try {
    window.localStorage.setItem('afow:onboarding', 'seen')
  } catch {
    // The manual remains available even when the browser refuses storage.
  }
}

export function WarRoom({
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
}: WarRoomProps) {
  const [selectedRegionId, setSelectedRegionId] = useState<RegionId | null>(() => {
    return (
      Object.values(game.regions).find((region) => region.owner === game.playerBloc)?.id ?? null
    )
  })
  const [modal, setModal] = useState<ModalKind>(null)
  const [actionError, setActionError] = useState<string | null>(null)
  const [observerPaused, setObserverPaused] = useState(false)
  const [codexOpen, setCodexOpen] = useState(false)
  const [codexEntryId, setCodexEntryId] = useState<string | null>(null)
  const [labOpen, setLabOpen] = useState(false)
  const [rightTab, setRightTab] = useState<RightTab>('orders')
  const [showTutorial, setShowTutorial] = useState(startTutorial)
  const [undoStack, setUndoStack] = useState<GameState[]>([])
  const [pendingEndTurn, setPendingEndTurn] = useState(false)
  const [statusMessage, setStatusMessage] = useState<string | null>(null)
  const [showOnboarding, setShowOnboarding] = useState(() => {
    try {
      return window.localStorage.getItem('afow:onboarding') !== 'seen'
    } catch {
      return true
    }
  })
  const lastTurnRef = useRef(game.turn)
  const lastResearchedRef = useRef(game.blocs[game.playerBloc].researched.length)
  const lastPendingRef = useRef<string | null>(null)
  const nuclearWinterRef = useRef(Boolean(game.flags['nuclear-winter']))
  const rightPanelRef = useRef<HTMLElement>(null)

  const player = game.blocs[game.playerBloc]
  const economy = calculateEconomy(game, game.playerBloc)
  const currentTech = player.currentResearch ? TECH_BY_ID[player.currentResearch] : null
  const selectedRegion = selectedRegionId ? game.regions[selectedRegionId] : null
  const modeLabel = {
    alternate: 'Alternate History',
    historical: 'Historical Campaign',
    sandbox: 'Sandbox',
    observer: 'Observer',
  }[game.mode]

  useEffect(() => {
    const overlayOpen = modal !== null || codexOpen || labOpen || showTutorial || helpOpen
    if (game.mode !== 'observer' || observerPaused || overlayOpen || game.phase === 'ended') return
    const timer = window.setTimeout(() => {
      onChange(advanceObserver(game))
    }, 650)
    return () => window.clearTimeout(timer)
  }, [game, observerPaused, onChange, modal, codexOpen, labOpen, showTutorial, helpOpen])

  const pendingEvent = game.events.pending[0] ?? null
  useEffect(() => {
    if (pendingEvent) playCue('event')
  }, [pendingEvent])

  useEffect(() => {
    if (game.mode === 'observer' && lastPendingRef.current && !pendingEvent) {
      playCue('event-resolve')
      setStatusMessage('Observer: event resolved with the first choice.')
    }
    lastPendingRef.current = pendingEvent
  }, [pendingEvent, game.mode])

  useEffect(() => {
    if (game.turn > lastTurnRef.current) playCue('turn')
    lastTurnRef.current = game.turn
  }, [game.turn])

  useEffect(() => {
    if (game.phase === 'ended' && game.ending) playCue(endingCue(game.ending.id))
  }, [game.phase, game.ending])

  useEffect(() => {
    if (game.flags['nuclear-winter'] && !nuclearWinterRef.current) {
      nuclearWinterRef.current = true
      playCue('warning')
      setStatusMessage('Nuclear winter has begun. Food, medical capacity, and power are falling.')
    }
  }, [game.flags])

  useEffect(() => {
    const researched = game.blocs[game.playerBloc].researched
    if (researched.length > lastResearchedRef.current) {
      const completed = researched[researched.length - 1]
      playCue('research-complete')
      setStatusMessage(`Research complete: ${TECH_BY_ID[completed]?.name ?? completed}.`)
    }
    lastResearchedRef.current = researched.length
  }, [game.blocs, game.playerBloc])

  useEffect(() => {
    if (!statusMessage) return
    const timer = window.setTimeout(() => setStatusMessage(null), 4000)
    return () => window.clearTimeout(timer)
  }, [statusMessage])

  useEffect(() => {
    if (startTutorial) rememberOnboarding()
  }, [startTutorial])

  const regionGroups = useMemo(() => {
    const grouped = new Map<RegionGroup, RegionState[]>()
    for (const region of Object.values(game.regions)) {
      const list = grouped.get(region.group) ?? []
      list.push(region)
      grouped.set(region.group, list)
    }
    return [...grouped.entries()].sort(
      ([a], [b]) => GROUP_ORDER.indexOf(a) - GROUP_ORDER.indexOf(b),
    )
  }, [game.regions])

  const handleEndTurn = (force = false) => {
    if (game.phase !== 'orders') return
    if (!force && game.ordersThisTurn < MAX_ORDERS_PER_TURN && !pendingEndTurn) {
      setPendingEndTurn(true)
      const unused = MAX_ORDERS_PER_TURN - game.ordersThisTurn
      setStatusMessage(
        `${unused} order slot${unused === 1 ? '' : 's'} unused. Click End turn again to confirm.`,
      )
      playCue('warning')
      return
    }
    try {
      setActionError(null)
      setUndoStack([])
      const next = endTurn(game)
      onChange(next)
      setPendingEndTurn(false)
      setStatusMessage(
        next.phase === 'ended'
          ? 'Operation ended.'
          : next.phase === 'event'
            ? 'Turn resolved. An event is waiting.'
            : `Turn ${next.turn} begins.`,
      )
    } catch (caught) {
      playCue('error')
      setActionError(caught instanceof Error ? caught.message : 'The turn could not be resolved.')
    }
  }

  const handleOrderChange = (next: GameState) => {
    setUndoStack((stack) => [...stack.slice(-9), game])
    setPendingEndTurn(false)
    setStatusMessage(next.log[next.log.length - 1]?.message ?? 'Order issued.')
    onChange(next)
  }

  const handleResearchChange = (next: GameState) => {
    setPendingEndTurn(false)
    setStatusMessage('Research project started.')
    onChange(next)
  }

  const handleAllocationChange = (next: GameState) => {
    setPendingEndTurn(false)
    setStatusMessage('Industrial allocation updated.')
    onChange(next)
  }

  const undoLastOrder = () => {
    const previous = undoStack[undoStack.length - 1]
    if (!previous) return
    setUndoStack((stack) => stack.slice(0, -1))
    // Keep the RNG cursor monotonic. Undo must not turn a failed assault or
    // interception into a free reroll of the same seeded outcome.
    onChange(restoreUndoState(previous, game))
    setPendingEndTurn(false)
    setStatusMessage('Last order undone. The dice were not rewound.')
  }

  const handleSelectRegion = (regionId: RegionId, reveal = false) => {
    setSelectedRegionId(regionId)
    if (!reveal) return
    if (window.matchMedia('(max-width: 760px)').matches) {
      requestAnimationFrame(() => {
        rightPanelRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
      })
    }
  }

  const markTutorialSeen = () => {
    try {
      window.localStorage.setItem('afow:tutorial', 'seen')
    } catch {
      // The tutorial still works when storage is unavailable.
    }
  }

  const openCodex = (entryId?: string | null) => {
    setCodexEntryId(entryId ?? null)
    setCodexOpen(true)
  }

  const dismissOnboarding = () => {
    rememberOnboarding()
    setShowOnboarding(false)
  }

  const openTutorial = () => {
    setRightTab('orders')
    setShowTutorial(true)
    rememberOnboarding()
  }

  const closeTutorial = () => {
    markTutorialSeen()
    setShowTutorial(false)
  }

  return (
    <main className="game-root">
      <header className="game-topbar">
        <div className="game-brand">
          <span className="game-brand__mark">AFOW</span>
          <div>
            <strong>The Ash War</strong>
            <span>
              Strategic Command / {blocName(game.playerBloc)} / {modeLabel} / {game.seed}
            </span>
          </div>
        </div>

        <nav className="game-nav" aria-label="Command sections">
          <span className="game-nav__item is-active" aria-current="page">
            War Room
          </span>
          {game.mode !== 'observer' ? (
            <>
              <button
                type="button"
                className="game-nav__item"
                data-cue="select"
                data-tutorial="research"
                onClick={() => setModal('research')}
              >
                Research
              </button>
              <button
                type="button"
                className="game-nav__item"
                data-cue="select"
                data-tutorial="economy"
                onClick={() => setModal('allocation')}
              >
                Economy
              </button>
            </>
          ) : null}
          <button
            type="button"
            className="game-nav__item"
            data-cue="select"
            onClick={() => setModal('log')}
          >
            Field Log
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
            data-cue="archive"
            onClick={() => setLabOpen(true)}
          >
            Laboratory
          </button>
          {game.mode !== 'observer' ? (
            <button
              type="button"
              className="game-nav__item"
              data-cue="tutorial-step"
              onClick={openTutorial}
            >
              Tutorial
            </button>
          ) : null}
          <button
            type="button"
            className="game-nav__item"
            data-cue="help"
            data-tutorial="manual"
            onClick={onOpenHelp}
          >
            Field Manual
          </button>
        </nav>

        <div className="game-topbar__actions">
          <div className="game-turn">
            <span>Turn</span>
            <strong>
              {game.turn} / {game.maxTurns}
            </strong>
          </div>
          {game.mode === 'observer' ? (
            <button
              type="button"
              className="stamp-button stamp-button--ghost"
              data-cue="toggle"
              onClick={() => setObserverPaused((current) => !current)}
            >
              {observerPaused ? 'Resume observer' : 'Pause observer'}
            </button>
          ) : null}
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
          {game.mode === 'observer' ? (
            <span className="observer-status">
              {observerPaused ? 'Observer paused' : 'Observer auto-run'}
            </span>
          ) : (
            <button
              type="button"
              className="end-turn-button"
              data-sound="none"
              data-tutorial="end-turn"
              onClick={() => handleEndTurn()}
              disabled={game.phase !== 'orders'}
            >
              {pendingEndTurn ? 'Confirm end turn' : 'End turn'}
            </button>
          )}
        </div>
      </header>

      <section className="game-hud" aria-label="Command status">
        <div className="hud-bloc">
          <BlocEmblem bloc={game.playerBloc as Bloc} />
          <div>
            <span>{game.mode === 'observer' ? 'Watching' : 'Commanding'}</span>
            <strong>{blocName(game.playerBloc)}</strong>
          </div>
        </div>
        <div className="hud-stat">
          <span>Industry reserve</span>
          <strong>{player.industry}</strong>
          <small>+{economy.industryIncome} / turn</small>
        </div>
        <div className="hud-stat">
          <span>Research reserve</span>
          <strong>{player.research}</strong>
          <small>+{economy.researchIncome} / turn</small>
        </div>
        <div className="hud-stat">
          <span>Political</span>
          <strong>{player.political}</strong>
          <small>+{economy.politicalIncome} / turn</small>
        </div>
        <div className="hud-stat">
          <span>Conventional</span>
          <strong>{player.conventional}</strong>
          <small>field pool</small>
        </div>
        <div className="hud-stat">
          <span>Strategic</span>
          <strong>{player.strategic}</strong>
          <small>warheads</small>
        </div>
        <div className="hud-stat">
          <span>Stability</span>
          <strong>{player.stability}%</strong>
          <small>{stabilityLabel(player.stability)}</small>
        </div>
        <div className="hud-research">
          <span>Current project</span>
          <button
            type="button"
            className="hud-research__button"
            data-cue="select"
            data-tutorial="research"
            onClick={() => setModal('research')}
          >
            {currentTech ? currentTech.name : 'Choose a project'}
          </button>
          <small>
            {currentTech ? `${player.researchProgress} / ${currentTech.cost} points` : 'Research idle'}
          </small>
        </div>
        <div className="hud-clock" data-tutorial="hud-clock">
          <DoomsdayDial minutes={game.clock.doomsday} />
          <div>
            <span>Doomsday Clock</span>
            <strong>{formatDoomsday(game.clock.doomsday)}</strong>
            <small>{formatCountdown(game.clock.doomsday)}</small>
          </div>
        </div>
      </section>

      {actionError ? (
        <p className="game-alert" role="alert">
          {actionError}
        </p>
      ) : null}
      {saveError ? (
        <p className="game-alert" role="alert">
          Autosave failed: {saveError}
        </p>
      ) : null}
      {statusMessage ? (
        <p className="game-toast" role="status" aria-live="polite">
          {statusMessage}
        </p>
      ) : null}
      {showOnboarding && !showTutorial && game.turn === 1 && game.phase === 'orders' ? (
        <div className="game-alert game-alert--info onboarding-alert" role="status">
          <span>
            New command? Take the guided tour, or open the Field Manual for the turn loop, map
            controls, keyboard shortcuts, and display settings.
          </span>
          <span className="onboarding-alert__actions">
            <button
              type="button"
              className="stamp-button"
              data-cue="tutorial-step"
              onClick={openTutorial}
            >
              Start tutorial
            </button>
            <button
              type="button"
              className="stamp-button stamp-button--ghost"
              data-cue="help"
              onClick={onOpenHelp}
            >
              Open manual
            </button>
            <button
              type="button"
              className="stamp-button stamp-button--ghost"
              data-cue="back"
              onClick={dismissOnboarding}
            >
              Dismiss
            </button>
          </span>
        </div>
      ) : null}
      {game.flags['nuclear-winter'] ? (
        <p className="game-alert game-alert--warning" role="status">
          Nuclear winter is underway. Food, medicine, and power are draining every turn while the
          Doomsday Clock keeps moving.
        </p>
      ) : null}
      {game.mode === 'sandbox' && game.sandbox ? (
        <p className="game-alert game-alert--info" role="status">
          Sandbox overrides: {sandboxSummary(game.sandbox)}.
          {game.labProject ? ` Laboratory loadout: ${game.labProject}.` : ''}
        </p>
      ) : null}
      {game.mode === 'observer' ? (
        <p className="game-alert game-alert--info" role="status">
          Observer mode: the AI commands every bloc. {observerPaused ? 'The observer clock is paused.' : 'The campaign advances on its own.'}
        </p>
      ) : null}

      <div className="war-room__body">
        <aside className="region-rail" aria-label="Region index">
          <div className="region-rail__header">
            <div>
              <p className="section-kicker">Region index</p>
              <strong>{Object.keys(game.regions).length} regions</strong>
            </div>
            <span className="region-rail__hint">Map table</span>
          </div>
          <div className="region-rail__legend" aria-hidden="true">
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
          </div>
          <div className="region-rail__scroll">
            {regionGroups.map(([group, regions]) => (
              <div key={group} className="region-group">
                <p className="region-group__label">{regionGroupLabel(group)}</p>
                {regions.map((region) => (
                  <button
                    key={region.id}
                    type="button"
                    className={
                      region.id === selectedRegionId
                        ? 'region-index-item is-selected'
                        : 'region-index-item'
                    }
                    data-cue="select"
                    aria-pressed={region.id === selectedRegionId}
                    onClick={() => handleSelectRegion(region.id)}
                  >
                    <span
                      className={`region-index-item__dot ${ownerClass(region.owner)}`}
                      aria-hidden="true"
                    />
                    <span>{region.name}</span>
                    {region.owner === game.playerBloc ? (
                      <span className="region-index-item__you">yours</span>
                    ) : null}
                  </button>
                ))}
              </div>
            ))}
          </div>
        </aside>

        <section className="map-panel" aria-label="World map" data-tutorial="map">
          <header className="map-panel__header">
            <div>
              <p className="section-kicker">World map / region table</p>
              <h2>{selectedRegion ? selectedRegion.name : 'Select a region'}</h2>
            </div>
            <div className="map-panel__meta">
              <span>{selectedRegion ? regionCode(selectedRegion.id) : '—'}</span>
              <span>{selectedRegion ? blocName(selectedRegion.owner) : 'No region selected'}</span>
            </div>
          </header>
          <div className="map-panel__canvas">
            <Suspense
              fallback={
                <div className="map-loading" role="status">
                  Loading map…
                </div>
              }
            >
              <WorldMap
                state={game}
                selectedRegionId={selectedRegionId}
                onSelectRegion={(regionId) => handleSelectRegion(regionId, true)}
              />
            </Suspense>
            <div className="map-panel__overlay" aria-hidden="true">
              <span>48 regions / 3 commands</span>
              <span>Ownership by command</span>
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
            <span className="map-panel__hint">Select a region or its node.</span>
          </div>
        </section>

        <aside ref={rightPanelRef} className="right-panel" aria-label="Region dossier and orders">
          <div className="right-panel__tabs" role="tablist" aria-label="Region panel">
            <button
              type="button"
              role="tab"
              aria-selected={rightTab === 'orders'}
              className={rightTab === 'orders' ? 'right-panel__tab is-active' : 'right-panel__tab'}
              data-cue="select"
              data-tutorial="orders-tab"
              onClick={() => setRightTab('orders')}
            >
              Orders
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={rightTab === 'dossier'}
              className={
                rightTab === 'dossier' ? 'right-panel__tab is-active' : 'right-panel__tab'
              }
              data-cue="select"
              data-tutorial="dossier-tab"
              onClick={() => setRightTab('dossier')}
            >
              Dossier
            </button>
            <span className="right-panel__selected">
              {selectedRegion ? selectedRegion.name : 'No region selected'}
            </span>
          </div>
          <div className="right-panel__content">
            {rightTab === 'orders' ? (
              game.mode === 'observer' ? (
                <section className="orders">
                  <header className="orders__header">
                    <div>
                      <p className="section-kicker">Orders / observer</p>
                      <h2>AI command</h2>
                    </div>
                  </header>
                  <p className="orders__notice">
                    The observer watches every bloc. Pause auto-run to inspect the map; orders
                    remain with the AI.
                  </p>
                </section>
              ) : (
                <Suspense fallback={<p className="empty-note">Loading orders…</p>}>
                  <OrderPanel
                    key={selectedRegionId ?? 'none'}
                    game={game}
                    regionId={selectedRegionId}
                    onChange={handleOrderChange}
                    onUndo={undoLastOrder}
                    canUndo={undoStack.length > 0 && game.phase === 'orders'}
                  />
                </Suspense>
              )
            ) : (
              <Suspense fallback={<p className="empty-note">Loading dossier…</p>}>
                <RegionDossier
                  game={game}
                  regionId={selectedRegionId}
                  onSelectRegion={setSelectedRegionId}
                  onOpenCodex={openCodex}
                />
              </Suspense>
            )}
          </div>
        </aside>
      </div>

      <footer className="game-bottom">
        <section className="global-situation" aria-label="Global indicators">
          <header className="global-situation__header">
            <div>
              <p className="section-kicker">Global situation</p>
              <strong>Civilization indicators</strong>
            </div>
            <div className="escalation">
              <span>Escalation</span>
              <div className="escalation__segments" aria-hidden="true">
                {Array.from({ length: 10 }, (_, index) => (
                  <i
                    key={index}
                    className={
                      index < Math.round(game.clock.escalation / 10) ? 'is-filled' : undefined
                    }
                  />
                ))}
              </div>
              <strong>{game.clock.escalation}%</strong>
            </div>
            <div className="pressure-readout" aria-label="War pressure">
              <span>
                War exhaustion <strong>{game.clock.warExhaustion}%</strong>
              </span>
              <span>
                Peace Battalion <strong>{game.clock.peaceBattalion}%</strong>
              </span>
            </div>
          </header>
          <div className="indicator-grid">
            {INDICATOR_ROWS.map((indicator) => (
              <div key={indicator.key} className="indicator">
                <span className="indicator__label">{indicator.label}</span>
                <strong className="indicator__value">{game.indicators[indicator.key]}</strong>
                <span className="indicator__bar">
                  <span style={{ width: `${game.indicators[indicator.key]}%` }} />
                </span>
              </div>
            ))}
          </div>
        </section>

        <section className="bloc-cards" aria-label="Bloc balance">
          {PLAYABLE_BLOCS.map((bloc) => {
            const state = game.blocs[bloc.id]
            const regionCount = Object.values(game.regions).filter(
              (region) => region.owner === bloc.id,
            ).length
            return (
              <article
                key={bloc.id}
                className={
                  bloc.id === game.playerBloc ? 'bloc-card is-player' : 'bloc-card'
                }
              >
                <header className="bloc-card__header">
                  <BlocEmblem bloc={bloc.id as Bloc} />
                  <div>
                    <strong>{bloc.name}</strong>
                    <span>{bloc.doctrine}</span>
                  </div>
                </header>
                <dl className="bloc-card__stats">
                  <div>
                    <dt>Regions</dt>
                    <dd>{regionCount}</dd>
                  </div>
                  <div>
                    <dt>Industry</dt>
                    <dd>{state.industry}</dd>
                  </div>
                  <div>
                    <dt>Military</dt>
                    <dd>{militaryPower(game, bloc.id)}</dd>
                  </div>
                </dl>
              </article>
            )
          })}
        </section>
      </footer>

      {modal === 'research' ? (
        <Suspense
          fallback={
            <div className="loading-overlay" role="status">
              Opening Research Bureau…
            </div>
          }
        >
          <ResearchModal
            game={game}
            onChange={handleResearchChange}
            onClose={() => setModal(null)}
            onOpenCodex={(entryId) => {
              setModal(null)
              openCodex(entryId)
            }}
          />
        </Suspense>
      ) : null}
      {modal === 'allocation' ? (
        <Suspense
          fallback={
            <div className="loading-overlay" role="status">
              Opening Industrial Allocation…
            </div>
          }
        >
          <AllocationModal
            game={game}
            onChange={handleAllocationChange}
            onClose={() => setModal(null)}
          />
        </Suspense>
      ) : null}
      {modal === 'log' ? (
        <Suspense fallback={null}>
          <LogModal game={game} onClose={() => setModal(null)} />
        </Suspense>
      ) : null}
      {game.phase === 'event' && game.mode !== 'observer' && !codexOpen ? (
        <Suspense fallback={null}>
          <EventModal
            key={game.events.pending[0] ?? 'event'}
            game={game}
            onChange={onChange}
            onOpenCodex={openCodex}
          />
        </Suspense>
      ) : null}
      {game.phase === 'event' && game.mode === 'observer' ? (
        <p className="game-alert game-alert--info" role="status">
          Observer event: {pendingEvent ? EVENT_BY_ID[pendingEvent]?.title ?? 'Archive event' : 'Archive event'}.
          The observer resolves it automatically.
        </p>
      ) : null}
      {game.phase === 'ended' ? (
        <Suspense fallback={null}>
          <EndingModal game={game} onTitle={onExit} onNewOperation={onNewOperation} />
        </Suspense>
      ) : null}
      {codexOpen ? (
        <Suspense
          fallback={
            <div className="loading-overlay" role="status">
              Opening Field Archive…
            </div>
          }
        >
          <CodexOverlay
            initialEntryId={codexEntryId}
            onClose={() => {
              setCodexOpen(false)
              setCodexEntryId(null)
            }}
          />
        </Suspense>
      ) : null}
      {labOpen ? (
        <Suspense
          fallback={
            <div className="loading-overlay" role="status">
              Opening Ashworks Laboratory…
            </div>
          }
        >
          <LaboratoryOverlay onClose={() => setLabOpen(false)} />
        </Suspense>
      ) : null}
      {showTutorial && game.phase !== 'ended' ? (
        <Suspense fallback={null}>
          <TutorialOverlay
            game={game}
            onClose={closeTutorial}
            onOpenResearch={() => setModal('research')}
            onOpenEconomy={() => setModal('allocation')}
            onOpenManual={onOpenHelp}
            onEndTurn={() => handleEndTurn(true)}
            onCloseOverlays={() => setModal(null)}
          />
        </Suspense>
      ) : null}
    </main>
  )
}
