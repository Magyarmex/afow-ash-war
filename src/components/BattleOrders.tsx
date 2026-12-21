import { DOCTRINES, fieldOptions, commitSupport } from '../engine/field'
import type { GameState, OperationalBattle } from '../engine/types'
import { playCue } from '../ui/audio'
import { blocShortName } from '../ui/format'
import { Modal } from './Modal'

export function BattleOrders({
  game,
  battle,
  onClose,
  onChange,
}: {
  game: GameState
  battle: OperationalBattle
  onClose: () => void
  onChange: (next: GameState) => void
}) {
  const player = game.blocs[game.playerBloc]
  const attacking = battle.attackerBloc === game.playerBloc
  const options = fieldOptions(game, battle)
  return (
    <Modal
      title={game.regions[battle.regionId].name + ' · Battle orders'}
      eyebrow={`Day ${battle.days} of 20 · ${attacking ? 'Attacking' : 'Defending'}`}
      onClose={onClose}
    >
      <div className="intervention">
        <p>
          {blocShortName(battle.attackerBloc)} attack {Math.round(battle.progress)}% ·{' '}
          {battle.lastDelta >= 0 ? '+' : ''}
          {battle.lastDelta.toFixed(1)} today
        </p>
        <progress max="100" value={battle.progress} />
        <p>
          {attacking
            ? 'Reach 100% to take the region.'
            : 'Keep the attack below 100% to hold the region.'}{' '}
          At zero or after day 20, defenders win. You can intervene once per battle or let it play
          out.
        </p>
        <b>
          {player.industry} industry · {player.conventional} conventional · {game.clock.escalation}%
          escalation
        </b>
        {options.map((option) => {
          const blocked =
            option.id === 'supply' && !option.units.length
              ? 'No formation here'
              : option.cost > player[option.resource]
                ? 'Insufficient reserves'
                : ''
          return (
            <button
              key={option.id}
              disabled={!!blocked}
              data-sound="none"
              onClick={() => {
                onChange(commitSupport(game, battle.id, option.id))
                playCue(
                  option.id === 'push'
                    ? 'assault'
                    : option.id === 'supply'
                      ? 'supplies'
                      : 'shelter',
                )
                onClose()
              }}
            >
              <strong>
                {option.name} · {option.cost} {option.resource}
              </strong>
              {option.detail}
              {blocked && <small>{blocked}</small>}
            </button>
          )
        })}
        <p>{DOCTRINES[game.playerBloc]}</p>
        <button className="stamp-button stamp-button--ghost" onClick={onClose}>
          Decide later
        </button>
      </div>
    </Modal>
  )
}
