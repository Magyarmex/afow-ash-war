import type { ContentValidationResult, TechId } from '../engine/types'
import { BLOCS } from './blocs'
import { CODEX_CLASSIFICATIONS, CODEX_ENTRIES, CODEX_SECTIONS } from './codex'
import { EVENTS } from './events'
import { REGIONS } from './regions'
import { TECHS } from './techs'

function duplicates(ids: string[]): string[] {
  const seen = new Set<string>()
  const repeated = new Set<string>()
  for (const id of ids) {
    if (seen.has(id)) {
      repeated.add(id)
    }
    seen.add(id)
  }
  return [...repeated]
}

function wordCount(entries: typeof CODEX_ENTRIES): number {
  return entries.reduce(
    (total, entry) =>
      total +
      `${entry.title} ${entry.summary} ${entry.body}`
        .split(/\s+/)
        .filter(Boolean).length,
    0,
  )
}

export function validateContent(): ContentValidationResult {
  const errors: string[] = []

  const counts = {
    blocs: BLOCS.length,
    playableBlocs: BLOCS.filter((bloc) => bloc.playable).length,
    regions: REGIONS.length,
    techs: TECHS.length,
    events: EVENTS.length,
    codexEntries: CODEX_ENTRIES.length,
    codexSections: new Set(CODEX_ENTRIES.map((entry) => entry.section)).size,
    codexWords: wordCount(CODEX_ENTRIES),
  }

  if (counts.blocs !== 4) errors.push(`Expected 4 bloc definitions, found ${counts.blocs}`)
  if (counts.playableBlocs !== 3) errors.push(`Expected 3 playable blocs, found ${counts.playableBlocs}`)
  if (counts.regions !== 48) errors.push(`Expected 48 regions, found ${counts.regions}`)
  if (counts.techs !== 36) errors.push(`Expected 36 technologies, found ${counts.techs}`)
  if (counts.events !== 18) errors.push(`Expected 18 events, found ${counts.events}`)
  if (counts.codexEntries !== 60) errors.push(`Expected 60 codex entries, found ${counts.codexEntries}`)
  if (counts.codexSections !== 8) {
    errors.push(`Expected 8 codex sections, found ${counts.codexSections}`)
  }
  if (counts.codexWords < 12000 || counts.codexWords > 18000) {
    errors.push(`Expected 12,000–18,000 codex words, found ${counts.codexWords}`)
  }

  const blocIds = new Set(BLOCS.map((bloc) => bloc.id))
  const regionIds = new Set(REGIONS.map((region) => region.id))
  const techIds = new Set(TECHS.map((tech) => tech.id))
  const codexIds = new Set(CODEX_ENTRIES.map((entry) => entry.id))

  for (const id of duplicates(BLOCS.map((bloc) => bloc.id))) errors.push(`Duplicate bloc id: ${id}`)
  for (const id of duplicates(REGIONS.map((region) => region.id))) errors.push(`Duplicate region id: ${id}`)
  for (const id of duplicates(TECHS.map((tech) => tech.id))) errors.push(`Duplicate tech id: ${id}`)
  for (const id of duplicates(EVENTS.map((event) => event.id))) errors.push(`Duplicate event id: ${id}`)
  for (const id of duplicates(CODEX_ENTRIES.map((entry) => entry.id))) errors.push(`Duplicate codex id: ${id}`)

  for (const bloc of BLOCS) {
    if (!codexIds.has(bloc.codexId)) errors.push(`Bloc ${bloc.id} references missing codex ${bloc.codexId}`)
    if (!bloc.description.trim()) errors.push(`Bloc ${bloc.id} has an empty description`)
    if (!bloc.doctrine.trim()) errors.push(`Bloc ${bloc.id} has an empty doctrine`)
  }

  for (const region of REGIONS) {
    if (!blocIds.has(region.owner)) errors.push(`Region ${region.id} has unknown owner ${region.owner}`)
    if (region.adjacent.length === 0) errors.push(`Region ${region.id} has no adjacent regions`)
    if (region.adjacent.includes(region.id)) errors.push(`Region ${region.id} is adjacent to itself`)
    for (const adjacent of region.adjacent) {
      if (!regionIds.has(adjacent)) {
        errors.push(`Region ${region.id} references missing adjacent region ${adjacent}`)
        continue
      }
      const other = REGIONS.find((candidate) => candidate.id === adjacent)
      if (other && !other.adjacent.includes(region.id)) {
        errors.push(`Region adjacency is not symmetric: ${region.id} -> ${adjacent}`)
      }
    }
  }

  // The region graph must be connected so every region can matter in a campaign.
  if (REGIONS.length > 0) {
    const first = REGIONS[0] as (typeof REGIONS)[number]
    const visited = new Set<string>([first.id])
    const queue: string[] = [first.id]
    while (queue.length > 0) {
      const currentId = queue.shift() as string
      const current = REGIONS.find((region) => region.id === currentId)
      for (const adjacent of current?.adjacent ?? []) {
        if (!visited.has(adjacent)) {
          visited.add(adjacent)
          queue.push(adjacent)
        }
      }
    }
    if (visited.size !== REGIONS.length) {
      errors.push(`Region graph is disconnected: visited ${visited.size} of ${REGIONS.length}`)
    }
  }

  const branches = new Set(TECHS.map((tech) => tech.branch))
  for (const branch of ['conventional', 'strategic', 'orbital', 'defense'] as const) {
    if (!branches.has(branch)) errors.push(`Missing tech branch: ${branch}`)
    const count = TECHS.filter((tech) => tech.branch === branch).length
    if (count !== 9) errors.push(`Tech branch ${branch} should have 9 technologies, found ${count}`)
  }

  for (const tech of TECHS) {
    if (!codexIds.has(tech.codexId)) errors.push(`Tech ${tech.id} references missing codex ${tech.codexId}`)
    if (tech.cost <= 0) errors.push(`Tech ${tech.id} has a non-positive cost`)
    if (tech.prerequisites.includes(tech.id)) errors.push(`Tech ${tech.id} depends on itself`)
    if (new Set(tech.prerequisites).size !== tech.prerequisites.length) {
      errors.push(`Tech ${tech.id} has duplicate prerequisites`)
    }
    for (const prerequisite of tech.prerequisites) {
      if (!techIds.has(prerequisite)) {
        errors.push(`Tech ${tech.id} references missing prerequisite ${prerequisite}`)
      }
    }
  }

  // Detect cycles in the prerequisite graph.
  const visiting = new Set<TechId>()
  const visitedTechs = new Set<TechId>()
  const visit = (id: TechId): boolean => {
    if (visiting.has(id)) return false
    if (visitedTechs.has(id)) return true
    visiting.add(id)
    const tech = TECHS.find((candidate) => candidate.id === id)
    for (const prerequisite of tech?.prerequisites ?? []) {
      if (!visit(prerequisite)) return false
    }
    visiting.delete(id)
    visitedTechs.add(id)
    return true
  }
  for (const tech of TECHS) {
    if (!visit(tech.id)) {
      errors.push(`Tech prerequisite cycle detected at ${tech.id}`)
      break
    }
  }

  const producedFlags = new Set<string>()
  for (const event of EVENTS) {
    for (const choice of event.choices) {
      for (const flag of choice.effects.flags ?? []) {
        producedFlags.add(flag)
      }
    }
  }

  for (const event of EVENTS) {
    if (!codexIds.has(event.codexId)) errors.push(`Event ${event.id} references missing codex ${event.codexId}`)
    if (event.choices.length < 2) errors.push(`Event ${event.id} has fewer than two choices`)
    if (event.choices.length > 3) errors.push(`Event ${event.id} has more than three choices`)
    if (new Set(event.choices.map((choice) => choice.id)).size !== event.choices.length) {
      errors.push(`Event ${event.id} has duplicate choice ids`)
    }
    if (event.weight <= 0) errors.push(`Event ${event.id} has a non-positive weight`)
    if (!event.body.trim()) errors.push(`Event ${event.id} has an empty body`)
    if (event.trigger.minTurn !== undefined && event.trigger.maxTurn !== undefined) {
      if (event.trigger.minTurn > event.trigger.maxTurn) {
        errors.push(`Event ${event.id} has minTurn greater than maxTurn`)
      }
    }
    if (event.trigger.requiresTech && !techIds.has(event.trigger.requiresTech)) {
      errors.push(`Event ${event.id} requires missing tech ${event.trigger.requiresTech}`)
    }
    if (event.trigger.requiresFlag && !producedFlags.has(event.trigger.requiresFlag)) {
      errors.push(`Event ${event.id} requires unproduced flag ${event.trigger.requiresFlag}`)
    }
    if (event.trigger.requiresOwner) {
      const ownerRegion = REGIONS.find((region) => region.id === event.trigger.requiresOwner?.regionId)
      if (!ownerRegion) {
        errors.push(`Event ${event.id} requires missing owner region ${event.trigger.requiresOwner.regionId}`)
      }
    }
    for (const choice of event.choices) {
      if (!choice.label.trim()) errors.push(`Event ${event.id} choice ${choice.id} has an empty label`)
      if (!choice.resultText.trim()) errors.push(`Event ${event.id} choice ${choice.id} has an empty result`)
      for (const regionEffect of choice.effects.regions ?? []) {
        if (!regionIds.has(regionEffect.regionId)) {
          errors.push(`Event ${event.id} choice ${choice.id} references missing region ${regionEffect.regionId}`)
        }
      }
    }
  }

  for (const entry of CODEX_ENTRIES) {
    if (!entry.title.trim()) errors.push(`Codex ${entry.id} has an empty title`)
    if (!entry.summary.trim()) errors.push(`Codex ${entry.id} has an empty summary`)
    if (!entry.body.trim()) errors.push(`Codex ${entry.id} has an empty body`)
    if (!CODEX_SECTIONS.includes(entry.section)) {
      errors.push(`Codex ${entry.id} has unknown section ${entry.section}`)
    }
    if (!CODEX_CLASSIFICATIONS.includes(entry.classification)) {
      errors.push(`Codex ${entry.id} has unknown classification ${entry.classification}`)
    }
    for (const related of entry.related) {
      if (!codexIds.has(related)) errors.push(`Codex ${entry.id} references missing related entry ${related}`)
    }
  }

  return {
    ok: errors.length === 0,
    errors,
    counts,
  }
}

export function assertValidContent(): void {
  const result = validateContent()
  if (!result.ok) {
    throw new Error(`Content validation failed:\n${result.errors.join('\n')}`)
  }
}
