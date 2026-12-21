import type { LabOption, LabProject, LabSlot, LabStats } from '../engine/types'

export const LAB_DISCLAIMER =
  'The Ashworks Laboratory is a work of fiction. Its modules, statistics, and presets are invented for the game. It contains no real technical specifications, materials, delivery data, or actionable design information, and nothing here should be read as guidance about real systems.'

export const LAB_STATS: { id: keyof LabStats; label: string; note: string }[] = [
  {
    id: 'reach',
    label: 'Reach',
    note: 'How far the fictional system can project its effect.',
  },
  {
    id: 'subtlety',
    label: 'Subtlety',
    note: 'How hard the fictional system is to notice or attribute.',
  },
  {
    id: 'resilience',
    label: 'Resilience',
    note: 'How well the fictional system survives disruption.',
  },
  {
    id: 'restraint',
    label: 'Restraint',
    note: 'How much the fictional system limits its own use.',
  },
]

function option(
  id: string,
  name: string,
  description: string,
  visual: string,
  reach: number,
  subtlety: number,
  resilience: number,
  restraint: number,
): LabOption {
  return {
    id,
    name,
    description,
    visual,
    stats: { reach, subtlety, resilience, restraint },
  }
}

export const LAB_SLOTS: LabSlot[] = [
  {
    id: 'frame',
    name: 'Frame',
    description: 'The fictional body that carries the project into the scenario.',
    options: [
      option(
        'frame-relic',
        'Relic Hull',
        'A rebuilt frame that trusts old engineering and long service life.',
        'RH',
        1,
        1,
        3,
        1,
      ),
      option(
        'frame-swarm',
        'Swarm Lattice',
        'A distributed frame that works as many small pieces rather than one.',
        'SL',
        3,
        2,
        1,
        0,
      ),
      option(
        'frame-ghost',
        'Ghost Frame',
        'A quiet frame built to be overlooked and to leave little behind.',
        'GF',
        1,
        3,
        1,
        1,
      ),
      option(
        'frame-archive',
        'Deep Archive',
        'A hardened frame that stores its own instructions and can wait.',
        'DA',
        1,
        1,
        2,
        3,
      ),
    ],
  },
  {
    id: 'seeker',
    name: 'Seeker',
    description: 'The fictional sensing and interpretation layer.',
    options: [
      option(
        'seeker-eye',
        'Quiet Eye',
        'A patient watcher that prefers a clear picture to a fast one.',
        'QE',
        2,
        2,
        1,
        1,
      ),
      option(
        'seeker-choir',
        'Mirror Choir',
        'A chorus of comparisons that looks for differences, not certainties.',
        'MC',
        1,
        3,
        1,
        1,
      ),
      option(
        'seeker-compass',
        'Broken Compass',
        'A deliberately imperfect navigator that keeps working when the map fails.',
        'BC',
        3,
        1,
        2,
        0,
      ),
      option(
        'seeker-listen',
        'Long Listen',
        'A slow listener that gathers context before it acts.',
        'LL',
        1,
        2,
        1,
        3,
      ),
    ],
  },
  {
    id: 'effector',
    name: 'Effector',
    description: 'The fictional effect the project produces. All effects are abstract game states.',
    options: [
      option(
        'effector-bloom',
        'Ash Bloom',
        'A broad, visible effect that changes a region’s condition quickly.',
        'AB',
        3,
        1,
        1,
        0,
      ),
      option(
        'effector-rain',
        'Glass Rain',
        'A scattered effect that is hard to localize or predict.',
        'GR',
        2,
        2,
        1,
        0,
      ),
      option(
        'effector-crown',
        'Static Crown',
        'An effect that disrupts coordination and leaves a lingering uncertainty.',
        'SC',
        1,
        3,
        1,
        1,
      ),
      option(
        'effector-ledger',
        'Silent Ledger',
        'An effect that works through records, trust, and the quiet cost of doubt.',
        'SL',
        1,
        2,
        2,
        2,
      ),
    ],
  },
  {
    id: 'veil',
    name: 'Veil',
    description: 'The fictional countermeasure layer that shapes how the project is perceived.',
    options: [
      option(
        'veil-fog',
        'Fog',
        'A simple, reliable veil that makes the project harder to read.',
        'FG',
        0,
        2,
        2,
        2,
      ),
      option(
        'veil-moon',
        'Paper Moon',
        'A decoy that invites attention while the real project stays quiet.',
        'PM',
        1,
        3,
        1,
        1,
      ),
      option(
        'veil-choir',
        'False Choir',
        'A layer of misleading signals that makes attribution a matter of argument.',
        'FC',
        0,
        3,
        1,
        0,
      ),
      option(
        'veil-garden',
        'Null Garden',
        'A patient veil that absorbs disruption and grows back after a hit.',
        'NG',
        0,
        1,
        3,
        1,
      ),
    ],
  },
  {
    id: 'protocol',
    name: 'Protocol',
    description: 'The fictional command and restraint layer that governs use.',
    options: [
      option(
        'protocol-bell',
        'Slow Bell',
        'A protocol that adds delay and review before the project can act.',
        'SB',
        0,
        1,
        1,
        3,
      ),
      option(
        'protocol-ledger',
        'Open Ledger',
        'A protocol that records every decision and invites outside scrutiny.',
        'OL',
        0,
        1,
        1,
        2,
      ),
      option(
        'protocol-keys',
        'Two Keys',
        'A protocol that requires two independent people to agree.',
        'TK',
        0,
        0,
        2,
        2,
      ),
      option(
        'protocol-candle',
        'Candle',
        'A protocol that keeps a human voice in the loop and accepts the cost of delay.',
        'CD',
        0,
        1,
        0,
        3,
      ),
    ],
  },
]

