import { useEffect, useState } from 'react'
import { calculateEconomy } from '../engine/economy'
import { TECHS, TECH_BY_ID } from '../data/techs'
import {
  availableTechs,
  canResearch,
  researchSlotForTech,
  researchStartupCost,
  startResearch,
} from '../engine/research'
import type { GameState, TechDefinition, TechEffect } from '../engine/types'
import { playCue } from '../ui/audio'
import { Modal } from './Modal'

interface ResearchModalProps {
  game: GameState
  onChange: (next: GameState) => void
  onClose: () => void
  onOpenCodex?: (entryId: string) => void
}

const EFFECT_LABELS: Record<Exclude<keyof TechEffect, 'indicators'>, string> = {
  conventional: 'Conventional pool',
  strategic: 'Strategic pool',
  defense: 'Defense pool',
  orbital: 'Orbital pool',
  industryBonus: 'Industry bonus',
  researchBonus: 'Research bonus',
  stability: 'Stability',
  doomsday: 'Doomsday Clock',
  escalation: 'Escalation',
  warExhaustion: 'War exhaustion',
  peaceBattalion: 'Peace Battalion',
}

const INDICATOR_LABELS: Record<string, string> = {
  electricity: 'Power',
  food: 'Food',
  medical: 'Medical',
  trade: 'Trade',
  government: 'Governance',
  orbital: 'Orbital index',
}

function effectEntries(tech: TechDefinition): string[] {
  const entries: string[] = []
  if (tech.effect.indicators) {
    for (const [indicator, indicatorValue] of Object.entries(tech.effect.indicators)) {
      if (typeof indicatorValue !== 'number') continue
      entries.push(
        `${INDICATOR_LABELS[indicator] ?? indicator} ${indicatorValue > 0 ? '+' : ''}${indicatorValue}`,
      )
    }
  }
  for (const key of Object.keys(tech.effect) as Array<keyof TechEffect>) {
    if (key === 'indicators') continue
    const value = tech.effect[key]
    if (typeof value !== 'number') continue
    const label = EFFECT_LABELS[key]
    entries.push(`${label} ${value > 0 ? '+' : ''}${value}`)
  }
  return entries
}

