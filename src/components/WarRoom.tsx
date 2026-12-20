import { lazy, Suspense, useEffect, useMemo, useState } from 'react'
import { PLAYABLE_BLOCS } from '../data/blocs'
import { TECH_BY_ID } from '../data/techs'
import { calculateEconomy } from '../engine/economy'
import { advanceObserver } from '../engine/ai'
import { militaryPower } from '../engine/state'
import { endTurn } from '../engine/turn'
import { playCue } from '../ui/audio'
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
import { AllocationModal } from './AllocationModal'
import { BlocEmblem, type Bloc } from './BlocEmblems'
import { DoomsdayDial } from './DoomsdayDial'
import { EndingModal } from './EndingModal'
import { EventModal } from './EventModal'
import { LogModal } from './LogModal'
import { OrderPanel } from './OrderPanel'
import { RegionDossier } from './RegionDossier'
import { ResearchModal } from './ResearchModal'
import { WorldMap } from './WorldMap'

const CodexOverlay = lazy(() =>
  import('./CodexOverlay').then((module) => ({ default: module.CodexOverlay })),
)
const LaboratoryOverlay = lazy(() =>
  import('./LaboratoryOverlay').then((module) => ({ default: module.LaboratoryOverlay })),
)

interface WarRoomProps {
  game: GameState
  onChange: (next: GameState) => void
  onExit: () => void
  onNewOperation: () => void
  onOpenHelp: () => void
  saveError: string | null
}

type ModalKind = 'research' | 'allocation' | 'log' | null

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