export const LAB_SLOT_BY_ID = Object.fromEntries(
  LAB_SLOTS.map((slot) => [slot.id, slot]),
) as Record<LabSlot['id'], LabSlot>

/** Per-stat ceilings are derived from the best legal option in each slot. */
export const LAB_STAT_MAXES = Object.fromEntries(
  LAB_STATS.map((stat) => [
    stat.id,
    LAB_SLOTS.reduce(
      (sum, slot) => sum + Math.max(...slot.options.map((option) => option.stats[stat.id])),
      0,
    ),
  ]),
) as Record<keyof LabStats, number>

export const LAB_OPTION_BY_ID = Object.fromEntries(
  LAB_SLOTS.flatMap((slot) => slot.options.map((candidate) => [candidate.id, candidate])),
) as Record<string, LabOption>

export const LAB_PRESETS: LabProject[] = [
  {
    id: 'preset-quiet-bell',
    name: 'The Quiet Bell',
    note: 'A patient, restrained system that waits for a second opinion.',
    slots: {
      frame: 'frame-relic',
      seeker: 'seeker-listen',
      effector: 'effector-bloom',
      veil: 'veil-fog',
      protocol: 'protocol-bell',
    },
    preset: true,
  },
  {
    id: 'preset-paper-lantern',
    name: 'Paper Lantern',
    note: 'A visible decoy project that keeps the real intention in the dark.',
    slots: {
      frame: 'frame-swarm',
      seeker: 'seeker-choir',
      effector: 'effector-rain',
      veil: 'veil-moon',
      protocol: 'protocol-ledger',
    },
    preset: true,
  },
  {
    id: 'preset-long-night',
    name: 'The Long Night',
    note: 'A quiet, distributed project built to outlast a short crisis.',
    slots: {
      frame: 'frame-ghost',
      seeker: 'seeker-compass',
      effector: 'effector-crown',
      veil: 'veil-choir',
      protocol: 'protocol-keys',
    },
    preset: true,
  },
  {
    id: 'preset-archivist',
    name: 'The Archivist',
    note: 'A hardened record-keeper whose effect is felt through institutions.',
    slots: {
      frame: 'frame-archive',
      seeker: 'seeker-listen',
      effector: 'effector-ledger',
      veil: 'veil-garden',
      protocol: 'protocol-ledger',
    },
    preset: true,
  },
  {
    id: 'preset-candle-wire',
    name: 'Candle in the Wire',
    note: 'A slow, human-authorized project for a scenario already on fire.',
    slots: {
      frame: 'frame-relic',
      seeker: 'seeker-eye',
      effector: 'effector-rain',
      veil: 'veil-fog',
      protocol: 'protocol-candle',
    },
    preset: true,
  },
  {
    id: 'preset-chorus',
    name: 'The Chorus',
    note: 'A loud, networked project that overwhelms attention and trust.',
    slots: {
      frame: 'frame-swarm',
      seeker: 'seeker-choir',
      effector: 'effector-crown',
      veil: 'veil-choir',
      protocol: 'protocol-bell',
    },
    preset: true,
  },
  {
    id: 'preset-quiet-ledger',
    name: 'The Quiet Ledger',
    note: 'A deniable project that works through records and second guesses.',
    slots: {
      frame: 'frame-ghost',
      seeker: 'seeker-eye',
      effector: 'effector-ledger',
      veil: 'veil-moon',
      protocol: 'protocol-keys',
    },
    preset: true,
  },
  {
    id: 'preset-ash-crown',
    name: 'The Ash Crown',
    note: 'A broad, resilient project with a deliberately open command chain.',
    slots: {
      frame: 'frame-archive',
      seeker: 'seeker-compass',
      effector: 'effector-bloom',
      veil: 'veil-garden',
      protocol: 'protocol-candle',
    },
    preset: true,
  },
]

