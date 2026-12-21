import type {
  CodexClassification,
  CodexEntry,
  CodexId,
  CodexSection,
  TechEffect,
} from '../engine/types'
import { BLOCS } from './blocs'
import { EVENTS } from './events'
import { TECHS } from './techs'
import {
  BLOC_ANNOTATIONS,
  CONCEPT_ENTRIES,
  EVENT_ANNOTATIONS,
  TECH_ANNOTATIONS,
} from './codexLore'

export const CODEX_SECTIONS: CodexSection[] = [
  'Nations and Alliances',
  'Conventional Warfare',
  'Nuclear Programs',
  'Orbital Warfare',
  'Biological and Chemical Lore',
  'Strategic and Civil Defense',
  'The Seven Months',
  'The Age of Ashes',
]

export const CODEX_CLASSIFICATIONS: CodexClassification[] = [
  'Historical',
  'Historically inspired',
  'Original AFOW',
]

const TECH_SECTIONS: Record<string, CodexSection> = {
  conventional: 'Conventional Warfare',
  strategic: 'Nuclear Programs',
  orbital: 'Orbital Warfare',
  defense: 'Strategic and Civil Defense',
}

const TECH_SECTION_CONTEXT: Record<string, string> = {
  conventional:
    'Conventional warfare in the 2076–2096 archive is a contest of endurance, coordination, and consent. Formations are distributed across long supply lines; machines handle routine sensing and movement; human officers retain the authority to escalate. The branch rewards depth and logistics more than a single decisive platform.',
  strategic:
    'The strategic branch is the archive’s most carefully bounded subject. It describes deterrence, warning, survivability, and the politics of escalation without offering technical specifications. Its central lesson is that strategic weapons are political instruments before they are military ones: their value lies in what they prevent, and their danger lies in what they make thinkable.',
  orbital:
    'The orbital branch treats the commons as infrastructure. Sensors, relays, power platforms, and fabrication stations shape what the blocs can see, move, and sustain. The archive emphasizes shared risk: debris, traffic, and dependence do not respect bloc boundaries, and a capability that makes one bloc stronger can make the whole commons more fragile.',
  defense:
    'Civil defense is the part of strategy that happens in hospitals, grids, fields, and local offices. It is slower and less visible than conventional or strategic power, but it determines whether a society can absorb a shock and remain governable. The archive treats these systems as strategic assets in their own right.',
}

const TECH_TIER_CONTEXT: Record<number, string> = {
  1: 'Tier-one systems are foundational: they make later networks possible and are usually taken for granted until they fail.',
  2: 'Tier-two systems are networked and contested; they work by coordinating many small pieces rather than by a single decisive platform.',
  3: 'Tier-three systems are mature capabilities that shape the tempo of a crisis and the politics of escalation.',
  4: 'Tier-four systems are whole-of-society or strategic-layer capabilities; they are expensive, slow to build, and difficult to replace.',
}

const EVENT_CATEGORY_CONTEXT: Record<string, string> = {
  crisis:
    'Crisis events are the archive’s tests of procedure under uncertainty. They rarely offer a clean answer; they ask how a command behaves when the evidence is incomplete and the cost of waiting is rising.',
  military:
    'Military events are local incidents with strategic grammar. A patrol, a warning, or a disputed line becomes a test of restraint because the other side is watching for a signal about what the bloc will tolerate.',
  environmental:
    'Environmental events are slow emergencies that arrive as weather, harvest, and disease. The archive includes them because a war economy is still an ecology, and because a society can lose a conflict without a battle.',
  domestic:
    'Domestic events are the home front: grids, hospitals, succession, and the everyday institutions that make a war effort possible. The archive treats them as strategic because a command that loses public trust loses the ability to act.',
  technological:
    'Technological events are about knowledge and control. A breakthrough can be an advantage, a liability, or a crisis depending on who learns of it and how quickly institutions can respond.',
  diplomatic:
    'Diplomatic events are about the price of cooperation. The archive does not treat diplomacy as the opposite of strategy; it treats it as another way of managing risk, with its own costs and its own forms of leverage.',
}

const BLOC_SECTION_CONTEXT =
  'The Nations and Alliances section describes the three playable commands and the neutral states that bargain between them. Each entry combines a political portrait with a note on how the bloc’s institutions shape its behavior in the war room. The archive insists that alliances are not machines: they depend on credibility, memory, and the willingness of members to accept costs for a common purpose.'

