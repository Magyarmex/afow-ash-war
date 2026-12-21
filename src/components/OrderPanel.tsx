import { useState } from 'react'
import { MAX_ORDERS_PER_TURN, ORDERS, canIssueOrder, issueOrder } from '../engine/orders'
import { findAssaultTarget } from '../engine/combat'
import type { GameState, OrderType, RegionId } from '../engine/types'
import { orderCue, playCue } from '../ui/audio'
import { blocShortName } from '../ui/format'

interface OrderPanelProps {
  game: GameState
  regionId: RegionId | null
  onChange: (next: GameState) => void
  onUndo?: () => void
  canUndo?: boolean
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

export function OrderPanel({
  game,
  regionId,
  onChange,
  onUndo,
  canUndo = false,
}: OrderPanelProps) {
  const [error, setError] = useState<string | null>(null)
  const [showUnavailable, setShowUnavailable] = useState(false)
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
      playCue(orderCue(orderType))
    } catch (caught) {
      playCue('error')
      setError(caught instanceof Error ? caught.message : 'The order could not be issued.')
    }
  }

  const rows = ORDERS.map((order) => {
    const check = regionId
      ? canIssueOrder(game, order.id, regionId)
      : { ok: false, reason: 'Select a region first.' }
    return {
      order,
      check,
      disabled: !check.ok || game.phase !== 'orders',
      available: check.ok && game.phase === 'orders',
    }
  })
  const availableCount = rows.filter((row) => row.available).length
  const showAll = showUnavailable || availableCount === 0
  const visibleRows = showAll ? rows : rows.filter((row) => row.available)

  return (
    <section className="orders" data-tutorial="orders">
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
          Target: <strong>{region.name}</strong> · {blocShortName(region.owner)} · garrison{' '}
          {region.garrison} · fortification {region.fortification}/6 · {player.political}{' '}
          political · {player.strategic} warheads
        </p>
      ) : (
        <p className="orders__target">Select a region on the map table to open its order sheet.</p>
      )}

      {remaining === 0 ? (
        <p className="orders__notice">All order slots are used. End the turn to reset them.</p>
      ) : null}
      {availableCount === 0 ? (
        <p className="orders__notice">
          No legal orders from this region. Select another region or review the dossier.
        </p>
      ) : null}
      {onUndo && canUndo ? (
        <button type="button" className="orders__undo" data-cue="back" onClick={onUndo}>
          Undo last order
        </button>
      ) : null}
      {availableCount > 0 && availableCount < rows.length ? (
        <button
          type="button"
          className="orders__filter"
          data-cue="select"
          onClick={() => setShowUnavailable((current) => !current)}
        >
          {showUnavailable ? 'Hide unavailable orders' : `Show all orders (${rows.length})`}
        </button>
      ) : null}

      <div className="order-list">
        {visibleRows.map(({ order, check, disabled }) => {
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
                  {order.industry ? <span>{order.industry} industry</span> : null}
                  {order.warheads ? <span>{order.warheads} warheads</span> : null}
                  {order.id === 'assault' && assaultTarget ? (
                    <span>Target: {game.regions[assaultTarget]?.name}</span>
                  ) : null}
                </div>
                {disabled && check.reason ? (
                  <p id={`order-reason-${order.id}`} className="order-row__reason">
                    {check.reason}
                  </p>
                ) : null}
              </div>
              <button
                type="button"
                className="stamp-button order-row__button"
                data-sound="none"
                onClick={() => submit(order.id)}
                disabled={disabled}
                title={check.reason ?? order.description}
                aria-describedby={disabled && check.reason ? `order-reason-${order.id}` : undefined}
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