export const LAB_PRESET_BY_ID = Object.fromEntries(
  LAB_PRESETS.map((project) => [project.id, project]),
) as Record<string, LabProject>

export function computeLabStats(project: LabProject): LabStats {
  const totals: LabStats = { reach: 0, subtlety: 0, resilience: 0, restraint: 0 }
  for (const slot of LAB_SLOTS) {
    const optionId = project.slots[slot.id]
    const selected = LAB_OPTION_BY_ID[optionId]
    if (!selected) continue
    totals.reach += selected.stats.reach
    totals.subtlety += selected.stats.subtlety
    totals.resilience += selected.stats.resilience
    totals.restraint += selected.stats.restraint
  }
  return totals
}

export function projectToSandbox(project: LabProject) {
  const stats = computeLabStats(project)
  return {
    conventional: 45 + stats.reach * 2,
    strategic: 30 + stats.subtlety * 2,
    defense: 30 + stats.resilience * 2,
    stability: 60 + stats.restraint * 2,
  }
}

export function cloneLabProject(project: LabProject): LabProject {
  return {
    ...project,
    slots: { ...project.slots },
  }
}

export function createCustomProject(
  name: string,
  slots: LabProject['slots'],
  id: string,
  note = '',
): LabProject {
  return {
    id,
    name: name.trim() || 'Untitled project',
    note,
    slots: { ...slots },
    preset: false,
  }
}

/** Cost to field a laboratory draft as a permanent campaign design. */
export function designFieldCost(project: LabProject): { research: number; industry: number } {
  const stats = computeLabStats(project)
  return {
    research: 2 + stats.reach + stats.subtlety,
    industry: 2 + stats.resilience + stats.restraint,
  }
}

/** Small, permanent campaign bonus from a fielded design. */
export function designFieldBonus(project: LabProject): {
  conventional: number
  strategic: number
  defense: number
  stability: number
} {
  const stats = computeLabStats(project)
  return {
    conventional: Math.round(stats.reach * 1.5),
    strategic: Math.round(stats.subtlety * 1.5),
    defense: Math.round(stats.resilience * 1.5),
    stability: Math.round(stats.restraint * 0.5),
  }
}
