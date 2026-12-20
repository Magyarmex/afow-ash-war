import { useState } from 'react'
import { MAX_ORDERS_PER_TURN, ORDERS, canIssueOrder, issueOrder } from '../engine/orders'
import { findAssaultTarget } from '../engine/combat'
import type { GameState, OrderType, RegionId } from '../engine/types'
import { blocShortName } from '../ui/format'

interface OrderPanelProps {
  game: GameState
  regionId: RegionId | null
  onChange: (next: GameState) => void
}

function OrderIcon({ type }: { type: OrderType }) {
  switch (type) {
    case 'fortify':
      return (
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path d="M12 3 20 6v6c0 4.5-3.2 7.5-8 9-4.8-1.5-8-4.5-8-9V6Z" />
          <path d="M8 11h8M12 7v8" />
        </svg>
      )
    case 'industrial-grant':
      return (
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path d="M3 20V9l5 3V9l5 3V9l5 3v8Z" />
          <path d="M5 20v-4h3v4M12 20v-4h3v4M20 20V4" />
        </svg>
      )
    case 'civil-defense':
      return (
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path d="M3 11 12 4l9 7" />
          <path d="M5 10v10h14V10" />
          <path d="M12 13v5M9.5 15.5h5" />
        </svg>
      )
    case 'garrison':
      return (
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <circle cx="8" cy="8" r="2.4" />
          <circle cx="16" cy="8" r="2.4" />
          <path d="M3 20v-2c0-2.6 2.2-4.5 5-4.5s5 1.9 5 4.5v2" />
          <path d="M11 20v-2c0-2.6 2.2-4.5 5-4.5s5 1.9 5 4.5v2" />
        </svg>
      )
    case 'deploy':
      return (
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path d="M12 3v11M8 10l4 4 4-4" />
          <path d="M4 17v3h16v-3" />
        </svg>
      )
    case 'assault':
      return (
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path d="M4 20 20 4M14 4h6v6" />
          <path d="M4 4h6v6" />
          <path d="M4 20 10 14" />
        </svg>
      )
    case 'strategic-strike':
      return (
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <circle cx="12" cy="12" r="8" />
          <circle cx="12" cy="12" r="2.2" />
          <path d="M12 2v5M12 17v5M2 12h5M17 12h5" />
        </svg>
      )
    case 'diplomatic-overture':
      return (
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <circle cx="9" cy="12" r="5.5" />
          <circle cx="15" cy="12" r="5.5" />
          <path d="M9 9.5c1.5 1.2 1.5 3.8 0 5M15 9.5c-1.5 1.2-1.5 3.8 0 5" />
        </svg>
      )
  }
}

export function OrderPanel({ game, regionId, onChange }: OrderPanelProps) {
  const [error, setError] = useState<string | null>(null)
  const region = regionId ? game.regions[regionId] : null
  const remaining = Math.max(0, MAX_ORDERS_PER_TURN - game.ordersThisTurn)
  const player = game.blocs[game.playerBloc]
  const assaultTarget =
    region && region.owner === game.playerBloc
      ? findAssaultTarget(game, region.id, game.playerBloc)
      : null

  const submit = (orderType: OrderType) => {
    if (!regionId) return
    try {
      setError(null)
      onChange(issueOrder(game, orderType, regionId))
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'The order could not be issued.')
    }
  }

  return (
    <section className="orders">
      <header className="orders__header">
        <div>
          <p className="section-kicker">Orders / turn {game.turn}</p>
          <h2>Regional directive</h2>
        </div>
        <div className="orders__slots">
          <span>Slots</span>
          <strong>
            {remaining} / {MAX_ORDERS_PER_TURN}
          </strong>
        </div>
      </header>

      {region ? (
        <p className="orders__target">
          Target: <strong>{region.name}</strong> · {blocShortName(region.owner)} ·{' '}
          {player.political} political · {player.strategic} warheads
        </p>
      ) : (
        <p className="orders__target">Select a region on the map table to open its order sheet.</p>
      )}

      {remaining === 0 ? (
        <p className="orders__notice">All order slots are used. End the turn to reset them.</p>
      ) : null}

      <div className="order-list">
        {ORDERS.map((order) => {
          const check = regionId
            ? canIssueOrder(game, order.id, regionId)
            : { ok: false, reason: 'Select a region first.' }
          const disabled = !check.ok || game.phase !== 'orders'
          return (
            <article key={order.id} className="order-row">
              <span className="order-row__icon">
                <OrderIcon type={order.id} />
              </span>
              <div className="order-row__text">
                <h3>{order.name}</h3>
                <p>{order.description}</p>
                <div className="order-row__meta">
                  <span>{order.effect}</span>
                  <span>{order.cost} political</span>
                  {order.warheads ? <span>{order.warheads} warheads</span> : null}
                  {order.id === 'assault' && assaultTarget ? (
                    <span>Target: {game.regions[assaultTarget]?.name}</span>
                  ) : null}
                </div>
              </div>
              <button
                type="button"
                className="stamp-button order-row__button"
                onClick={() => submit(order.id)}
                disabled={disabled}
                title={check.reason ?? order.description}
                aria-label={
                  region ? `Issue ${order.name} in ${region.name}` : `Issue ${order.name}`
                }
              >
                Issue
              </button>
            </article>
          )
        })}
      </div>

      {error ? (
        <p className="form-error" role="alert">
          {error}
        </p>
      ) : null}
    </section>
  )
}
