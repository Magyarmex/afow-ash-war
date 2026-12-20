import { useState } from 'react'
import { TECH_BY_ID } from '../data/techs'
import { availableTechs, startResearch } from '../engine/research'
import type { GameState, TechDefinition, TechEffect } from '../engine/types'
import { Modal } from './Modal'

interface ResearchModalProps {
  game: GameState
  onChange: (next: GameState) => void
  onClose: () => void
  onOpenCodex?: (entryId: string) => void
}

const EFFECT_LABELS: Record<Exclude<keyof TechEffect, 'indicators'>, string> = {
  conventional: 'Conventional forces',
  strategic: 'Strategic forces',
  defense: 'Civil defense',
  orbital: 'Orbital assets',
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
  orbital: 'Orbital',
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
  const currentTech = bloc.currentResearch ? TECH_BY_ID[bloc.currentResearch] : null
  const available = availableTechs(game, game.playerBloc)

  const begin = (techId: string) => {
    try {
      setError(null)
      onChange(startResearch(game, techId))
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'The project could not be started.')
    }
  }

  return (
    <Modal
      title="Research bureau"
      eyebrow="Project register / 2076–2096"
      onClose={onClose}
      className="modal--research"
    >
      <div className="research-summary">
        <div>
          <span className="research-summary__label">Research stockpile</span>
          <strong>{bloc.research}</strong>
        </div>
        <div>
          <span className="research-summary__label">Projects completed</span>
          <strong>{bloc.researched.length}</strong>
        </div>
      </div>

      {currentTech ? (
        <section className="research-current">
          <p className="section-kicker">Current project</p>
          <div className="tech-card tech-card--current">
            <div className="tech-card__header">
              <span className="tech-card__branch">{currentTech.branch}</span>
              <span className="tech-card__tier">Tier {currentTech.tier}</span>
            </div>
            <h3>{currentTech.name}</h3>
            <p>{currentTech.description}</p>
            <div className="progress-bar progress-bar--research">
              <span
                style={{
                  width: `${Math.min(100, (bloc.researchProgress / currentTech.cost) * 100)}%`,
                }}
              />
            </div>
            <p className="tech-card__progress">
              {bloc.researchProgress} / {currentTech.cost} research points
            </p>
            {onOpenCodex ? (
              <button
                type="button"
                className="archive-link"
                onClick={() => onOpenCodex(currentTech.codexId)}
              >
                Open archive file
              </button>
            ) : null}
          </div>
        </section>
      ) : (
        <section>
          <p className="section-kicker">Available projects</p>
          {available.length === 0 ? (
            <p className="empty-note">
              No projects are available. Complete prerequisites or finish the current project.
            </p>
          ) : (
            <div className="tech-grid">
              {available.map((tech, index) => (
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
                    <span className="tech-card__cost">{tech.cost} points</span>
                    {onOpenCodex ? (
                      <button
                        type="button"
                        className="archive-link"
                        onClick={() => onOpenCodex(tech.codexId)}
                      >
                        Archive
                      </button>
                    ) : null}
                    <button
                      type="button"
                      className="stamp-button"
                      onClick={() => begin(tech.id)}
                      autoFocus={index === 0}
                    >
                      Start project
                    </button>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>
      )}

      {error ? (
        <p className="form-error" role="alert">
          {error}
        </p>
      ) : null}
    </Modal>
  )
}
