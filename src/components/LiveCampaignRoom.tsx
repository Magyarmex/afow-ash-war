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
  previewRoute,
  rebuildFormation,
  REBUILD_COST,
  routeDays,
  setOperationalSpeed,
  tickOperationalDay,
  toggleOperationalPause,
} from '../engine/operational'
import { canIssueOrder, issueOrder } from '../engine/orders'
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
import { BattleOrders } from './BattleOrders'
import { fieldOptions, nextReport, ourFront } from '../engine/field'
import { endingCue, playCue, orderCue } from '../ui/audio'
import { formatDoomsday } from '../ui/format'
import { blocName, blocShortName, ownerClass } from '../ui/format'
import type { Preferences } from '../ui/preferences'
import { OperationalMap } from './OperationalMap'
import { SoundToggle } from './SoundToggle'
import '../styles/live-war.css'
import '../styles/live-campaign.css'
import '../styles/command.css'
import { Icon } from './Icon'
import { BlocEmblem } from './BlocEmblems'
import { campaignMissions, type MISSIONS, missionDone } from '../engine/missions'
import { computeMilitaryVictory } from '../engine/ending'
import { computeCivilizationIndex } from '../engine/state'
import { CampaignStatus } from './CampaignStatus'
import { RegionalOrders, StrikeReview } from './RegionalOrders'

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
const LogModal = lazy(() => import('./LogModal').then((module) => ({ default: module.LogModal })))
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

type OverlayKind = 'support' | 'research' | 'allocation' | 'log' | 'objectives' | 'strike' | null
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
  return `${verb} ${regionName(unit.order.targetRegionId)} · ETA ${routeDays(unit)} day${routeDays(unit) === 1 ? '' : 's'}`
}

