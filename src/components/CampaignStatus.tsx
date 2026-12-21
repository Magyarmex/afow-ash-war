import { computeEnding, DECISIVE_REGION_COUNT, MIN_VICTORY_REGIONS } from '../engine/ending'
import { campaignMissions, type MISSIONS, missionDone } from '../engine/missions'
import type { GameState } from '../engine/types'
import { Modal } from './Modal'

export function CampaignStatus({
  game,
  onClose,
  onOpen,
}: {
  game: GameState
  onClose: () => void
  onOpen: (station: (typeof MISSIONS)[number]['station']) => void
}) {
  const forecast = computeEnding(game)
  const player = game.blocs[game.playerBloc]
  return (
    <Modal
      title="Campaign objectives"
      eyebrow={`Day ${game.operational.day} of ${game.operational.maxDays}`}
      onClose={onClose}
    >
      <div className="status-report">
        <h3>If the war ended today · {forecast.title}</h3>
        <p>
          Win with 55% military power and at least {MIN_VICTORY_REGIONS} regions. Territory,
          garrisons and forts support your reserves. Losing all ground or letting a rival take{' '}
          {DECISIVE_REGION_COUNT} regions means defeat.
        </p>
        <p>
          At 65% survival you can still secure a lasting peace without victory. Below 40%, even a
          victory leaves a broken world. Midnight ends the campaign in collapse.
        </p>
        <div className="indicator-grid">
          {Object.entries({
            military: forecast.militaryVictory,
            survival: forecast.civilizationSurvival,
            ...game.indicators,
            exhaustion: game.clock.warExhaustion,
            escalation: game.clock.escalation,
            restraint: game.clock.peaceBattalion,
            stability: player.stability,
          }).map(([key, n]) => (
            <label key={key}>
              {key} <b>{n}%</b>
              <meter min={0} max={100} value={n} />
            </label>
          ))}
        </div>
        <p>
          Defense {player.defense} · Orbital shield {player.orbital} · {game.clock.doomsday} min to
          midnight.{' '}
          {game.flags['nuclear-winter']
            ? 'Nuclear winter is draining food, power and medicine.'
            : 'Escalation of 80 or more pushes the clock forward each week.'}
        </p>
        {game.mode !== 'observer' && (
          <>
            <h3>Optional missions</h3>
            <p>Rewards go straight to your reserves. Select a mission to open its controls.</p>
            {campaignMissions(game).map((m) => (
              <button key={m.id} disabled={missionDone(game, m)} onClick={() => onOpen(m.station)}>
                <span>
                  <strong>{m.name}</strong>
                  {m.task}
                </span>
                <b>
                  {missionDone(game, m) ? '✓ Earned' : '+' + m.reward} {m.resource}
                </b>
              </button>
            ))}
          </>
        )}
      </div>
    </Modal>
  )
}