export function ResearchModal({ game, onChange, onClose, onOpenCodex }: ResearchModalProps) {
  const [error, setError] = useState<string | null>(null)
  const bloc = game.blocs[game.playerBloc]
  const [slot, setSlot] = useState<'military' | 'civil'>(
    bloc.currentResearch && !bloc.currentCivilResearch ? 'civil' : 'military',
  )
  const income = calculateEconomy(game, game.playerBloc).researchIncome
  const currentProjects = [
    {
      slot: 'military' as const,
      label: 'Military project',
      tech: bloc.currentResearch ? TECH_BY_ID[bloc.currentResearch] : null,
      progress: bloc.researchProgress,
    },
    {
      slot: 'civil' as const,
      label: 'Civil project',
      tech: bloc.currentCivilResearch ? TECH_BY_ID[bloc.currentCivilResearch] : null,
      progress: bloc.civilResearchProgress,
    },
  ]
  const currentIds = new Set(
    [bloc.currentResearch, bloc.currentCivilResearch].filter(
      (techId): techId is string => techId !== null,
    ),
  )
  const available = availableTechs(game, game.playerBloc)
  const militaryAvailable = available.filter((tech) => researchSlotForTech(tech) === 'military')
  const civilAvailable = available.filter((tech) => researchSlotForTech(tech) === 'civil')
  const locked = TECHS.filter(
    (tech) =>
      !bloc.researched.includes(tech.id) &&
      !currentIds.has(tech.id) &&
      !available.some((candidate) => candidate.id === tech.id),
  )

  useEffect(() => {
    if (!currentProjects.some((project) => project.tech)) return
    document.querySelector<HTMLElement>('.modal--research .modal__close')?.focus()
    // Focus once when the modal opens with an active project.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const begin = (techId: string) => {
    try {
      setError(null)
      const next = startResearch(game, techId)
      onChange(next)
      if (!next.blocs[game.playerBloc].currentCivilResearch) setSlot('civil')
      else if (!next.blocs[game.playerBloc].currentResearch) setSlot('military')
      document.querySelector('.modal--research .modal__body')?.scrollTo(0, 0)
    } catch (caught) {
      playCue('error')
      setError(caught instanceof Error ? caught.message : 'The project could not be started.')
    }
  }

  const renderTech = (tech: TechDefinition) => {
    const affordable = canResearch(game, tech.id)
    return (
      <article key={tech.id} className="tech-card">
        <div className="tech-card__header">
          <span className="tech-card__branch">{tech.branch}</span>
          <span className="tech-card__tier">Tier {tech.tier}</span>
        </div>
        <h3>{tech.name}</h3>
        <p>{tech.description}</p>
        <ul className="tech-card__effects">
          {effectEntries(tech).map((entry) => (
            <li key={entry}>{entry}</li>
          ))}
        </ul>
        <div className="tech-card__footer">
          <span className="tech-card__cost">
            {researchStartupCost(tech)} reserve ·{' '}
            {income ? Math.ceil(tech.cost / income) + ' weekly cycles' : 'No income'}
            {!affordable &&
              (currentProjects.some((p) => p.slot === slot && p.tech)
                ? ' · Slot busy'
                : ' · Low reserve')}
          </span>
          {onOpenCodex ? (
            <button
              type="button"
              className="archive-link"
              data-cue="archive"
              onClick={() => onOpenCodex(tech.codexId)}
              aria-label={`Archive: ${tech.name}`}
            >
              Archive
            </button>
          ) : null}
          <button
            type="button"
            className="stamp-button"
            data-cue="research-start"
            onClick={() => begin(tech.id)}
            disabled={!affordable}
            title={
              affordable
                ? `Start ${tech.name}`
                : `Requires ${researchStartupCost(tech)} research reserve and an open ${researchSlotForTech(tech)} slot`
            }
            aria-label={`Start project: ${tech.name}`}
          >
            Start project
          </button>
        </div>
      </article>
    )
  }

  return (
    <Modal
      title="Research bureau"
      eyebrow="Project register / 2076–2096"
      onClose={onClose}
      className="modal--research"
      tutorialId="research-modal"
    >
      <div className="research-summary">
        <div>
          <span className="research-summary__label">Research reserve</span>
          <strong>{bloc.research}</strong>
        </div>
        <div>
          <span className="research-summary__label">Projects completed</span>
          <strong>{bloc.researched.length}</strong>
        </div>
      </div>

      <p className="forecast">
        Each active project advances {income} points per week. Pay the opening cost once from your
        reserve.
      </p>
      <section className="research-current">
        <p className="section-kicker">Parallel projects</p>
        <div className="research-current-grid">
          {currentProjects.map((project) => {
            const tech = project.tech
            return (
              <div
                key={project.slot}
                className={tech ? 'tech-card tech-card--current' : 'tech-card tech-card--empty'}
              >
                <p className="section-kicker">{project.label}</p>
                {tech ? (
                  <>
                    <div className="tech-card__header">
                      <span className="tech-card__branch">{tech.branch}</span>
                      <span className="tech-card__tier">Tier {tech.tier}</span>
                    </div>
                    <h3>{tech.name}</h3>
                    <p>{tech.description}</p>
                    <div className="progress-bar progress-bar--research">
                      <span
                        style={{
                          width: `${Math.min(100, (project.progress / tech.cost) * 100)}%`,
                        }}
                      />
                    </div>
                    <p className="tech-card__progress">
                      {project.progress} / {tech.cost} research points
                    </p>
                    {onOpenCodex ? (
                      <button
                        type="button"
                        className="archive-link"
                        data-cue="archive"
                        onClick={() => onOpenCodex(tech.codexId)}
                      >
                        Open archive file
                      </button>
                    ) : null}
                  </>
                ) : (
                  <p className="empty-note">No project in progress.</p>
                )}
              </div>
            )
          })}
        </div>
      </section>

      <section>
        <div className="profiles">
          <button
            className="stamp-button"
            aria-pressed={slot === 'military'}
            onClick={() => setSlot('military')}
          >
            Military · {militaryAvailable.length}
          </button>
          <button
            className="stamp-button"
            aria-pressed={slot === 'civil'}
            onClick={() => setSlot('civil')}
          >
            Civil · {civilAvailable.length}
          </button>
        </div>
        {available.length === 0 ? (
          <p className="empty-note">
            No projects are available. Complete prerequisites or finish a current project.
          </p>
        ) : (
          <>
            <div className="research-branch" hidden={slot !== 'military'}>
              <h3>Military research</h3>
              {militaryAvailable.length === 0 ? (
                <p className="empty-note">No military project is available.</p>
              ) : (
                <div className="tech-grid">{militaryAvailable.map(renderTech)}</div>
              )}
            </div>
            <div className="research-branch" hidden={slot !== 'civil'}>
              <h3>Civil research</h3>
              {civilAvailable.length === 0 ? (
                <p className="empty-note">No civil project is available.</p>
              ) : (
                <div className="tech-grid">{civilAvailable.map(renderTech)}</div>
              )}
            </div>
          </>
        )}
        {locked.length > 0 ? (
          <details className="tech-locked">
            <summary>Locked projects ({locked.length})</summary>
            <ul>
              {locked.map((tech) => (
                <li key={tech.id}>
                  <strong>{tech.name}</strong>
                  <span>Tier {tech.tier}</span>
                  <small>
                    Requires:{' '}
                    {tech.prerequisites.length > 0
                      ? tech.prerequisites.map((id) => TECH_BY_ID[id]?.name ?? id).join(', ')
                      : 'no prerequisites'}
                  </small>
                </li>
              ))}
            </ul>
          </details>
        ) : null}
      </section>

      {error ? (
        <p className="form-error" role="alert">
          {error}
        </p>
      ) : null}
    </Modal>
  )
}
