import { canIssueOrder, ORDERS } from '../engine/orders'
import { ALIGNMENT_THRESHOLD } from '../engine/diplomacy'
import { interceptionChance, STRATEGIC_STRIKE_DOOMSDAY } from '../engine/strategic'
import type { GameState, OrderType, RegionState } from '../engine/types'
import { Modal } from './Modal'

export function RegionalOrders({
  game,
  region,
  onOrder,
  onDiplomacy,
}: {
  game: GameState
  region: RegionState
  onOrder: (order: OrderType) => void
  onDiplomacy: () => void
}) {
  const target =
    region.owner === 'neutral' ? 'neutral' : region.owner === game.playerBloc ? 'owned' : 'rival'
  return (
    <section className="regional-orders">
      <h3>Regional orders</h3>
      {target === 'neutral' && (
        <p>
          Influence {region.alignments[game.playerBloc]} / {ALIGNMENT_THRESHOLD} · Reach the
          threshold to gain control.
        </p>
      )}
      {ORDERS.filter((o) => o.target === target && o.id !== 'assault' && o.id !== 'deploy').map(
        (o) => {
          const check = canIssueOrder(game, o.id, region.id)
          const strike = o.id === 'strategic-strike'
          return (
            <button
              key={o.id}
              className={strike ? 'strike' : ''}
              onClick={() => onOrder(o.id)}
              disabled={!check.ok}
            >
              <span>
                {o.name}
                {strike ? '…' : ''}
                <b>
                  {o.cost} political{o.industry ? ' + ' + o.industry + ' industry' : ''}
                  {o.warheads ? ' + ' + o.warheads + ' warheads' : ''}
                </b>
              </span>
              <small>
                {check.ok
                  ? strike
                    ? 'Review escalation and interception risk'
                    : o.effect
                  : check.reason}
              </small>
            </button>
          )
        },
      )}
      {target !== 'owned' && <button onClick={onDiplomacy}>Open diplomacy →</button>}
    </section>
  )
}

export function StrikeReview({
  game,
  region,
  onClose,
  confirm,
}: {
  game: GameState
  region: RegionState
  onClose: () => void
  confirm: () => void
}) {
  return (
    <Modal title={`Strike ${region.name}?`} eyebrow="Strategic warning" onClose={onClose}>
      <p>
        Even an intercepted launch costs {STRATEGIC_STRIKE_DOOMSDAY} minutes on the Doomsday Clock.{' '}
        {game.clock.doomsday <= STRATEGIC_STRIKE_DOOMSDAY && (
          <strong>This launch will end the war at midnight.</strong>
        )}
      </p>
      <p>
        Interception chance is {Math.round(interceptionChance(game, region.id) * 100)}%. A hit
        damages industry and garrison strength and triggers nuclear winter worldwide.
      </p>
      <div className="modal__actions">
        <button className="stamp-button stamp-button--ghost" onClick={onClose}>
          Cancel
        </button>
        <button className="stamp-button" data-cue="warning" onClick={confirm}>
          Confirm strike
        </button>
      </div>
    </Modal>
  )
}