export function WarRoom({
  game,
  onChange,
  onExit,
  onNewOperation,
  onOpenHelp,
  saveError,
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
  const [showOnboarding, setShowOnboarding] = useState(() => {
    try {
      return window.localStorage.getItem('afow:onboarding') !== 'seen'
    } catch {
      return true
    }
  })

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
    if (game.mode !== 'observer' || observerPaused || game.phase === 'ended') return
    const timer = window.setTimeout(() => {
      onChange(advanceObserver(game))
    }, 650)
    return () => window.clearTimeout(timer)
  }, [game, observerPaused, onChange])

  const pendingEvent = game.events.pending[0] ?? null
  useEffect(() => {
    if (pendingEvent) playCue('event')
  }, [pendingEvent])

  useEffect(() => {
    if (game.phase === 'ended') playCue('warning')
  }, [game.phase])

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

  const handleEndTurn = () => {
    if (game.phase !== 'orders') return
    try {
      setActionError(null)
      onChange(endTurn(game))
      playCue('turn')
    } catch (caught) {
      setActionError(caught instanceof Error ? caught.message : 'The turn could not be resolved.')
    }
  }

  const openCodex = (entryId?: string | null) => {
    setCodexEntryId(entryId ?? null)
    setCodexOpen(true)
  }

  const dismissOnboarding = () => {
    try {
      window.localStorage.setItem('afow:onboarding', 'seen')
    } catch {
      // The manual remains available even when the browser refuses storage.
    }
    setShowOnboarding(false)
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
          <button type="button" className="game-nav__item" onClick={() => setModal('research')}>
            Research
          </button>
          <button type="button" className="game-nav__item" onClick={() => setModal('allocation')}>
            Economy
          </button>
          <button type="button" className="game-nav__item" onClick={() => setModal('log')}>
            Field Log
          </button>
          <button type="button" className="game-nav__item" onClick={() => openCodex()}>
            Field Archive
          </button>
          <button type="button" className="game-nav__item" onClick={() => setLabOpen(true)}>
            Laboratory
          </button>
          <button type="button" className="game-nav__item" onClick={onOpenHelp}>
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
              onClick={() => setObserverPaused((current) => !current)}
            >
              {observerPaused ? 'Resume observer' : 'Pause observer'}
            </button>
          ) : null}
          <button type="button" className="stamp-button stamp-button--ghost" onClick={onExit}>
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
              onClick={handleEndTurn}
              disabled={game.phase !== 'orders'}
            >
              End turn
            </button>
          )}
        </div>
      </header>

      <section className="game-hud" aria-label="Command status">
        <div className="hud-bloc">
          <BlocEmblem bloc={game.playerBloc as Bloc} />
          <div>
            <span>Commanding</span>
            <strong>{blocName(game.playerBloc)}</strong>
          </div>
        </div>
        <div className="hud-stat">
          <span>Industry</span>
          <strong>{player.industry}</strong>
          <small>+{economy.industryIncome} / turn</small>
        </div>
        <div className="hud-stat">
          <span>Research</span>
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
            onClick={() => setModal('research')}
          >
            {currentTech ? currentTech.name : 'Choose a project'}
          </button>
          <small>
            {currentTech ? `${player.researchProgress} / ${currentTech.cost} points` : 'Research idle'}
          </small>
        </div>
        <div className="hud-clock">
          <DoomsdayDial minutes={game.clock.doomsday} />
          <div>
            <span>Doomsday Clock</span>
            <strong>{formatDoomsday(game.clock.doomsday)}</strong>
            <small>{formatCountdown(game.clock.doomsday)}</small>
          </div>
        </div>
      </section>

      {saveError || actionError ? (
        <p className="game-alert" role="alert">
          {actionError ?? `Autosave failed: ${saveError}`}
        </p>
      ) : null}
      {showOnboarding && game.turn === 1 && game.phase === 'orders' ? (
        <div className="game-alert game-alert--info onboarding-alert" role="status">
          <span>
            New command? The Field Manual explains the turn loop, map controls, keyboard shortcuts,
            and display settings.
          </span>
          <span className="onboarding-alert__actions">
            <button type="button" className="stamp-button" onClick={onOpenHelp}>
              Open manual
            </button>
            <button
              type="button"
              className="stamp-button stamp-button--ghost"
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
                    onClick={() => setSelectedRegionId(region.id)}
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

        <section className="map-panel" aria-label="World map">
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
            <WorldMap
              state={game}
              selectedRegionId={selectedRegionId}
              onSelectRegion={setSelectedRegionId}
            />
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

        <aside className="right-panel" aria-label="Region dossier and orders">
          <RegionDossier
            game={game}
            regionId={selectedRegionId}
            onSelectRegion={setSelectedRegionId}
            onOpenCodex={openCodex}
          />
          {game.mode === 'observer' ? (
            <section className="orders">
              <header className="orders__header">
                <div>
                  <p className="section-kicker">Orders / observer</p>
                  <h2>AI command</h2>
                </div>
              </header>
              <p className="orders__notice">
                The observer watches every bloc. Pause auto-run to inspect the map; orders remain
                with the AI.
              </p>
            </section>
          ) : (
            <OrderPanel game={game} regionId={selectedRegionId} onChange={onChange} />
          )}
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
        <ResearchModal
          game={game}
          onChange={onChange}
          onClose={() => setModal(null)}
          onOpenCodex={(entryId) => {
            setModal(null)
            openCodex(entryId)
          }}
        />
      ) : null}
      {modal === 'allocation' ? (
        <AllocationModal game={game} onChange={onChange} onClose={() => setModal(null)} />
      ) : null}
      {modal === 'log' ? <LogModal game={game} onClose={() => setModal(null)} /> : null}
      {game.phase === 'event' ? (
        <EventModal game={game} onChange={onChange} onOpenCodex={openCodex} />
      ) : null}
      {game.phase === 'ended' ? (
        <EndingModal game={game} onTitle={onExit} onNewOperation={onNewOperation} />
      ) : null}
      {codexOpen ? (
        <Suspense fallback={null}>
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
        <Suspense fallback={null}>
          <LaboratoryOverlay onClose={() => setLabOpen(false)} />
        </Suspense>
      ) : null}
    </main>
  )
}
