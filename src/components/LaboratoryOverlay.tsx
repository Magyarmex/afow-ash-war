import { useState } from 'react'
import {
  LAB_DISCLAIMER,
  LAB_PRESETS,
  LAB_SLOTS,
  LAB_STATS,
  LAB_STAT_MAXES,
  cloneLabProject,
  computeLabStats,
  designFieldCost,
  designFieldBonus,
  projectToSandbox,
} from '../data/lab'
import {
  copyLabProject,
  deleteLabProject,
  duplicateLabProject,
  loadLabProjects,
  saveLabProject,
} from '../engine/lab'
import { alreadyFieldedDesign } from '../engine/design'
import type { GameState, LabProject, LabSlotId, LabStats } from '../engine/types'
import { playCue } from '../ui/audio'
import { Modal } from './Modal'

interface LaboratoryOverlayProps {
  onClose: () => void
  campaign?: {
    research: number
    industry: number
    history: Pick<GameState, 'fieldedDesigns' | 'designHistory'>
    onField: (project: LabProject) => void
  }
}

function newProjectId(): string {
  return `custom-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`
}

function statLine(stats: LabStats): string {
  return `Reach ${stats.reach} / Subtlety ${stats.subtlety} / Resilience ${stats.resilience} / Restraint ${stats.restraint}`
}

const NODE_POSITIONS = [
  { x: 180, y: 38 },
  { x: 264, y: 98 },
  { x: 232, y: 196 },
  { x: 128, y: 196 },
  { x: 96, y: 98 },
]

function NodeShape({ slotId }: { slotId: LabSlotId }) {
  if (slotId === 'frame') {
    return <rect x="-22" y="-22" width="44" height="44" rx="2" />
  }
  if (slotId === 'seeker') {
    return <circle r="22" />
  }
  if (slotId === 'effector') {
    return <path d="M0 -25 L25 0 L0 25 L-25 0 Z" />
  }
  if (slotId === 'veil') {
    return <path d="M-20 -12 L0 -24 L20 -12 L20 12 L0 24 L-20 12 Z" />
  }
  return <rect x="-26" y="-16" width="52" height="32" rx="2" />
}

function LabPreview({ project }: { project: LabProject }) {
  return (
    <svg
      className="lab-preview"
      viewBox="0 0 360 236"
      role="img"
      aria-label="Fictional laboratory schematic"
    >
      <circle cx="180" cy="118" r="102" className="lab-preview__orbit" />
      <circle cx="180" cy="118" r="62" className="lab-preview__orbit lab-preview__orbit--inner" />
      {NODE_POSITIONS.map((position, index) => (
        <line
          key={LAB_SLOTS[index].id}
          x1="180"
          y1="118"
          x2={position.x}
          y2={position.y}
          className="lab-preview__link"
        />
      ))}
      <circle cx="180" cy="118" r="36" className="lab-preview__core" />
      <text x="180" y="115" textAnchor="middle" className="lab-preview__core-label">
        AFOW
      </text>
      <text x="180" y="128" textAnchor="middle" className="lab-preview__core-code">
        LAB / 05
      </text>
      {LAB_SLOTS.map((slot, index) => {
        const position = NODE_POSITIONS[index]
        const optionId = project.slots[slot.id]
        const selected = slot.options.find((candidate) => candidate.id === optionId)
        return (
          <g
            key={slot.id}
            className={`lab-node lab-node--${slot.id}`}
            transform={`translate(${position.x} ${position.y})`}
          >
            <NodeShape slotId={slot.id} />
            <text textAnchor="middle" y="4" className="lab-node__code">
              {selected?.visual ?? '??'}
            </text>
          </g>
        )
      })}
    </svg>
  )
}