const EFFECT_LABELS: Record<string, string> = {
  conventional: 'conventional pool',
  strategic: 'strategic pool',
  defense: 'defense pool',
  orbital: 'orbital pool',
  industryBonus: 'industry bonus',
  researchBonus: 'research bonus',
  stability: 'stability',
  escalation: 'escalation',
  doomsday: 'Doomsday minutes',
  warExhaustion: 'war exhaustion',
  peaceBattalion: 'Peace Battalion',
}

const INDICATOR_LABELS: Record<string, string> = {
  electricity: 'electricity index',
  food: 'food index',
  medical: 'medical index',
  trade: 'trade index',
  government: 'governance index',
  orbital: 'orbital index',
}

function describeTechEffect(effect: TechEffect): string {
  const parts: string[] = []
  const numeric = effect as unknown as Record<string, number | undefined>
  for (const [key, label] of Object.entries(EFFECT_LABELS)) {
    const value = numeric[key]
    if (typeof value !== 'number' || value === 0) continue
    parts.push(`${value > 0 ? '+' : ''}${value} ${label}`)
  }
  for (const [key, value] of Object.entries(effect.indicators ?? {})) {
    if (typeof value !== 'number' || value === 0) continue
    parts.push(`${value > 0 ? '+' : ''}${value} ${INDICATOR_LABELS[key] ?? key}`)
  }
  return parts.length > 0 ? parts.join(', ') : 'no direct numeric effect'
}

const techEntries: CodexEntry[] = TECHS.map((tech) => {
  const section = TECH_SECTIONS[tech.branch] ?? 'Conventional Warfare'
  const annotation = TECH_ANNOTATIONS[tech.id] ?? ''
  return {
    id: tech.codexId,
    title: tech.name,
    category: 'technology',
    section,
    classification: tech.classification,
    summary: tech.description,
    body: `${tech.description}

${TECH_SECTION_CONTEXT[tech.branch]}

${TECH_TIER_CONTEXT[tech.tier]} ${annotation}

In the game’s abstract model, ${tech.name} contributes ${describeTechEffect(tech.effect)}. The archive files it as ${tech.classification}; the numbers are a balance device, not a claim about real hardware. The system belongs to the ${tech.branch} branch and is one of the technological choices available to a bloc during the Ash War.`,
    tags: [tech.branch, `tier-${tech.tier}`, section],
    related: tech.prerequisites.map((id) => `tech:${id}`),
  }
})

const eventEntries: CodexEntry[] = EVENTS.map((event) => ({
  id: event.codexId,
  title: event.title,
  category: 'event',
  section: 'The Seven Months',
  classification: 'Original AFOW',
  summary: event.body,
  body: `${event.body}

${EVENT_CATEGORY_CONTEXT[event.category]}

${EVENT_ANNOTATIONS[event.id] ?? ''}

The archive records ${event.choices.length} choices for this event: ${event.choices
    .map((choice) => choice.label)
    .join(', ')}. Its weight in the alternate-history draw is ${event.weight}. The event belongs to the ${event.category} category and is one of the decision points that make the seven-month war different in every campaign.`,
  tags: [event.category, 'seven-months'],
  related: ['harvest-shock', 'the-long-winter', 'the-quiet-hospitals', 'research-leak'].includes(
    event.id,
  )
    ? ['concept:bio-chem-lore', 'concept:age-of-ashes']
    : ['concept:age-of-ashes'],
}))

const blocEntries: CodexEntry[] = BLOCS.map((bloc) => ({
  id: bloc.codexId,
  title: bloc.name,
  category: 'bloc',
  section: 'Nations and Alliances',
  classification: 'Original AFOW',
  summary: bloc.description,
  body: `${bloc.description}

${BLOC_SECTION_CONTEXT}

${BLOC_ANNOTATIONS[bloc.id] ?? ''}

Doctrine: ${bloc.doctrine} In the war room, the bloc’s starting pools, research capacity, and political capital define its opening options. The archive treats those numbers as a portrait of institutional capacity rather than a permanent verdict on the bloc’s future.`,
  tags: ['bloc', bloc.id, 'nations-and-alliances'],
  related: [
    'concept:age-of-ashes',
    ...BLOCS.filter((other) => other.id !== bloc.id).map((other) => other.codexId),
  ],
}))

export const CODEX_ENTRIES: CodexEntry[] = [
  ...blocEntries,
  ...techEntries,
  ...eventEntries,
  ...CONCEPT_ENTRIES,
]

export const CODEX_BY_ID: Record<CodexId, CodexEntry> = {}
for (const entry of CODEX_ENTRIES) {
  CODEX_BY_ID[entry.id] = entry
}
