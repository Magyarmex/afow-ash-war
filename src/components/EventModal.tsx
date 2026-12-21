import { useState } from 'react'
import { EVENT_BY_ID } from '../data/events'
import { applyEventChoice, emergencyLevy } from '../engine/events'
import type { GameState } from '../engine/types'
import { describeEventEffects } from '../ui/format'
import { Modal } from './Modal'

interface EventModalProps {
  game: GameState
  onChange: (next: GameState) => void
  onOpenCodex?: (entryId: string) => void
}

export function EventModal({ game, onChange, onOpenCodex }: EventModalProps) {
  const [error, setError] = useState<string | null>(null)
  const [selectedChoiceId, setSelectedChoiceId] = useState<string | null>(null)
  const eventId = game.events.pending[0]

  if (game.phase !== 'event' || !eventId) return null
  const event = EVENT_BY_ID[eventId]
  if (!event) return null
  const selectedChoice = selectedChoiceId
    ? (event.choices.find((choice) => choice.id === selectedChoiceId) ?? null)
    : null

  const player = game.blocs[game.playerBloc]
  const choose = (choiceId: string) => {
    try {
      setError(null)
      onChange(applyEventChoice(game, event.id, choiceId))
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'The event could not be resolved.')
    }
  }

  return (
    <Modal
      title={event.title}
      eyebrow={`Event file / ${event.category}`}
      className="modal--event"
      tutorialId="event-modal"
    >
      <p className="event-modal__body">{event.body}</p>
      <p className="crisis-pools">
        Industry {player.industry} · Research {player.research} · Political {player.political} ·
        Stability {player.stability}% · {game.clock.doomsday} min to midnight
      </p>
      {selectedChoice ? (
        <section className="event-resolution" role="status" aria-live="polite">
          <p className="section-kicker">Outcome / {selectedChoice.label}</p>
          <p className="event-resolution__text">{selectedChoice.resultText}</p>
          <p className="crisis-pools">
            {describeEventEffects(selectedChoice.effects).join(' · ')}
            {emergencyLevy(game, selectedChoice.effects) > 0 &&
              ` · Shortfall levy −${emergencyLevy(game, selectedChoice.effects)} stability`}
          </p>
          <div className="event-resolution__actions">
            <button
              type="button"
              className="stamp-button stamp-button--ghost"
              data-cue="back"
              onClick={() => setSelectedChoiceId(null)}
            >
              Choose again
            </button>
            <button
              type="button"
              className="stamp-button"
              data-cue="event-resolve"
              onClick={() => choose(selectedChoice.id)}
              autoFocus
            >
              Continue
            </button>
          </div>
        </section>
      ) : (
        <div className="event-modal__choices">
          {event.choices.map((choice, index) => {
            const effects = describeEventEffects(choice.effects)
            const levy = emergencyLevy(game, choice.effects)
            if (levy) effects.push('Shortfall levy −' + levy + ' stability')
            return (
              <button
                key={choice.id}
                type="button"
                className="event-choice"
                data-cue="event-choice"
                onClick={() => setSelectedChoiceId(choice.id)}
                autoFocus={index === 0}
              >
                <span className="event-choice__label">{choice.label}</span>
                <span className="event-choice__description">{choice.description}</span>
                {effects.length > 0 ? (
                  <span className="event-choice__effects">{effects.join(' · ')}</span>
                ) : null}
              </button>
            )
          })}
        </div>
      )}
      {onOpenCodex ? (
        <button type="button" className="archive-link" onClick={() => onOpenCodex(event.codexId)}>
          Open archive file
        </button>
      ) : null}
      {error ? (
        <p className="form-error" role="alert">
          {error}
        </p>
      ) : null}
    </Modal>
  )
}
