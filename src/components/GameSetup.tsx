import { useState } from 'react'
import { PLAYABLE_BLOCS } from '../data/blocs'
import { LAB_PRESETS, projectToSandbox } from '../data/lab'
import { loadLabProjects } from '../engine/lab'
import type {
  GameMode,
  GameState,
  LabProject,
  PlayableBlocId,
  SandboxOverrides,
} from '../engine/types'
import type { Preferences } from '../ui/preferences'
import { blocName } from '../ui/format'
import { BlocEmblem, type Bloc } from './BlocEmblems'
import { SoundToggle } from './SoundToggle'

interface GameSetupProps {
  onBack: () => void
  onStart: (options: {
    seed: string
    playerBloc: PlayableBlocId
    mode: GameMode
    maxTurns?: number
    sandbox?: SandboxOverrides
    labProject?: string
  }) => void
  savedGame: GameState | null
  onContinue: () => void
  preferences: Preferences
  onPreferencesChange: (patch: Partial<Preferences>) => void
}

const MODES: Array<{
  id: GameMode
  name: string
  description: string
  hint: string
}> = [
  {
    id: 'alternate',
    name: 'Alternate History',
    description: 'The 1983 divergence. Weighted events and the full strategic clock.',
    hint: 'The standard open campaign. Events are drawn by weight from the eligible archive.',
  },
  {
    id: 'historical',
    name: 'Historical Campaign',
    description: 'The canonical seven-month Ash War, with events drawn in archive order.',
    hint: 'The first eligible event in archive order is used. The seed is pinned to AFOW-1983.',
  },
  {
    id: 'sandbox',
    name: 'Sandbox',
    description: 'Custom starting conditions and campaign length.',
    hint: 'Start with your own pools, stability, Doomsday clock, and campaign length. Overrides are logged.',
  },
  {
    id: 'observer',
    name: 'Observer',
    description: 'The AI plays every bloc while you watch and may pause.',
    hint: 'The war runs itself. You can pause the observer clock and inspect any region.',
  },
]

const EMPTY_SANDBOX_INPUTS = {
  industry: '',
  research: '',
  political: '',
  stability: '',
  conventional: '',
  strategic: '',
  defense: '',
  orbital: '',
  doomsday: '',
  maxTurns: '',
}

type SandboxField = keyof typeof EMPTY_SANDBOX_INPUTS

const SANDBOX_FIELDS: Array<{ key: SandboxField; label: string; min: number; max: number }> = [
  { key: 'industry', label: 'Industry', min: 0, max: 999 },
  { key: 'research', label: 'Research', min: 0, max: 999 },
  { key: 'political', label: 'Political', min: 0, max: 999 },
  { key: 'stability', label: 'Stability', min: 0, max: 100 },
  { key: 'conventional', label: 'Conventional pool', min: 0, max: 999 },
  { key: 'strategic', label: 'Strategic warheads', min: 0, max: 999 },
  { key: 'defense', label: 'Defense', min: 0, max: 999 },
  { key: 'orbital', label: 'Orbital', min: 0, max: 999 },
  { key: 'doomsday', label: 'Doomsday minutes', min: 1, max: 60 },
  { key: 'maxTurns', label: 'Campaign turns', min: 1, max: 60 },
]

const BLOC_STATS: Array<{ key: keyof (typeof PLAYABLE_BLOCS)[number]; label: string }> = [
  { key: 'startingIndustry', label: 'Industry' },
  { key: 'startingResearch', label: 'Research' },
  { key: 'startingPolitical', label: 'Political' },
  { key: 'startingStability', label: 'Stability' },
]

