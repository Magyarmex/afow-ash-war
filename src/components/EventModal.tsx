import { useState } from 'react'
import { EVENT_BY_ID } from '../data/events'
import { applyEventChoice } from '../engine/events'
import type { GameState } from '../engine/types'
import { Modal } from './Modal'

interface EventModalProps {
  game: GameState
  onChange: (next: GameState) => void
  onOpenCodex?: (entryId: string) => void
}

export function EventModal({ game, onChange, onOpenCodex }: EventModalProps) {
  const [error, setError] = useState<string | null>(null)
  const eventId = game.events.pending[0]
  if (game.phase !== 'event' || !eventId) return null
  const event = EVENT_BY_ID[eventId]
  if (!event) return null

  const choose = (choiceId: string) => {
    try {
      setError(null)
      onChange(applyEventChoice(game, event.id, choiceId))
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'The event could not be resolved.')
    }
  }

  return (
    <Modal title={event.title} eyebrow={`Event file / ${event.category}`} className="modal--event">
      <p className="event-modal__body">{event.body}</p>
      <div className="event-modal__choices">
        {event.choices.map((choice, index) => (
          <button
            key={choice.id}
            type="button"
            className="event-choice"
            onClick={() => choose(choice.id)}
            autoFocus={index === 0}
          >
            <span className="event-choice__label">{choice.label}</span>
            <span className="event-choice__description">{choice.description}</span>
          </button>
        ))}
      </div>
      {onOpenCodex ? (
        <button
          type="button"
          className="archive-link"
          onClick={() => onOpenCodex(event.codexId)}
        >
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
