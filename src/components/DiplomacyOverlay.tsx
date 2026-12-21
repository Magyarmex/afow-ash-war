import { useState } from 'react'
import { BLOC_BY_ID } from '../data/blocs'
import {
  OFFER_COST,
  OFFER_LABEL,
  OFFER_THRESHOLD,
  canProposeOffer,
  pactActive,
  playerRelationRows,
  proposeOffer,
  renouncePact,
  setEnvoy,
  withdrawOffer,
} from '../engine/nations'
import type { DiplomaticOfferKind, GameState } from '../engine/types'
import { playCue } from '../ui/audio'
import { Modal } from './Modal'

interface DiplomacyOverlayProps {
  game: GameState
  onChange: (next: GameState) => void
  onClose: () => void
}

const OFFER_KINDS: DiplomaticOfferKind[] = [
  'non-aggression',
  'ceasefire',
  'trade',
  'alliance',
]

function daysLeft(until: number, day: number): number {
  return Math.max(0, until - day)
}

export function DiplomacyOverlay({ game, onChange, onClose }: DiplomacyOverlayProps) {
  const [error, setError] = useState<string | null>(null)
  const rows = playerRelationRows(game)
  const day = game.operational.day

  const run = (action: () => GameState, cue: 'select' | 'order' | 'error' = 'select') => {
    try {
      setError(null)
      onChange(action())
      playCue(cue)
    } catch (caught) {
      playCue('error')
      setError(caught instanceof Error ? caught.message : 'The diplomatic action failed.')
    }
  }

  return (
    <Modal
      title="Diplomatic channels"
      eyebrow="Nation files / envoys and offers"
      onClose={onClose}
      className="modal--diplomacy"
    >
      <div className="diplomacy-summary">
        <div>
          <span>Political capital</span>
          <strong>{game.blocs[game.playerBloc].political}</strong>
        </div>
        <div>
          <span>Envoys available</span>
          <strong>{game.diplomacy.envoyPool}</strong>
        </div>
        <p>
          Envoys improve relations daily. Offers are answered after two days. A non-aggression
          pact, ceasefire, or alliance blocks new attacks until you renounce it.
        </p>
      </div>

      {error ? (
        <p className="game-alert game-alert--error" role="alert">
          {error}
        </p>
      ) : null}

      <div className="diplomacy-grid">
        {rows.map((row) => {
          const pact = game.diplomacy.pacts[row.target]
          const activePacts = [
            pactActive(game, row.target, 'non-aggression')
              ? `Non-aggression ${daysLeft(pact?.nonAggressionUntil ?? 0, day)}d`
              : null,
            pactActive(game, row.target, 'ceasefire')
              ? `Ceasefire ${daysLeft(pact?.ceasefireUntil ?? 0, day)}d`
              : null,
            pactActive(game, row.target, 'trade')
              ? `Trade ${daysLeft(pact?.tradeUntil ?? 0, day)}d`
              : null,
            pactActive(game, row.target, 'alliance') ? 'Alliance' : null,
          ].filter((label): label is string => label !== null)
          const pending = row.offers.find((offer) => offer.status === 'pending')
          const history = row.offers
            .filter((offer) => offer.status !== 'pending')
            .slice(-3)

          return (
            <article key={row.target} className="diplomacy-card">
              <header className="diplomacy-card__header">
                <div>
                  <p className="section-kicker">Nation file</p>
                  <h3>{row.name}</h3>
                  <span>{BLOC_BY_ID[row.target].doctrine}</span>
                </div>
                <strong>{row.relation}</strong>
              </header>
              <div className="diplomacy-relation" aria-label={`Relation ${row.relation} of 100`}>
                <span style={{ width: `${Math.max(0, Math.min(100, row.relation))}%` }} />
              </div>

              <div className="diplomacy-envoys">
                <span>Envoys</span>
                <div className="diplomacy-envoys__controls">
                  <button
                    type="button"
                    aria-label={`Recall envoy from ${row.name}`}
                    disabled={row.envoys <= 0}
                    onClick={() => run(() => setEnvoy(game, row.target, row.envoys - 1))}
                  >
                    −
                  </button>
                  <strong>{row.envoys}</strong>
                  <button
                    type="button"
                    aria-label={`Assign envoy to ${row.name}`}
                    disabled={game.diplomacy.envoyPool <= 0}
                    onClick={() => run(() => setEnvoy(game, row.target, row.envoys + 1))}
                  >
                    +
                  </button>
                </div>
              </div>

              {activePacts.length > 0 ? (
                <div className="diplomacy-pacts">
                  {activePacts.map((label) => (
                    <span key={label}>{label}</span>
                  ))}
                  <button
                    type="button"
                    className="diplomacy-renounce"
                    onClick={() => run(() => renouncePact(game, row.target), 'order')}
                  >
                    Renounce
                  </button>
                </div>
              ) : (
                <p className="diplomacy-none">No standing agreement.</p>
              )}

              <div className="diplomacy-offers">
                {OFFER_KINDS.map((kind) => {
                  const check = canProposeOffer(game, row.target, kind)
                  return (
                    <button
                      key={kind}
                      type="button"
                      className="diplomacy-offer"
                      disabled={!check.ok}
                      title={
                        check.ok
                          ? `Requires relation ${OFFER_THRESHOLD[kind]}; costs ${OFFER_COST[kind]} political.`
                          : check.reason
                      }
                      onClick={() =>
                        run(() => proposeOffer(game, row.target, kind), 'order')
                      }
                    >
                      <span>{OFFER_LABEL[kind]}</span>
                      <small>
                        {OFFER_COST[kind]} pol · relation {OFFER_THRESHOLD[kind]}+
                      </small>
                    </button>
                  )
                })}
              </div>

              {pending ? (
                <div className="diplomacy-pending">
                  <span>
                    {OFFER_LABEL[pending.kind]} sent · response day {pending.responseDay}
                  </span>
                  <button
                    type="button"
                    onClick={() => run(() => withdrawOffer(game, pending.id))}
                  >
                    Withdraw
                  </button>
                </div>
              ) : null}

              {history.length > 0 ? (
                <ul className="diplomacy-history">
                  {history.map((offer) => (
                    <li key={offer.id}>
                      {OFFER_LABEL[offer.kind]} · {offer.status}
                    </li>
                  ))}
                </ul>
              ) : null}
            </article>
          )
        })}
      </div>

      <p className="diplomacy-note">
        A cold channel cannot carry an offer. Assign envoys and let relations warm before
        proposing a ceasefire or alliance. Renouncing a pact costs relations and unlocks the
        front again.
      </p>
    </Modal>
  )
}