export function GameSetup({
  onBack,
  onStart,
  savedGame,
  onContinue,
  preferences,
  onPreferencesChange,
}: GameSetupProps) {
  const [selectedBloc, setSelectedBloc] = useState<PlayableBlocId>('atlantic')
  const [selectedMode, setSelectedMode] = useState<GameMode>('alternate')
  const [seed, setSeed] = useState('AFOW-1983')
  const [sandboxInputs, setSandboxInputs] = useState(EMPTY_SANDBOX_INPUTS)
  const [savedLabProjects] = useState<LabProject[]>(() => {
    try {
      return loadLabProjects(window.localStorage)
    } catch {
      return []
    }
  })
  const [selectedLabProjectId, setSelectedLabProjectId] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [confirmReplace, setConfirmReplace] = useState(false)
  const selected = PLAYABLE_BLOCS.find((bloc) => bloc.id === selectedBloc) ?? PLAYABLE_BLOCS[0]
  const selectedModeDefinition = MODES.find((mode) => mode.id === selectedMode) ?? MODES[0]
  const labProjects = [...LAB_PRESETS, ...savedLabProjects]
  const selectedLabProject =
    labProjects.find((project) => project.id === selectedLabProjectId) ?? null
  const selectedLabOverrides = selectedLabProject
    ? projectToSandbox(selectedLabProject)
    : null

  const selectMode = (mode: GameMode) => {
    setSelectedMode(mode)
    setError(null)
    if (mode === 'historical') setSeed('AFOW-1983')
  }

  const begin = () => {
    const trimmed = seed.trim()
    if (!trimmed) {
      setError('Enter an operation seed before beginning.')
      return
    }
    setError(null)
    let maxTurns = 30
    let sandbox: SandboxOverrides | undefined
    let labProject: string | undefined
    if (selectedMode === 'sandbox') {
      sandbox = selectedLabProject ? projectToSandbox(selectedLabProject) : {}
      labProject = selectedLabProject?.name
      for (const field of SANDBOX_FIELDS) {
        const raw = sandboxInputs[field.key].trim()
        if (!raw) continue
        const value = Number(raw)
        if (!Number.isFinite(value)) {
          setError(`Sandbox field ${field.label} must be a number.`)
          return
        }
        if (field.key === 'maxTurns') {
          if (!Number.isInteger(value) || value < field.min || value > field.max) {
            setError('Campaign turns must be a whole number between 1 and 60.')
            return
          }
          maxTurns = value
        } else {
          sandbox[field.key] = Math.round(Math.min(field.max, Math.max(field.min, value)))
        }
      }
    }
    if (savedGame && !confirmReplace) {
      setConfirmReplace(true)
      return
    }
    onStart({
      seed: selectedMode === 'historical' ? 'AFOW-1983' : trimmed,
      playerBloc: selectedBloc,
      mode: selectedMode,
      maxTurns,
      sandbox,
      labProject,
    })
  }

  return (
    <main className="setup-screen">
      <header className="setup-bar">
        <div>
          <span className="setup-bar__mark">AFOW / Strategic Command</span>
          <span className="setup-bar__meta">
            New operation / {selectedModeDefinition.name}
          </span>
        </div>
        <span className="setup-bar__tools">
          <SoundToggle preferences={preferences} onPreferencesChange={onPreferencesChange} />
          <button
            type="button"
            className="stamp-button stamp-button--ghost"
            data-cue="back"
            onClick={onBack}
          >
            Back to title
          </button>
        </span>
      </header>

      <div className="setup-grid">
        <section className="setup-form">
          <p className="setup-kicker">Operation file / 1983</p>
          <h1 className="setup-title">Open a new command</h1>
          <p className="setup-lead">
            Choose a scenario and the bloc you will lead. The war room opens at 11:30 on the
            Doomsday Clock.
          </p>

          {savedGame ? (
            <div className="setup-resume">
              <div>
                <span className="section-kicker">Saved operation</span>
                <p>
                  Turn {savedGame.turn} of {savedGame.maxTurns} ·{' '}
                  {blocName(savedGame.playerBloc)} · {savedGame.seed}
                </p>
              </div>
              <button
                type="button"
                className="stamp-button"
                data-cue="confirm"
                onClick={onContinue}
              >
                Resume operation
              </button>
            </div>
          ) : null}
          {savedGame ? (
            <p className="setup-warning">
              Starting a new operation will replace the saved operation in this browser.
            </p>
          ) : null}

          <section className="setup-section">
            <div className="setup-section__heading">
              <span className="setup-step">01</span>
              <h2>Scenario</h2>
              <span className="setup-section__note">Mode selection</span>
            </div>
            <div className="mode-grid">
              {MODES.map((mode) => (
                <button
                  key={mode.id}
                  type="button"
                  className={[
                    'mode-card',
                    mode.id === selectedMode ? 'is-selected' : '',
                  ]
                    .filter(Boolean)
                    .join(' ')}
                  onClick={() => selectMode(mode.id)}
                  aria-pressed={mode.id === selectedMode}
                  data-cue="select"
                >
                  <span className="mode-card__name">{mode.name}</span>
                  <span className="mode-card__description">{mode.description}</span>
                  <span className="mode-card__status">
                    {mode.id === selectedMode ? 'Selected' : 'Available'}
                  </span>
                </button>
              ))}
            </div>
            <p className="setup-hint">{selectedModeDefinition.hint}</p>
          </section>

          <section className="setup-section">
            <div className="setup-section__heading">
              <span className="setup-step">02</span>
              <h2>Command</h2>
              <span className="setup-section__note">
                {selectedMode === 'observer' ? 'Choose the bloc you watch' : 'Choose your bloc'}
              </span>
            </div>
            <div className="setup-blocs">
              {PLAYABLE_BLOCS.map((bloc) => {
                const id = bloc.id as Bloc
                const selectedBlocCard = bloc.id === selectedBloc
                return (
                  <button
                    key={bloc.id}
                    type="button"
                    className={[
                      'setup-bloc',
                      `setup-bloc--${bloc.id}`,
                      selectedBlocCard ? 'is-selected' : '',
                    ]
                      .filter(Boolean)
                      .join(' ')}
                    onClick={() => setSelectedBloc(bloc.id as PlayableBlocId)}
                    aria-pressed={selectedBlocCard}
                    data-cue="select"
                  >
                    <BlocEmblem bloc={id} />
                    <span className="setup-bloc__name">{bloc.name}</span>
                    <span className="setup-bloc__doctrine">{bloc.doctrine}</span>
                  </button>
                )
              })}
            </div>
          </section>

          <section className="setup-section setup-section--seed">
            <div className="setup-section__heading">
              <span className="setup-step">03</span>
              <h2>Seed</h2>
              <span className="setup-section__note">Reproducible history</span>
            </div>
            <label className="seed-field">
              <span>Operation seed</span>
              <input
                type="text"
                value={seed}
                onChange={(event) => setSeed(event.target.value)}
                disabled={selectedMode === 'historical'}
                maxLength={48}
                spellCheck={false}
                placeholder="AFOW-1983"
              />
            </label>
            <p className="setup-hint">
              {selectedMode === 'historical'
                ? 'The Historical Campaign uses the canonical seed and scripted event order.'
                : 'The same seed and bloc produce the same events. Use a new seed for a different war.'}
            </p>
          </section>

          {selectedMode === 'sandbox' ? (
            <section className="setup-section">
              <div className="setup-section__heading">
                <span className="setup-step">04</span>
                <h2>Sandbox overrides</h2>
                <span className="setup-section__note">Optional</span>
              </div>
              <label className="seed-field sandbox-lab-field">
                <span>Laboratory loadout</span>
                <select
                  value={selectedLabProjectId}
                  onChange={(event) => setSelectedLabProjectId(event.target.value)}
                >
                  <option value="">None — standard sandbox</option>
                  <optgroup label="Presets">
                    {LAB_PRESETS.map((project) => (
                      <option key={project.id} value={project.id}>
                        {project.name}
                      </option>
                    ))}
                  </optgroup>
                  {savedLabProjects.length > 0 ? (
                    <optgroup label="Saved projects">
                      {savedLabProjects.map((project) => (
                        <option key={project.id} value={project.id}>
                          {project.name}
                        </option>
                      ))}
                    </optgroup>
                  ) : null}
                </select>
              </label>
              {selectedLabProject && selectedLabOverrides ? (
                <p className="setup-hint">
                  {selectedLabProject.name} sets conventional {selectedLabOverrides.conventional},
                  strategic {selectedLabOverrides.strategic}, defense {selectedLabOverrides.defense},
                  and stability {selectedLabOverrides.stability}. Entered fields below override the
                  loadout. Laboratory loadouts are fictional and abstract.
                </p>
              ) : (
                <p className="setup-hint">
                  Optional fictional loadout. Its abstract values replace the sandbox defaults
                  unless you enter a field below.
                </p>
              )}
              <div className="sandbox-grid">
                {SANDBOX_FIELDS.map((field) => (
                  <label key={field.key} className="seed-field sandbox-field">
                    <span>{field.label}</span>
                    <input
                      type="number"
                      min={field.min}
                      max={field.max}
                      value={sandboxInputs[field.key]}
                      onChange={(event) =>
                        setSandboxInputs((current) => ({
                          ...current,
                          [field.key]: event.target.value,
                        }))
                      }
                      placeholder={`Default (${field.min}–${field.max})`}
                    />
                  </label>
                ))}
              </div>
              <p className="setup-hint">
                Empty fields keep the default. Pool and clock values are clamped to the game
                limits; campaign turns must be a whole number from 1 to 60. Overrides are reported
                in the field log.
              </p>
            </section>
          ) : null}

          {error ? (
            <p className="form-error" role="alert">
              {error}
            </p>
          ) : null}

          <div className="setup-actions">
            <button
              type="button"
              className="operation-button"
              data-cue="confirm"
              onClick={begin}
            >
              {savedGame && confirmReplace ? 'Replace saved operation' : 'Begin operation'}
            </button>
            <p className="setup-actions__note">
              The operation begins on turn 1. You may return to the title at any time; progress
              is autosaved.
            </p>
          </div>
        </section>

        <aside className="setup-brief">
          <p className="section-kicker">Operation brief</p>
          <div className={`setup-brief__emblem setup-brief__emblem--${selected.id}`}>
            <BlocEmblem bloc={selected.id as Bloc} />
          </div>
          <h2>{selected.name}</h2>
          <p className="setup-brief__doctrine">{selected.doctrine}</p>
          <p className="setup-brief__description">{selected.description}</p>
          <dl className="setup-brief__stats">
            {BLOC_STATS.map((stat) => (
              <div key={stat.key}>
                <dt>{stat.label}</dt>
                <dd>{selected[stat.key]}</dd>
              </div>
            ))}
          </dl>
          <div className="setup-brief__guide">
            <p className="section-kicker">Opening moves</p>
            <ol>
              <li>Select a region and issue up to two orders per turn.</li>
              <li>Deploy from the conventional pool, then assault adjacent rivals.</li>
              <li>Spend strategic warheads carefully; every strike moves the Doomsday Clock.</li>
              <li>Choose a research project so the bureau is never idle.</li>
              <li>Adjust industrial allocation when the war shifts.</li>
              <li>End the turn; resolve any event that arrives.</li>
            </ol>
          </div>
        </aside>
      </div>
    </main>
  )
}