function StatBar({ label, value, tone }: { label: string; value: number; tone?: string }) {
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
        Attackers need 100% before day 20. Daily change {battle.lastDelta.toFixed(1)}.
      </p>
      <p className="live-battle-card__meta">
        Day {battle.days}/20 · {battle.attackerUnits.length} attacker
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
    () =>
      game.battles[playerUnits[0]?.engagedBattleId ?? '']?.regionId ??
      playerUnits[0]?.regionId ??
      'rhine',
  )
  const [expanded, setExpanded] = useState(false)
  useEffect(() => {
    if (!expanded) return
    const close = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !document.querySelector('[role=dialog]')) setExpanded(false)
    }
    window.addEventListener('keydown', close)
    return () => window.removeEventListener('keydown', close)
  }, [expanded])
  const [overlay, setOverlay] = useState<OverlayKind>(null)
  const [codexOpen, setCodexOpen] = useState(false)
  const [codexEntryId, setCodexEntryId] = useState<string | null>(null)
  const [labOpen, setLabOpen] = useState(false)
  const [diplomacyOpen, setDiplomacyOpen] = useState(false)
  const [showTutorial, setShowTutorial] = useState(startTutorial && game.mode !== 'observer')
  const [message, setMessage] = useState<string | null>(null)
  const lastTurnRef = useRef(game.turn)
  const lastResearchedRef = useRef(game.blocs[game.playerBloc].researched.length)
  const nuclearWinterRef = useRef(Boolean(game.flags['nuclear-winter']))

  const player = game.blocs[game.playerBloc]
  const economy = calculateEconomy(game, game.playerBloc)
  const selectedUnit = playerUnits.find((unit) => unit.id === selectedUnitId) ?? playerUnits[0]
  const effectiveSelectedUnitId = selectedUnit?.id ?? null
  const selectedRegion = selectedRegionId ? game.regions[selectedRegionId] : undefined
  const selectedRegionOwner = selectedRegion?.owner ?? 'neutral'
  const selectedBattle = selectedRegionId
    ? battles.find((battle) => battle.regionId === selectedRegionId)
    : undefined
  const myFront = selectedBattle && ourFront(game, selectedBattle) ? selectedBattle : undefined
  const selectedRegionUnits = selectedRegionId
    ? Object.values(game.units)
        .filter((unit) => unit.regionId === selectedRegionId && unit.strength > 0)
        .sort((a, b) => a.id.localeCompare(b.id))
    : []
  const ownedCount = Object.values(game.regions).filter(
    (region) => region.owner === game.playerBloc,
  ).length
  const lost = operationalPlayerUnits(game).filter((u) => u.strength <= 0)
  const routes = useMemo(
    () =>
      Object.values(game.regions).map((region) => ({
        region,
        plan: selectedUnit ? previewRoute(game, selectedUnit.id, region.id) : null,
      })),
    [game, selectedUnit],
  )
  const plan = routes.find((r) => r.region.id === selectedRegionId)?.plan
  const available = campaignMissions(game)
  const missions = available.filter((m) => !missionDone(game, m))
  // Guide players to the free envoy reward before the parallel project costs.
  const suggested =
    missions[0]?.id === 'research'
      ? (missions.find((m) => m.id === 'envoy') ?? missions[0])
      : missions[0]
  const earned = available.length - missions.length
  const lastGame = useRef(game)
  useEffect(() => {
    const previous = lastGame.current
    lastGame.current = game
    if (previous.operational.day === game.operational.day || game.mode === 'observer') return
    const reply = game.diplomacy.offers.find(
      (o) =>
        o.status !== 'pending' &&
        previous.diplomacy.offers.some((old) => old.id === o.id && old.status === 'pending'),
    )
    const fallen = Object.values(game.units).find(
      (u) => u.bloc === game.playerBloc && u.strength <= 0 && previous.units[u.id]?.strength > 0,
    )
    const changed = Object.values(game.regions).find(
      (r) =>
        r.owner !== previous.regions[r.id].owner &&
        (r.owner === game.playerBloc || previous.regions[r.id].owner === game.playerBloc),
    )
    const contact = Object.values(game.battles).find(
      (b) => ourFront(game, b) && !previous.battles[b.id],
    )
    const held = Object.values(previous.battles).find(
      (b) => ourFront(previous, b) && !game.battles[b.id],
    )
    if (changed) playCue(changed.owner === game.playerBloc ? 'secured' : 'retreat')
    else if (fallen) playCue('retreat')
    else if (contact) playCue('contact')
    else if (held) playCue(held.defenderBloc === game.playerBloc ? 'secured' : 'retreat')
    else if (reply) playCue(reply.status === 'accepted' ? 'treaty' : 'rejected')
    if (previous.clock.escalation < 80 && game.clock.escalation >= 80) {
      playCue('warning')
      setMessage(
        'High escalation costs one minute each week. Open Diplomacy to seek a relief summit.',
      )
    } else if (fallen) setMessage(fallen.name + ' lost. Choose a safe friendly region to rebuild.')
    else if (changed)
      setMessage(
        changed.name +
          (changed.owner === game.playerBloc
            ? ' secured.'
            : ' lost to ' + blocShortName(changed.owner) + '.'),
      )
    else if (contact)
      setMessage(
        'Battle for ' + regionName(contact.regionId) + '. Select the front for battle orders.',
      )
    else if (held)
      setMessage(
        regionName(held.regionId) +
          (held.defenderBloc === game.playerBloc ? ' held.' : ' attack repelled.'),
      )
    else if (reply) setMessage(blocShortName(reply.to) + ' ' + reply.status + ' your offer.')
  }, [game])
  const previousEarned = useRef(earned)
  useEffect(() => {
    if (earned > previousEarned.current) {
      playCue('objective')
      const reward = game.log[game.log.length - 1]?.message ?? 'Mission complete'
      setMessage((prior) =>
        prior && reward.startsWith('New ground') ? prior + ' ' + reward : reward,
      )
    }
    previousEarned.current = earned
  }, [earned, game.log])
  const pendingEvent = game.events.pending[0] ?? null
  const isObserver = game.mode === 'observer'
  const isRunning = game.phase === 'orders' && !game.operational.paused
  const hasOverlay =
    expanded ||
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
      const resolved = applyEventChoice(game, pendingEvent, choice.id)
      if (resolved.phase === 'orders') resolved.operational.paused = false
      onChange(resolved)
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
      if (event.repeat || (event.code !== 'Space' && event.code !== 'KeyP')) return
      const target = event.target as HTMLElement | null
      if (
        target?.closest('input, textarea, select') ||
        event.metaKey ||
        event.ctrlKey ||
        event.altKey
      )
        return
      if (event.code === 'Space' && target?.closest('button, [role="button"]')) return
      if (target?.isContentEditable) return
      if (hasOverlay || game.phase === 'ended') return
      event.preventDefault()
      onChange(toggleOperationalPause(game))
      playCue(isRunning ? 'pause' : 'toggle')
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [game, hasOverlay, onChange, isRunning])

  const announce = (next: GameState) => {
    setMessage(next.log[next.log.length - 1]?.message ?? null)
  }

  const handlePause = () => {
    onChange(toggleOperationalPause(game))
    playCue(isRunning ? 'pause' : 'toggle')
  }

  const handleSpeed = (speed: OperationalSpeed) => {
    onChange(setOperationalSpeed(game, speed))
    playCue('speed')
  }

  const handleUnitSelect = (unitId: string) => {
    const unit = game.units[unitId]
    if (!unit) return
    setSelectedUnitId(unitId)
    if (window.innerWidth <= 720)
      document.getElementById('theatre')?.scrollIntoView({ block: 'start' })
    setSelectedRegionId(
      unit.engagedBattleId
        ? (game.battles[unit.engagedBattleId]?.regionId ?? unit.regionId)
        : unit.regionId,
    )
    playCue('pin')
  }

  const handleRegionSelect = (regionId: RegionId) => {
    setSelectedRegionId(regionId)
    playCue('select')
  }

  const issueRoute = (regionId: RegionId) => {
    if (isObserver || !effectiveSelectedUnitId) return
    const unit = game.units[effectiveSelectedUnitId]
    if (!unit || unit.bloc !== game.playerBloc) return
    try {
      const next = issueOperationalOrder(game, effectiveSelectedUnitId, regionId)
      onChange(next)
      announce(next)
      playCue(next.units[effectiveSelectedUnitId].order?.kind === 'attack' ? 'assault' : 'deploy')
    } catch (caught) {
      playCue('error')
      setMessage(caught instanceof Error ? caught.message : 'The order could not be issued.')
    }
  }

  const handleFrontSelect = (regionId: RegionId) => {
    setSelectedRegionId(regionId)
    playCue('dispatch')
    if (window.innerWidth <= 720)
      document.getElementById('theatre')?.scrollIntoView({ block: 'start' })
  }

  const handleHold = () => {
    if (isObserver) return
    if (!effectiveSelectedUnitId) return
    try {
      const next = cancelOperationalOrder(game, effectiveSelectedUnitId)
      onChange(next)
      announce(next)
      playCue('back')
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
      playCue('supplies')
    } catch (caught) {
      playCue('error')
      setMessage(
        caught instanceof Error ? caught.message : 'The formation could not be reinforced.',
      )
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
      playCue(orderCue(orderType))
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
    playCue('field')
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

  const clock = game.operational
  const openDiplomacy = () => setDiplomacyOpen(true)
  const openObjectives = () => setOverlay('objectives')
  const openStation = (station: (typeof MISSIONS)[number]['station']) => {
    setOverlay(null)
    if (station === 'research') openResearch()
    if (station === 'economy') openEconomy()
    if (station === 'design') setLabOpen(true)
    if (station === 'diplomacy') openDiplomacy()
    if (station === 'map')
      requestAnimationFrame(() => document.getElementById('destination')?.focus())
  }
  const advanceDay = () => {
    const next = tickOperationalDay(toggleOperationalPause(game))
    next.operational.paused = true
    onChange(next)
  }
  const advanceToReport = () => {
    const next = nextReport(game)
    const contact = Object.values(next.battles).find(
      (b) => ourFront(next, b) && !game.battles[b.id],
    )
    if (contact) setSelectedRegionId(contact.regionId)
    setMessage('Advanced to day ' + next.operational.day + ' · Clock paused')
    onChange(next)
  }
  const playerName = blocName(game.playerBloc)
  const projects = [player.currentResearch, player.currentCivilResearch].filter(Boolean)
  const latest = game.log[game.log.length - 1]
  const routeOrdered = selectedUnit?.order?.targetRegionId === selectedRegionId
  const regions = Object.values(game.regions).sort((a, b) => a.name.localeCompare(b.name))
  const targetOptions = routes
    .filter((r) => r.plan?.order)
    .sort(
      (a, b) =>
        (a.plan?.days ?? 0) - (b.plan?.days ?? 0) || a.region.name.localeCompare(b.region.name),
    )
  const jumpTo = (target: string) =>
    document.getElementById(target)?.scrollIntoView({ block: 'start' })
  return (
    <main className="command" id="command">
      <header className="command-head" inert={expanded}>
        <div className={`identity ${ownerClass(game.playerBloc)}`}>
          <BlocEmblem bloc={game.playerBloc} />
          <div>
            <strong>{playerName}</strong>
            <small>
              {startTutorial
                ? 'Practice · Unsaved'
                : isObserver
                  ? 'Observer'
                  : formatDate(clock.day)}
            </small>
          </div>
        </div>
        <div className="time-deck" data-tutorial="hud-clock">
          <div className="day">
            Day {clock.day} / {clock.maxDays}
            <small>
              {isRunning ? 'Running' : 'Paused'} · Week {game.turn}
            </small>
          </div>
          <button
            className="execute"
            data-tutorial="end-turn"
            data-sound="none"
            onClick={handlePause}
            disabled={game.phase !== 'orders'}
            title="Pause or resume (P)"
          >
            <Icon name={isRunning ? 'pause' : 'resume'} />
            {isRunning ? 'Pause' : 'Resume'}
          </button>
          <button
            className="step-day"
            disabled={isRunning || game.phase !== 'orders'}
            data-cue="day"
            onClick={advanceDay}
            title="Advance one day while paused"
          >
            +1 day
          </button>
          {!isObserver && (
            <button
              className="step-day report-step"
              data-cue="dispatch"
              disabled={isRunning || game.phase !== 'orders'}
              onClick={advanceToReport}
              title="Skip to your next battle, arrival, offer reply or weekly report"
            >
              Next report
            </button>
          )}
          <div className="rates" role="group" aria-label="Clock speed">
            {OPERATIONAL_SPEEDS.map((speed) => (
              <button
                key={speed}
                aria-pressed={clock.speed === speed}
                onClick={() => handleSpeed(speed)}
              >
                {speed}×
              </button>
            ))}
          </div>
        </div>
        <div className="command-tools">
          <button className="midnight" onClick={openObjectives}>
            Doomsday <strong>{formatDoomsday(game.clock.doomsday)}</strong>
          </button>
          <SoundToggle
            compact
            preferences={preferences}
            onPreferencesChange={onPreferencesChange}
          />
          <button data-cue="back" onClick={onExit}>
            Menu
          </button>
        </div>
      </header>

      <nav className="stations" inert={expanded} aria-label="Command sections">
        <button onClick={openObjectives}>
          <Icon name="aim" />
          Objectives{' '}
          {!isObserver && (
            <b>
              {earned}/{available.length}
            </b>
          )}
        </button>
        {!isObserver && (
          <>
            <button data-tutorial="research" onClick={openResearch}>
              <Icon name="lab" />
              Research <b>{projects.length}/2</b>
            </button>
            <button data-tutorial="design" onClick={() => setLabOpen(true)}>
              <Icon name="design" />
              Design Bureau
            </button>
            <button data-tutorial="diplomacy" onClick={openDiplomacy}>
              <Icon name="diplomacy" />
              Diplomacy <b>{game.diplomacy.envoyPool} free</b>
            </button>
            <button data-tutorial="economy" onClick={openEconomy}>
              <Icon name="industry" />
              Economy
            </button>
          </>
        )}
        <button data-cue="archive" onClick={() => openCodex()}>
          <Icon name="archive" />
          Field archive
        </button>
        <button onClick={() => setOverlay('log')}>
          <Icon name="log" />
          Field log
        </button>
        <button data-cue="help" onClick={onOpenHelp}>
          <Icon name="book" />
          Field manual
        </button>
      </nav>
      {saveError && (
        <p className="game-alert game-alert--error" role="alert">
          {saveError}
        </p>
      )}

      <section className="reserves" inert={expanded} aria-label="Resources and weekly income">
        {[
          ['Industry', player.industry, '+' + economy.industryIncome + '/wk'],
          ['Research', player.research, '+' + economy.researchIncome + '/wk'],
          ['Political', player.political, '+' + economy.politicalIncome + '/wk'],
          ['Conventional', player.conventional, '+' + economy.conventionalGain + '/wk'],
          ['Warheads', player.strategic, '+' + economy.strategicGain + '/wk'],
          ['Stability', player.stability + '%', player.stability >= 50 ? 'Stable' : 'Strained'],
          ['Regions', ownedCount, '/ 48'],
          ['Escalation', game.clock.escalation + '%', game.flags['nuclear-winter'] ? 'Winter' : ''],
        ].map(([label, value, detail]) => (
          <div key={label}>
            <span>{label}</span>
            <strong>{value}</strong>
            <small>{detail}</small>
          </div>
        ))}
      </section>
      <div className="command-body">
        <aside className="formations" inert={expanded} id="forces">
          <div className="bloc-art-wrap">
            <div className={`bloc-art art-${game.playerBloc}`} />
          </div>
          <h3>
            Formations <b>{playerUnits.length}</b>
          </h3>
          <div className="roster">
            {playerUnits.map((u) => (
              <button
                key={u.id}
                aria-pressed={effectiveSelectedUnitId === u.id}
                onClick={() => handleUnitSelect(u.id)}
              >
                <span>
                  <Icon name="army" />
                  {u.name}
                  <b>{Math.round(u.strength)}%</b>
                </span>
                <small>
                  {regionName(u.regionId)} ·{' '}
                  {u.engagedBattleId ? 'In battle' : u.order ? 'En route' : 'Ready'}
                </small>
                <i style={{ width: u.strength + '%' }} />
              </button>
            ))}
          </div>
          {!isObserver &&
            lost.map((u) => (
              <button
                className="rebuild"
                key={u.id}
                onClick={() => {
                  if (!selectedRegionId) return
                  try {
                    const next = rebuildFormation(game, u.id, selectedRegionId)
                    onChange(next)
                    playCue('supplies')
                    setSelectedUnitId(u.id)
                    announce(next)
                  } catch (e) {
                    if (e instanceof Error) setMessage(e.message)
                  }
                }}
              >
                Rebuild {u.name} · {REBUILD_COST} conventional{' '}
                <small>At {selectedRegion?.name} · Choose safe friendly ground</small>
              </button>
            ))}
          <h3>
            Active fronts <b>{battles.length}</b>
          </h3>
          {!battles.length && <p>All fronts quiet.</p>}
          {battles.map((b) => (
            <button className="front" key={b.id} onClick={() => handleFrontSelect(b.regionId)}>
              {regionName(b.regionId)} · {Math.round(b.progress)}%
              <small>
                {blocShortName(b.attackerBloc)} vs {blocShortName(b.defenderBloc)}
                {!isObserver && ourFront(game, b) && !b.commitment && <b> · Orders ready</b>}
              </small>
            </button>
          ))}
          <button className="score" onClick={openObjectives}>
            <h3>
              War outlook <Icon name="next" />
            </h3>
            <StatBar label="Military" value={computeMilitaryVictory(game)} tone="tone-amber" />
            <StatBar label="Survival" value={computeCivilizationIndex(game)} />
          </button>
        </aside>
        <section
          className={expanded ? 'theatre is-expanded' : 'theatre'}
          data-tutorial="map"
          id="theatre"
        >
          <div className="map-heading">
            <h3>{expanded ? 'War table · Paused' : 'War table'}</h3>
            <select
              aria-label="Inspect region"
              value={selectedRegionId ?? ''}
              onChange={(e) => handleRegionSelect(e.target.value)}
            >
              {regions.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.name} · {blocShortName(r.owner)}
                </option>
              ))}
            </select>
          </div>
          <div className="faction-key">
            {(['atlantic', 'union', 'shanghai', 'neutral'] as const).map((id) => (
              <span className={ownerClass(id)} key={id}>
                {blocShortName(id)}
              </span>
            ))}
          </div>
          <OperationalMap
            expanded={expanded}
            expand={() => setExpanded(!expanded)}
            state={operationalMapState(game)}
            selectedRegionId={selectedRegionId}
            selectedUnitId={effectiveSelectedUnitId}
            onSelectRegion={handleRegionSelect}
            onSelectUnit={handleUnitSelect}
            onSelectBattle={handleFrontSelect}
            options={targetOptions.map(({ region, plan: p }) => ({
              id: region.id,
              days: p?.days ?? 0,
              kind: p?.order?.kind ?? '',
            }))}
            preview={plan?.order}
          />
          {isObserver ? (
            <p>All blocs are under AI control. Select a region to inspect the front.</p>
          ) : (
            <section className="planner" data-tutorial="orders">
              {myFront && (
                <div className="combat-strip">
                  <div>
                    <strong>
                      {myFront.attackerBloc === game.playerBloc ? 'Attacking' : 'Defending'}{' '}
                      {regionName(myFront.regionId)}
                    </strong>
                    <small>
                      Attack {Math.round(myFront.progress)}% · {myFront.lastDelta >= 0 ? '+' : ''}
                      {myFront.lastDelta.toFixed(1)} today · Day {myFront.days}/20
                    </small>
                  </div>
                  {myFront.commitment ? (
                    <b>
                      {fieldOptions(game, myFront).find((o) => o.id === myFront.commitment)?.name}{' '}
                      committed
                    </b>
                  ) : (
                    <button
                      className="execute"
                      data-cue="dispatch"
                      onClick={() => setOverlay('support')}
                    >
                      Battle orders
                    </button>
                  )}
                </div>
              )}
              {selectedUnit && !(myFront && selectedUnit.engagedBattleId === myFront.id) && (
                <>
                  <div className="route-choice">
                    <strong>
                      {selectedUnit.name} · {regionName(selectedUnit.regionId)}
                    </strong>
                    <Icon name="arrow" />
                    <select
                      id="destination"
                      aria-label="Choose destination"
                      value={plan?.order ? (selectedRegionId ?? '') : ''}
                      disabled={!targetOptions.length}
                      onChange={(e) => handleRegionSelect(e.target.value)}
                    >
                      <option value="" disabled>
                        {selectedUnit.engagedBattleId
                          ? 'In battle'
                          : targetOptions.length
                            ? 'Choose destination'
                            : 'No routes'}
                      </option>
                      {targetOptions.map(({ region: r, plan: p }) => (
                        <option key={r.id} value={r.id}>
                          {p?.order?.kind === 'attack' ? 'Attack' : 'Move'} · {r.name} · {p?.days}d
                        </option>
                      ))}
                    </select>
                  </div>
                  {plan?.order && selectedRegionId && !routeOrdered ? (
                    <div className="route-review">
                      <div>
                        {plan.order.kind === 'attack'
                          ? `Estimated power ${plan.attack} vs ${plan.defense} defense`
                          : 'Friendly route'}
                        <small>
                          {plan.order.path.map(regionName).join(' → ')}
                          {plan.escalation > 0 && ` · +${plan.escalation} escalation on capture`}
                        </small>
                      </div>
                      <button className="execute" onClick={() => issueRoute(selectedRegionId)}>
                        {plan.order.kind === 'attack' ? 'Attack' : 'Move'} · {plan.days}d
                      </button>
                    </div>
                  ) : (
                    <p>
                      {selectedUnit.engagedBattleId ? (
                        <button
                          className="front-link"
                          onClick={() => handleUnitSelect(selectedUnit.id)}
                        >
                          Go to {orderSummary(selectedUnit).replace('Engaged at ', '')} battle →
                        </button>
                      ) : (
                        (plan?.error ??
                        (selectedUnit.order
                          ? orderSummary(selectedUnit) + (isRunning ? '' : '. Resume to advance.')
                          : 'Choose a destination to preview a route. Drag to pan or scroll to zoom.'))
                      )}
                    </p>
                  )}
                </>
              )}
              {!selectedUnit && (
                <p>Choose a friendly region, then rebuild a formation from your reserves.</p>
              )}
            </section>
          )}
          <div className="map-shortcuts">
            <button onClick={() => jumpTo('forces')}>Formations ↓</button>
            <button onClick={() => jumpTo('details')}>
              {isObserver ? 'Region file' : 'Regional orders'} ↓
            </button>
          </div>
          <button className="ticker" onClick={() => setOverlay('log')}>
            <Icon name="log" />
            <span>{latest?.message}</span>
            <Icon name="next" />
          </button>
        </section>

        <aside
          id="details"
          className="intel"
          inert={expanded}
          aria-label="Formation and region details"
        >
          {!isObserver && suggested && (
            <button className="mission" onClick={openObjectives}>
              <span>
                <Icon name="aim" />
                {suggested.name}
                <Icon name="next" />
              </span>
              {suggested.task}{' '}
              <b>
                +{suggested.reward} {suggested.resource}
              </b>
            </button>
          )}
          {selectedUnit && (
            <section className="force">
              <h3>
                {selectedUnit.name} <b>{regionName(selectedUnit.regionId)}</b>
              </h3>
              <p>{orderSummary(selectedUnit)}</p>
              <StatBar label="Strength" value={selectedUnit.strength} tone="tone-amber" />
              <StatBar label="Organization" value={selectedUnit.organization} />
              <StatBar label="Supply" value={selectedUnit.supply} />
              {!isObserver && (
                <div className="force-buttons">
                  <button
                    disabled={!selectedUnit.order || !!selectedUnit.engagedBattleId}
                    onClick={handleHold}
                  >
                    Hold position
                  </button>
                  <button
                    title="+8 strength and +4 organization for 2 conventional reserves"
                    disabled={
                      !!selectedUnit.engagedBattleId ||
                      player.conventional < 2 ||
                      (selectedUnit.strength >= 100 && selectedUnit.organization >= 100)
                    }
                    onClick={handleReinforce}
                  >
                    Reinforce · 2 conv.
                  </button>
                </div>
              )}
            </section>
          )}
          {selectedRegion && (
            <section className="dossier">
              <h3>
                {selectedRegion.name} <b>{blocShortName(selectedRegionOwner)}</b>
              </h3>
              <p>
                {selectedRegion.terrain} · Garrison {selectedRegion.garrison} · Forts{' '}
                {selectedRegion.fortification}
              </p>
              {selectedBattle && <BattleSummary battle={selectedBattle} />}
              <details>
                <summary>
                  Region file · {selectedRegionUnits.length}{' '}
                  {selectedRegionUnits.length === 1 ? 'formation' : 'formations'}
                </summary>
                <p>{selectedRegion.description}</p>
                <p>
                  Industry {selectedRegion.industry} · Research {selectedRegion.research} ·
                  Stability {selectedRegion.stability} · Value {selectedRegion.strategicValue}
                </p>
                {selectedRegionUnits.map((u) => (
                  <p key={u.id}>
                    {u.name} · {blocShortName(u.bloc)} · {Math.round(u.strength)}%
                  </p>
                ))}
                <button
                  onClick={() =>
                    openCodex(
                      selectedRegionOwner === 'neutral' ? undefined : 'bloc:' + selectedRegionOwner,
                    )
                  }
                >
                  Field archive →
                </button>
              </details>
              {!isObserver && (
                <RegionalOrders
                  game={game}
                  region={selectedRegion}
                  onDiplomacy={openDiplomacy}
                  onOrder={(id) =>
                    id === 'strategic-strike' ? setOverlay('strike') : handleRegionOrder(id)
                  }
                />
              )}
            </section>
          )}
          <div className="map-shortcuts">
            <button onClick={() => jumpTo('theatre')}>Map ↑</button>
            <button onClick={() => jumpTo('command')}>Clock ↑</button>
          </div>
        </aside>
      </div>
      {overlay === 'support' && myFront && (
        <BattleOrders
          game={game}
          battle={myFront}
          onClose={() => setOverlay(null)}
          onChange={(next) => {
            onChange(next)
            announce(next)
          }}
        />
      )}
      {overlay === 'objectives' && (
        <CampaignStatus game={game} onClose={() => setOverlay(null)} onOpen={openStation} />
      )}
      {overlay === 'strike' && selectedRegion && (
        <StrikeReview
          game={game}
          region={selectedRegion}
          onClose={() => setOverlay(null)}
          confirm={() => {
            setOverlay(null)
            handleRegionOrder('strategic-strike')
          }}
        />
      )}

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
          <AllocationModal game={game} onChange={onChange} onClose={() => setOverlay(null)} />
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
              history: game,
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
            hidden={hasOverlay}
            onClose={closeTutorial}
            onOpenResearch={openResearch}
            onOpenEconomy={openEconomy}
            onOpenManual={onOpenHelp}
            onStation={openStation}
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
