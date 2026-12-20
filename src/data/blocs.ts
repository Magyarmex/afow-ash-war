import type { BlocDefinition, BlocId } from '../engine/types'

/**
 * The three playable blocs and the neutral states. These are original AFOW
 * institutions, not real alliances. The 1983 frame is political and archival;
 * the equipment they field is 2076–2096.
 */
export const BLOCS: BlocDefinition[] = [
  {
    id: 'atlantic',
    name: 'Atlantic Command',
    shortName: 'Atlantic',
    playable: true,
    color: '#2f7f86',
    doctrine: 'Coalition deterrence, precision logistics, and a layered orbital shield.',
    startingIndustry: 24,
    startingResearch: 12,
    startingPolitical: 14,
    startingStability: 72,
    startingConventional: 55,
    startingStrategic: 40,
    startingDefense: 45,
    startingOrbital: 35,
    description:
      'A maritime-industrial coalition that trades depth for reach. Its command culture trusts sensors, logistics, and the credibility of its orbital layer.',
    codexId: 'bloc:atlantic',
  },
  {
    id: 'union',
    name: 'Union',
    shortName: 'Union',
    playable: true,
    color: '#b43b2c',
    doctrine: 'Mass, hardened command, and a deep strategic reserve.',
    startingIndustry: 22,
    startingResearch: 10,
    startingPolitical: 12,
    startingStability: 68,
    startingConventional: 60,
    startingStrategic: 45,
    startingDefense: 40,
    startingOrbital: 30,
    description:
      'A continental security union built around fortified depth and a large strategic reserve. Its planners treat redundancy as a form of restraint.',
    codexId: 'bloc:union',
  },
  {
    id: 'shanghai',
    name: 'Shanghai Pact',
    shortName: 'Shanghai',
    playable: true,
    color: '#b88a3d',
    doctrine: 'Industrial depth, orbital access, and patient strategic bargaining.',
    startingIndustry: 20,
    startingResearch: 11,
    startingPolitical: 13,
    startingStability: 70,
    startingConventional: 48,
    startingStrategic: 30,
    startingDefense: 35,
    startingOrbital: 25,
    description:
      'A manufacturing and trade compact whose influence runs through shipyards, launch ranges, and the neutral states between the blocs.',
    codexId: 'bloc:shanghai',
  },
  {
    id: 'neutral',
    name: 'Neutral States',
    shortName: 'Neutral',
    playable: false,
    color: '#7f9384',
    doctrine: 'Armed non-alignment and leverage between the blocs.',
    startingIndustry: 12,
    startingResearch: 6,
    startingPolitical: 0,
    startingStability: 55,
    startingConventional: 25,
    startingStrategic: 5,
    startingDefense: 15,
    startingOrbital: 5,
    description:
      'Ten regions that have refused permanent alignment. They bargain for aid, security guarantees, and room to maneuver.',
    codexId: 'bloc:neutral',
  },
]

export const BLOC_BY_ID: Record<BlocId, BlocDefinition> = {
  atlantic: BLOCS[0] as BlocDefinition,
  union: BLOCS[1] as BlocDefinition,
  shanghai: BLOCS[2] as BlocDefinition,
  neutral: BLOCS[3] as BlocDefinition,
}

export const PLAYABLE_BLOCS: BlocDefinition[] = BLOCS.filter((bloc) => bloc.playable)
