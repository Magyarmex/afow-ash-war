import type { GameState } from '../engine/types'
import { blocName, formatCountdown, formatDoomsday } from '../ui/format'
import { Modal } from './Modal'

interface EndingModalProps {
  game: GameState
  onTitle: () => void
  onNewOperation: () => void
}

const OUTCOME_LABELS = {
  resilient: 'Resilient',
  fractured: 'Fractured',
  collapsed: 'Collapsed',
} as const

export function EndingModal({ game, onTitle, onNewOperation }: EndingModalProps) {
  const ending = game.ending
  if (!ending) return null

  return (
    <Modal title={ending.title} eyebrow="End of operation" className="modal--ending">
      <p className="ending-summary">{ending.summary}</p>
      <div className="ending-scores">
        <div className="ending-score">
          <span className="ending-score__label">Military position</span>
          <strong>{ending.militaryVictory}%</strong>
          <div className="progress-bar progress-bar--amber">
            <span style={{ width: `${Math.min(100, ending.militaryVictory)}%` }} />
          </div>
        </div>
        <div className="ending-score">
          <span className="ending-score__label">Civilization survival</span>
          <strong>{ending.civilizationSurvival}%</strong>
          <div className="progress-bar progress-bar--sage">
            <span style={{ width: `${Math.min(100, ending.civilizationSurvival)}%` }} />
          </div>
        </div>
      </div>
      <p className="ending-outcome">
        Civilization outcome: <strong>{OUTCOME_LABELS[ending.civilizationOutcome]}</strong>
      </p>
      <p className="ending-epilogue-label">
        {ending.civilizationOutcome === 'collapsed' ? 'Age of Ashes epilogue' : 'Epilogue'}
      </p>
      <p className="ending-epilogue">{ending.epilogue}</p>
      <dl className="ending-facts">
        <div>
          <dt>Final turn</dt>
          <dd>
            {game.turn} / {game.maxTurns}
          </dd>
        </div>
        <div>
          <dt>Doomsday Clock</dt>
          <dd>
            {formatDoomsday(game.clock.doomsday)} · {formatCountdown(game.clock.doomsday)}
          </dd>
        </div>
        <div>
          <dt>Played as</dt>
          <dd>{blocName(game.playerBloc)}</dd>
        </div>
        <div>
          <dt>War exhaustion</dt>
          <dd>{game.clock.warExhaustion}%</dd>
        </div>
      </dl>
      <div className="modal__actions">
        <button type="button" className="stamp-button stamp-button--ghost" onClick={onNewOperation}>
          New operation
        </button>
        <button type="button" className="stamp-button" onClick={onTitle} autoFocus>
          Return to title
        </button>
      </div>
    </Modal>
  )
}