export function LaboratoryOverlay({ onClose, campaign }: LaboratoryOverlayProps) {
  const [savedProjects, setSavedProjects] = useState<LabProject[]>(() => {
    try {
      return loadLabProjects(window.localStorage)
    } catch {
      return []
    }
  })
  const [draft, setDraft] = useState<LabProject>(() => ({
    ...cloneLabProject(LAB_PRESETS[0]),
    id: newProjectId(),
    preset: false,
  }))
  const [status, setStatus] = useState<string | null>(null)
  const [fieldError, setFieldError] = useState<string | null>(null)
  const [dirty, setDirty] = useState(false)
  const [pendingAction, setPendingAction] = useState<'close' | 'delete' | 'load' | null>(null)
  const [pendingLoad, setPendingLoad] = useState<{
    kind: 'preset' | 'saved'
    project: LabProject
  } | null>(null)
  const stats = computeLabStats(draft)
  const sandbox = projectToSandbox(draft)
  const bonus = designFieldBonus(draft)
  const campaignCost = campaign ? designFieldCost(draft) : null
  const alreadyFielded = campaign && alreadyFieldedDesign(campaign.history, draft)
  const fieldedNames = campaign
    ? campaign.history.fieldedDesigns.map(
        (id) =>
          campaign.history.designHistory?.find((d) => d.id === id)?.name ??
          LAB_PRESETS.find((project) => project.id === id)?.name ??
          savedProjects.find((project) => project.id === id)?.name ??
          'Archived design',
      )
    : []

  const updateSlot = (slotId: LabSlotId, optionId: string) => {
    setDraft((current) => ({
      ...current,
      slots: { ...current.slots, [slotId]: optionId },
    }))
    setDirty(true)
    setPendingAction(null)
    setStatus(null)
  }

  const applyPreset = (preset: LabProject) => {
    setDraft({
      ...cloneLabProject(preset),
      id: newProjectId(),
      preset: false,
    })
    setDirty(true)
    setPendingAction(null)
    setPendingLoad(null)
    setStatus(`Loaded preset ${preset.name} as a new draft.`)
  }

  const loadPreset = (preset: LabProject) => {
    if (dirty) {
      setPendingAction('load')
      setPendingLoad({ kind: 'preset', project: preset })
      return
    }
    applyPreset(preset)
  }

  const applySaved = (project: LabProject) => {
    setDraft(cloneLabProject(project))
    setDirty(false)
    setPendingAction(null)
    setPendingLoad(null)
    setStatus(`Loaded ${project.name}.`)
  }

  const loadSaved = (project: LabProject) => {
    if (dirty) {
      setPendingAction('load')
      setPendingLoad({ kind: 'saved', project })
      return
    }
    applySaved(project)
  }

  const save = () => {
    try {
      const next = saveLabProject(window.localStorage, draft)
      setSavedProjects(next)
      setDirty(false)
      setPendingAction(null)
      setStatus(`Saved ${draft.name || 'Untitled project'} for sandbox use.`)
    } catch (caught) {
      setStatus(caught instanceof Error ? caught.message : 'The project could not be saved.')
    }
  }

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(copyLabProject(draft))
      setStatus('Project JSON copied to the clipboard.')
    } catch {
      playCue('error')
      setStatus('Clipboard access is unavailable in this browser.')
    }
  }

  const duplicate = () => {
    try {
      const copyProject = duplicateLabProject(draft, newProjectId())
      const next = saveLabProject(window.localStorage, copyProject)
      setSavedProjects(next)
      setDraft(copyProject)
      setDirty(false)
      setPendingAction(null)
      setStatus(`Saved ${copyProject.name}.`)
    } catch (caught) {
      setStatus(caught instanceof Error ? caught.message : 'The project could not be copied.')
    }
  }

  const remove = () => {
    try {
      const next = deleteLabProject(window.localStorage, draft.id)
      setSavedProjects(next)
      setDraft({
        ...cloneLabProject(LAB_PRESETS[0]),
        id: newProjectId(),
        preset: false,
      })
      setDirty(false)
      setPendingAction(null)
      setStatus('Deleted the saved project and opened a new draft.')
      requestAnimationFrame(() => {
        document.querySelector<HTMLElement>('.modal--lab .modal__close')?.focus()
      })
    } catch (caught) {
      setStatus(caught instanceof Error ? caught.message : 'The project could not be deleted.')
    }
  }

  const isSaved = savedProjects.some((project) => project.id === draft.id)
  const requestClose = () => {
    if (dirty) {
      setPendingAction('close')
      setPendingLoad(null)
      return
    }
    onClose()
  }
  const requestDelete = () => {
    if (isSaved) {
      setPendingAction('delete')
      setPendingLoad(null)
      return
    }
    remove()
  }

  const fieldDesign = () => {
    if (!campaign) return
    try {
      setFieldError(null)
      campaign.onField(draft)
      setStatus(`${draft.name || 'Untitled project'} fielded in the campaign.`)
    } catch (caught) {
      playCue('error')
      setFieldError(caught instanceof Error ? caught.message : 'The design could not be fielded.')
    }
  }

  return (
    <Modal
      title={campaign ? 'Design Bureau' : 'Ashworks Laboratory'}
      eyebrow={
        campaign ? 'Campaign design / five modular slots' : 'Fictional systems / five modular slots'
      }
      onClose={requestClose}
      className="modal--lab"
    >
      <p className="lab-disclaimer" role="note">
        {LAB_DISCLAIMER}
      </p>
      {campaign ? (
        <p className="lab-campaign-note" role="note">
          Reserves · {campaign.research} research / {campaign.industry} industry
          <br />
          Field bonus · +{bonus.conventional} conventional · +{bonus.strategic} warheads · +
          {bonus.defense} defense · +{bonus.stability} stability
        </p>
      ) : null}
      {fieldedNames.length > 0 ? (
        <div className="lab-fielded">
          <p className="section-kicker">Fielded in this campaign / {fieldedNames.length}</p>
          <ul>
            {fieldedNames.map((name, index) => (
              <li key={`${name}-${index}`}>{name}</li>
            ))}
          </ul>
        </div>
      ) : null}
      <div className="lab">
        <div className="lab__editor">
          <div className="lab__identity">
            <label className="seed-field">
              <span>Project name</span>
              <input
                type="text"
                value={draft.name}
                onChange={(event) => {
                  setDraft((current) => ({ ...current, name: event.target.value }))
                  setDirty(true)
                  setPendingAction(null)
                  setStatus(null)
                }}
                maxLength={48}
              />
            </label>
            <label className="seed-field">
              <span>Archival note</span>
              <input
                type="text"
                value={draft.note}
                onChange={(event) => {
                  setDraft((current) => ({ ...current, note: event.target.value }))
                  setDirty(true)
                  setPendingAction(null)
                  setStatus(null)
                }}
                maxLength={120}
                placeholder="What is this project for?"
              />
            </label>
          </div>

          {LAB_SLOTS.map((slot) => (
            <section key={slot.id} className="lab-slot">
              <div className="lab-slot__heading">
                <h3>{slot.name}</h3>
                <p>{slot.description}</p>
              </div>
              <div className="lab-options">
                {slot.options.map((candidate) => (
                  <button
                    key={candidate.id}
                    type="button"
                    className={
                      draft.slots[slot.id] === candidate.id
                        ? 'lab-option is-selected'
                        : 'lab-option'
                    }
                    data-cue="select"
                    onClick={() => updateSlot(slot.id, candidate.id)}
                    aria-pressed={draft.slots[slot.id] === candidate.id}
                  >
                    <span className="lab-option__top">
                      <strong>{candidate.name}</strong>
                      <span>{candidate.visual}</span>
                    </span>
                    <span className="lab-option__description">{candidate.description}</span>
                    <span className="lab-option__stats">{statLine(candidate.stats)}</span>
                  </button>
                ))}
              </div>
            </section>
          ))}

          <div className="lab__actions">
            {campaign && campaignCost ? (
              <button
                type="button"
                className="stamp-button"
                data-cue="lab-save"
                disabled={
                  alreadyFielded ||
                  campaign.research < campaignCost.research ||
                  campaign.industry < campaignCost.industry
                }
                title={
                  alreadyFielded
                    ? 'This design has already been fielded.'
                    : campaign.research < campaignCost.research
                      ? `Requires ${campaignCost.research} research.`
                      : campaign.industry < campaignCost.industry
                        ? `Requires ${campaignCost.industry} industry.`
                        : 'Field this design in the campaign.'
                }
                onClick={fieldDesign}
              >
                {alreadyFielded
                  ? 'Design fielded'
                  : `Field design · ${campaignCost.research} R / ${campaignCost.industry} I`}
              </button>
            ) : null}
            <button type="button" className="stamp-button" data-cue="lab-save" onClick={save}>
              Save project
            </button>
            <button
              type="button"
              className="stamp-button stamp-button--ghost"
              data-cue="lab-copy"
              onClick={copy}
              aria-label="Copy draft JSON"
            >
              Copy JSON
            </button>
            <button
              type="button"
              className="stamp-button stamp-button--ghost"
              data-cue="lab-save"
              onClick={duplicate}
            >
              Duplicate
            </button>
            {isSaved ? (
              <button
                type="button"
                className="stamp-button stamp-button--ghost"
                data-cue="lab-delete"
                onClick={requestDelete}
              >
                Delete
              </button>
            ) : null}
          </div>
          {fieldError ? (
            <p className="form-error" role="alert">
              {fieldError}
            </p>
          ) : null}
          {pendingAction ? (
            <div className="lab-confirm" role="alertdialog" aria-label="Confirm laboratory action">
              <p>
                {pendingAction === 'close'
                  ? 'Discard the unsaved laboratory draft?'
                  : pendingAction === 'delete'
                    ? `Delete “${draft.name || 'Untitled project'}”? This cannot be undone.`
                    : `Replace the unsaved laboratory draft with “${pendingLoad?.project.name || 'Untitled project'}”?`}
              </p>
              <span>
                <button
                  type="button"
                  className="stamp-button"
                  data-cue={
                    pendingAction === 'close'
                      ? 'back'
                      : pendingAction === 'delete'
                        ? 'lab-delete'
                        : 'select'
                  }
                  onClick={() => {
                    if (pendingAction === 'close') onClose()
                    else if (pendingAction === 'delete') remove()
                    else if (pendingAction === 'load' && pendingLoad) {
                      if (pendingLoad.kind === 'preset') applyPreset(pendingLoad.project)
                      else applySaved(pendingLoad.project)
                    }
                  }}
                >
                  {pendingAction === 'close'
                    ? 'Discard and close'
                    : pendingAction === 'delete'
                      ? 'Delete project'
                      : 'Load project'}
                </button>
                <button
                  type="button"
                  className="stamp-button stamp-button--ghost"
                  data-cue="toggle"
                  onClick={() => {
                    setPendingAction(null)
                    setPendingLoad(null)
                  }}
                >
                  Keep editing
                </button>
              </span>
            </div>
          ) : null}
          {status ? (
            <p className="lab-status" role="status">
              {status}
            </p>
          ) : null}
        </div>

        <aside className="lab__aside">
          <div className="lab__visual">
            <p className="section-kicker">Modular preview</p>
            <LabPreview project={draft} />
            <p className="lab__note">{draft.note || 'No archival note.'}</p>
          </div>

          <div className="lab__stats">
            <p className="section-kicker">Abstract statistics</p>
            {LAB_STATS.map((stat) => (
              <div key={stat.id} className="lab-stat">
                <div>
                  <span>{stat.label}</span>
                  <strong>
                    {stats[stat.id]} / {LAB_STAT_MAXES[stat.id]}
                  </strong>
                </div>
                <span className="lab-stat__bar">
                  <span
                    style={{
                      width: `${Math.min(100, (stats[stat.id] / LAB_STAT_MAXES[stat.id]) * 100)}%`,
                    }}
                  />
                </span>
                <small>{stat.note}</small>
              </div>
            ))}
          </div>

          <div className="lab__loadout">
            <p className="section-kicker">Sandbox loadout</p>
            <dl>
              <div>
                <dt>Conventional</dt>
                <dd>{sandbox.conventional}</dd>
              </div>
              <div>
                <dt>Strategic</dt>
                <dd>{sandbox.strategic}</dd>
              </div>
              <div>
                <dt>Defense</dt>
                <dd>{sandbox.defense}</dd>
              </div>
              <div>
                <dt>Stability</dt>
                <dd>{sandbox.stability}</dd>
              </div>
            </dl>
            <p className="lab__note">
              Save the project, then select it under Laboratory loadout in Sandbox setup.
            </p>
          </div>

          <div className="lab__presets">
            <p className="section-kicker">Presets / {LAB_PRESETS.length}</p>
            <div className="lab-preset-list">
              {LAB_PRESETS.map((preset) => (
                <button
                  key={preset.id}
                  type="button"
                  className="lab-preset"
                  data-cue="select"
                  onClick={() => loadPreset(preset)}
                >
                  {preset.name}
                </button>
              ))}
            </div>
          </div>

          <div className="lab__saved">
            <p className="section-kicker">Saved projects / {savedProjects.length}</p>
            {savedProjects.length === 0 ? (
              <p className="lab__note">No saved projects yet. Save a draft to keep it.</p>
            ) : (
              <div className="lab-saved-list">
                {savedProjects.map((project) => (
                  <div key={project.id} className="lab-saved-item">
                    <button
                      type="button"
                      className="lab-saved-item__load"
                      data-cue="select"
                      onClick={() => loadSaved(project)}
                      aria-label={`Load ${project.name}`}
                    >
                      {project.name}
                    </button>
                    <button
                      type="button"
                      className="lab-saved-item__copy"
                      data-cue="lab-copy"
                      aria-label={`Copy ${project.name}`}
                      onClick={async () => {
                        try {
                          await navigator.clipboard.writeText(copyLabProject(project))
                          setStatus(`${project.name} copied to the clipboard.`)
                        } catch {
                          playCue('error')
                          setStatus('Clipboard access is unavailable in this browser.')
                        }
                      }}
                    >
                      Copy
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </aside>
      </div>
    </Modal>
  )
}
