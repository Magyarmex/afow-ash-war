import { useState } from 'react'
import { setPlayerAllocation, validateAllocation } from '../engine/economy'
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
        Set the standing shares of industrial capacity. They apply every turn until changed. The
        five shares must total 100 percent before the directive can be filed.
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
      <div className={total === 100 ? 'allocation-total' : 'allocation-total allocation-total--invalid'}>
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
