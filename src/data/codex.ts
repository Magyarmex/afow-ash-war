import type { CodexEntry, CodexId } from '../engine/types'
import { BLOCS } from './blocs'
import { EVENTS } from './events'
import { TECHS } from './techs'

const techEntries: CodexEntry[] = TECHS.map((tech) => ({
  id: tech.codexId,
  title: tech.name,
  category: 'technology',
  classification: tech.classification,
  summary: tech.description,
  body: `${tech.description} This system belongs to the ${tech.branch} branch of the 2076–2096 technology tree. AFOW’s systems are fictional and abstract; no real specifications are provided.`,
  tags: [tech.branch, `tier-${tech.tier}`],
  related: tech.prerequisites.map((id) => `tech:${id}`),
}))

const eventEntries: CodexEntry[] = EVENTS.map((event) => ({
  id: event.codexId,
  title: event.title,
  category: 'event',
  classification: 'Original AFOW',
  summary: event.body,
  body: `${event.body} The event belongs to the ${event.category} category and presents ${event.choices.length} choices.`,
  tags: [event.category],
  related: [],
}))

const blocEntries: CodexEntry[] = BLOCS.map((bloc) => ({
  id: bloc.codexId,
  title: bloc.name,
  category: 'bloc',
  classification: 'Original AFOW',
  summary: bloc.description,
  body: `${bloc.description} Doctrine: ${bloc.doctrine}`,
  tags: ['bloc', bloc.id],
  related: [],
}))

export const CODEX_ENTRIES: CodexEntry[] = [...techEntries, ...eventEntries, ...blocEntries]

export const CODEX_BY_ID: Record<CodexId, CodexEntry> = {}
for (const entry of CODEX_ENTRIES) {
  CODEX_BY_ID[entry.id] = entry
}
