import { campaignMissions, missionDone } from '../engine/missions'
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

const INDICATOR_ROWS = [
  ['electricity', 'Power'],
  ['food', 'Food'],
  ['medical', 'Medical'],
  ['trade', 'Trade'],
  ['government', 'Governance'],
  ['orbital', 'Orbital'],
] as const

export function EndingModal({ game, onTitle, onNewOperation }: EndingModalProps) {
  const ending = game.ending
  if (!ending) return null
  const regionsHeld = Object.values(game.regions).filter(
    (region) => region.owner === game.playerBloc,
  ).length
  const technologies = game.blocs[game.playerBloc].researched.length

  return (
    <Modal title={ending.title} eyebrow="End of operation" className="modal--ending">
      <p className="ending-summary">{ending.summary}</p>
      {game.mode !== 'observer' && (
        <p className="crisis-pools">
          Missions {campaignMissions(game).filter((m) => missionDone(game, m)).length}/
          {campaignMissions(game).length} · Designs fielded {game.fieldedDesigns.length} ·
          Agreements {game.diplomacy.offers.filter((o) => o.status === 'accepted').length}
        </p>
      )}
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
      <div className="ending-indicators" aria-label="Final civilization indicators">
        {INDICATOR_ROWS.map(([key, label]) => (
          <div key={key} className="ending-indicator">
            <span>{label}</span>
            <strong>{game.indicators[key]}</strong>
            <span className="ending-indicator__bar">
              <span style={{ width: `${game.indicators[key]}%` }} />
            </span>
          </div>
        ))}
      </div>
      <dl className="ending-facts">
        <div>
          <dt>Final week</dt>
          <dd>
            {game.turn} / {game.maxTurns}
          </dd>
        </div>
        {game.live ? (
          <div>
            <dt>Final day</dt>
            <dd>
              {game.operational.day} / {game.operational.maxDays}
            </dd>
          </div>
        ) : null}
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
        <div>
          <dt>Regions held</dt>
          <dd>
            {regionsHeld} / {Object.keys(game.regions).length}
          </dd>
        </div>
        <div>
          <dt>Technologies</dt>
          <dd>{technologies} completed</dd>
        </div>
        <div>
          <dt>Events resolved</dt>
          <dd>{game.events.history.length}</dd>
        </div>
        <div>
          <dt>Nuclear winter</dt>
          <dd>{game.flags['nuclear-winter'] ? 'Yes' : 'No'}</dd>
        </div>
      </dl>
      <div className="modal__actions">
        <button
          type="button"
          className="stamp-button stamp-button--ghost"
          data-cue="confirm"
          onClick={onNewOperation}
        >
          New operation
        </button>
        <button type="button" className="stamp-button" data-cue="back" onClick={onTitle} autoFocus>
          Return to title
        </button>
      </div>
    </Modal>
  )
}
