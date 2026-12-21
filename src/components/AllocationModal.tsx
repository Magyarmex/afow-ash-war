import { useState } from 'react'
import { calculateEconomy, setPlayerAllocation, validateAllocation } from '../engine/economy'
import { DEFAULT_ALLOCATION } from '../engine/state'
import type { EconomyAllocation, GameState } from '../engine/types'
import { Modal } from './Modal'

interface AllocationModalProps {
  game: GameState
  onChange: (next: GameState) => void
  onClose: () => void
}

const ALLOCATION_ROWS: Array<{ key: keyof EconomyAllocation; label: string; note: string }> = [
  {
    key: 'conventional',
    label: 'Conventional forces',
    note: 'Ground, air, and naval readiness.',
  },
  {
    key: 'strategic',
    label: 'Strategic forces',
    note: 'Deterrence and long-range systems.',
  },
  {
    key: 'infrastructure',
    label: 'Infrastructure',
    note: 'Power and trade indicators.',
  },
  {
    key: 'civilDefense',
    label: 'Civil defense',
    note: 'Shelters, clinics, and stability.',
  },
  {
    key: 'research',
    label: 'Research',
    note: 'Research reserve and project speed.',
  },
]

export function AllocationModal({ game, onChange, onClose }: AllocationModalProps) {
  const [allocation, setAllocation] = useState<EconomyAllocation>(() => ({
    ...game.blocs[game.playerBloc].allocation,
  }))
  const [error, setError] = useState<string | null>(null)
  const forecast = calculateEconomy(
    {
      ...game,
      blocs: { ...game.blocs, [game.playerBloc]: { ...game.blocs[game.playerBloc], allocation } },
    },
    game.playerBloc,
  )
  const errors = validateAllocation(allocation)
  const total = Object.values(allocation).reduce((sum, value) => sum + value, 0)

  const update = (key: keyof EconomyAllocation, value: number) => {
    setAllocation((current) => ({ ...current, [key]: value }))
  }

  const apply = () => {
    try {
      setError(null)
      onChange(setPlayerAllocation(game, allocation))
      onClose()
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'The allocation could not be saved.')
    }
  }

  return (
    <Modal
      title="Industrial allocation"
      eyebrow="Economic directive / standing order"
      onClose={onClose}
      className="modal--allocation"
      tutorialId="economy-modal"
    >
      <p className="modal-note">
        Choose a production plan or adjust the sliders. Shares must total 100%. Production runs
        every seventh day.
      </p>
      <div className="profiles">
        {[
          {
            name: 'Mobilize',
            conventional: 55,
            strategic: 10,
            infrastructure: 10,
            civilDefense: 15,
            research: 10,
          },
          {
            name: 'Protect civilians',
            conventional: 15,
            strategic: 0,
            infrastructure: 30,
            civilDefense: 45,
            research: 10,
          },
          {
            name: 'Innovation',
            conventional: 15,
            strategic: 5,
            infrastructure: 10,
            civilDefense: 15,
            research: 55,
          },
        ].map(({ name, ...plan }) => (
          <button
            className="stamp-button stamp-button--ghost"
            key={name}
            onClick={() => setAllocation(plan)}
          >
            {name}
          </button>
        ))}
      </div>
      <p className="forecast" aria-live="polite">
        {total === 100
          ? `Weekly output · +${forecast.conventionalGain} conventional · +${forecast.strategicGain} warheads · +${forecast.infrastructureGain} power & trade · +${forecast.defenseGain} defense · +${forecast.researchIncome} research`
          : total < 100
            ? `Allocate ${100 - total}% more`
            : `Reduce shares by ${total - 100}%`}
      </p>
      <div className="allocation-rows">
        {ALLOCATION_ROWS.map((row) => (
          <label key={row.key} className="allocation-row">
            <span className="allocation-row__heading">
              <strong>{row.label}</strong>
              <span>{allocation[row.key]}%</span>
            </span>
            <span className="allocation-row__note">{row.note}</span>
            <input
              type="range"
              min={0}
              max={100}
              step={1}
              value={allocation[row.key]}
              onChange={(event) => update(row.key, Number(event.target.value))}
              aria-label={row.label}
            />
          </label>
        ))}
      </div>
      <div
        className={
          total === 100 ? 'allocation-total' : 'allocation-total allocation-total--invalid'
        }
      >
        <span>Total allocation</span>
        <strong>{total}%</strong>
      </div>
      {errors.length > 0 ? (
        <p className="form-error" role="status" aria-live="polite">
          {errors[0]}
        </p>
      ) : null}
      {error ? (
        <p className="form-error" role="alert">
          {error}
        </p>
      ) : null}
      <div className="modal__actions">
        <button
          type="button"
          className="stamp-button stamp-button--ghost"
          data-cue="select"
          onClick={() => setAllocation({ ...DEFAULT_ALLOCATION })}
        >
          Reset to default
        </button>
        <button
          type="button"
          className="stamp-button"
          data-cue="allocation"
          onClick={apply}
          disabled={errors.length > 0}
        >
          File directive
        </button>
      </div>
    </Modal>
  )
}
