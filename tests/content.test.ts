import { describe, expect, it } from 'vitest'
import {
  BLOCS,
  CODEX_ENTRIES,
  EVENTS,
  REGIONS,
  TECHS,
  validateContent,
} from '../src/data'

describe('AFOW content model', () => {
  it('has the M1 content counts', () => {
    const result = validateContent()

    expect(result.errors).toEqual([])
    expect(result.ok).toBe(true)
    expect(result.counts).toEqual({
      blocs: 4,
      playableBlocs: 3,
      regions: 48,
      techs: 36,
      events: 18,
      codexEntries: 61,
      codexSections: 8,
      codexWords: result.counts.codexWords,
    })
    expect(result.counts.codexWords).toBeGreaterThanOrEqual(12000)
    expect(result.counts.codexWords).toBeLessThanOrEqual(18000)
  })

  it('has three playable blocs plus a neutral bloc', () => {
    expect(BLOCS.map((bloc) => bloc.id).sort()).toEqual([
      'atlantic',
      'neutral',
      'shanghai',
      'union',
    ])
    expect(BLOCS.filter((bloc) => bloc.playable)).toHaveLength(3)
    expect(BLOCS.find((bloc) => bloc.id === 'neutral')?.playable).toBe(false)
  })

  it('has 48 regions and 10 neutral regions', () => {
    expect(REGIONS).toHaveLength(48)
    expect(REGIONS.filter((region) => region.owner === 'neutral')).toHaveLength(10)
    for (const region of REGIONS) {
      expect(region.adjacent.length).toBeGreaterThan(0)
    }
  })

  it('has four tech branches with nine techs each', () => {
    const branches = ['conventional', 'strategic', 'orbital', 'defense'] as const

    for (const branch of branches) {
      expect(TECHS.filter((tech) => tech.branch === branch)).toHaveLength(9)
    }
    expect(TECHS.every((tech) => tech.tier >= 1 && tech.tier <= 4)).toBe(true)
  })

  it('has 18 events with at least two choices each', () => {
    expect(EVENTS).toHaveLength(18)
    for (const event of EVENTS) {
      expect(event.choices.length).toBeGreaterThanOrEqual(2)
      expect(event.choices.length).toBeLessThanOrEqual(3)
    }
  })

  it('has a codex entry for every tech, event, and bloc', () => {
    const codexIds = new Set(CODEX_ENTRIES.map((entry) => entry.id))

    for (const tech of TECHS) {
      expect(codexIds.has(tech.codexId)).toBe(true)
    }
    for (const event of EVENTS) {
      expect(codexIds.has(event.codexId)).toBe(true)
    }
    for (const bloc of BLOCS) {
      expect(codexIds.has(bloc.codexId)).toBe(true)
    }
  })

  it('covers all eight encyclopedia sections and classifications', () => {
    expect(new Set(CODEX_ENTRIES.map((entry) => entry.section)).size).toBe(8)
    expect(CODEX_ENTRIES.some((entry) => entry.classification === 'Historical')).toBe(true)
    expect(CODEX_ENTRIES.some((entry) => entry.classification === 'Historically inspired')).toBe(
      true,
    )
    expect(CODEX_ENTRIES.some((entry) => entry.classification === 'Original AFOW')).toBe(true)
  })
})
