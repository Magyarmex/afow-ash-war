import { useMemo, useState } from 'react'
import {
  CODEX_BY_ID,
  CODEX_CLASSIFICATIONS,
  CODEX_ENTRIES,
  CODEX_SECTIONS,
} from '../data/codex'
import type {
  CodexClassification,
  CodexEntry,
  CodexSection,
} from '../engine/types'
import { Modal } from './Modal'

interface CodexOverlayProps {
  onClose: () => void
  initialEntryId?: string | null
  initialQuery?: string
}

type SectionFilter = 'all' | CodexSection
type ClassificationFilter = 'all' | CodexClassification

const CATEGORY_CODES: Record<string, string> = {
  technology: 'TECH',
  event: 'EVENT',
  bloc: 'BLOC',
  region: 'REGION',
  concept: 'NOTE',
  system: 'SYS',
}

function CodexArt({ entry }: { entry: CodexEntry }) {
  const seed = [...entry.id].reduce((total, character) => total + character.charCodeAt(0), 0)
  const offset = seed % 24
  const ticks = Array.from({ length: 16 }, (_, index) => {
    const angle = (index * Math.PI * 2) / 16
    const inner = index % 4 === 0 ? 34 : 40
    return (
      <line
        key={index}
        x1={60 + Math.cos(angle) * inner}
        y1={60 + Math.sin(angle) * inner}
        x2={60 + Math.cos(angle) * 48}
        y2={60 + Math.sin(angle) * 48}
      />
    )
  })

  return (
    <svg className="codex-art" viewBox="0 0 120 120" role="img" aria-label="Dossier seal">
      <circle cx="60" cy="60" r="53" className="codex-art__ring" />
      <circle cx="60" cy="60" r="27" className="codex-art__core" />
      <path
        className="codex-art__trace"
        d={`M20 60 H40 L48 ${42 + (offset % 12)} L58 60 L70 ${52 - (offset % 8)} L82 60 H100`}
      />
      <g className="codex-art__ticks">{ticks}</g>
      <text x="60" y="64" textAnchor="middle" className="codex-art__code">
        {CATEGORY_CODES[entry.category] ?? entry.category.slice(0, 4).toUpperCase()}
      </text>
      <text x="60" y="112" textAnchor="middle" className="codex-art__serial">
        {entry.classification.toUpperCase()}
      </text>
    </svg>
  )
}

export function CodexOverlay({
  onClose,
  initialEntryId,
  initialQuery = '',
}: CodexOverlayProps) {
  const [query, setQuery] = useState(initialQuery)
  const [section, setSection] = useState<SectionFilter>('all')
  const [classification, setClassification] = useState<ClassificationFilter>('all')
  const [selectedId, setSelectedId] = useState<string | null>(
    initialEntryId ?? CODEX_ENTRIES[0]?.id ?? null,
  )

  const filtered = useMemo(() => {
    const needle = query.trim().toLowerCase()
    return CODEX_ENTRIES.filter((entry) => {
      if (section !== 'all' && entry.section !== section) return false
      if (classification !== 'all' && entry.classification !== classification) return false
      if (!needle) return true
      return [entry.title, entry.summary, entry.body, entry.section, entry.classification, ...entry.tags]
        .join(' ')
        .toLowerCase()
        .includes(needle)
    })
  }, [classification, query, section])

  const selected =
    filtered.find((entry) => entry.id === selectedId) ?? filtered[0] ?? null

  const paragraphs = selected?.body.split(/\n\n+/) ?? []
  if (paragraphs[0] === selected?.summary) paragraphs.shift()

  const selectRelated = (entryId: string) => {
    if (!CODEX_BY_ID[entryId]) return
    setSection('all')
    setClassification('all')
    setQuery('')
    setSelectedId(entryId)
  }

  return (
    <Modal
      title="Field Archive"
      eyebrow={`Interactive encyclopedia / ${CODEX_ENTRIES.length} entries`}
      onClose={onClose}
      className="modal--codex"
    >
      <div className="codex">
        <div className="codex__controls">
          <label className="codex-search">
            <span>Search the archive</span>
            <input
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Titles, summaries, tags, full text…"
              spellCheck={false}
            />
          </label>
          <label className="codex-filter">
            <span>Section</span>
            <select
              value={section}
              onChange={(event) => setSection(event.target.value as SectionFilter)}
            >
              <option value="all">All sections</option>
              {CODEX_SECTIONS.map((candidate) => (
                <option key={candidate} value={candidate}>
                  {candidate}
                </option>
              ))}
            </select>
          </label>
          <label className="codex-filter">
            <span>Classification</span>
            <select
              value={classification}
              onChange={(event) =>
                setClassification(event.target.value as ClassificationFilter)
              }
            >
              <option value="all">All classifications</option>
              {CODEX_CLASSIFICATIONS.map((candidate) => (
                <option key={candidate} value={candidate}>
                  {candidate}
                </option>
              ))}
            </select>
          </label>
          <p className="codex__count" role="status">
            {filtered.length} of {CODEX_ENTRIES.length} files
          </p>
        </div>

        <div className="codex__layout">
          <nav className="codex__list" aria-label="Archive entries">
            {filtered.length === 0 ? (
              <p className="codex__empty">No entries match this search.</p>
            ) : (
              filtered.map((entry) => (
                <button
                  key={entry.id}
                  type="button"
                  className={
                    entry.id === selected?.id ? 'codex-item is-selected' : 'codex-item'
                  }
                  data-cue="codex-page"
                  onClick={() => setSelectedId(entry.id)}
                  aria-current={entry.id === selected?.id ? 'true' : undefined}
                >
                  <span className="codex-item__title">{entry.title}</span>
                  <span className="codex-item__meta">
                    {entry.section} / {entry.classification}
                  </span>
                </button>
              ))
            )}
          </nav>

          <article key={selected?.id} className="codex__entry">
            {selected ? (
              <>
                <div className="codex__entry-head">
                  <div>
                    <p className="section-kicker">{selected.section}</p>
                    <h3 aria-live="polite">{selected.title}</h3>
                    <p className="codex__entry-meta">
                      {selected.classification} / {selected.category}
                    </p>
                  </div>
                  <CodexArt entry={selected} />
                </div>
                <p className="codex__summary">{selected.summary}</p>
                <div className="codex__body">
                  {paragraphs.map((paragraph, index) => (
                    <p key={index}>{paragraph}</p>
                  ))}
                </div>
                {selected.related.length > 0 ? (
                  <div className="codex__related">
                    <span>Related files</span>
                    <div>
                      {selected.related.map((relatedId) => {
                        const related = CODEX_BY_ID[relatedId]
                        if (!related) return null
                        return (
                          <button
                            key={relatedId}
                            type="button"
                            className="codex-related"
                            data-cue="codex-page"
                            onClick={() => selectRelated(relatedId)}
                          >
                            {related.title}
                          </button>
                        )
                      })}
                    </div>
                  </div>
                ) : null}
              </>
            ) : (
              <p className="codex__empty">
                No archive entry is selected. Adjust the search or filters to browse the collection.
              </p>
            )}
          </article>
        </div>
      </div>
    </Modal>
  )
}
