import type { GameState } from '../engine/types'
import { blocShortName } from '../ui/format'
import { Modal } from './Modal'

interface LogModalProps {
  game: GameState
  onClose: () => void
}

export function LogModal({ game, onClose }: LogModalProps) {
  const entries = [...game.log].reverse().slice(0, 120)

  return (
    <Modal title="Field log" eyebrow="Command record / newest first" onClose={onClose} className="modal--log">
      {entries.length === 0 ? (
        <p className="empty-note">The command record is empty.</p>
      ) : (
        <ol className="log-list">
          {entries.map((entry, index) => (
            <li key={`${entry.turn}-${entry.kind}-${index}`} className="log-entry">
              <span className="log-entry__turn">T{entry.turn}</span>
              <span className={`log-entry__kind log-entry__kind--${entry.kind}`}>{entry.kind}</span>
              <span className="log-entry__message">
                {entry.bloc ? <strong>{blocShortName(entry.bloc)}: </strong> : null}
                {entry.message}
              </span>
            </li>
          ))}
        </ol>
      )}
    </Modal>
  )
}
