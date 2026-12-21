import { describe, expect, it } from 'vitest'
import {
  LAB_DISCLAIMER,
  LAB_OPTION_BY_ID,
  LAB_PRESETS,
  LAB_SLOTS,
  LAB_STAT_MAXES,
  computeLabStats,
  projectToSandbox,
} from '../src/data/lab'
import {
  LAB_STORAGE_KEY,
  copyLabProject,
  deleteLabProject,
  duplicateLabProject,
  loadLabProjects,
  saveLabProject,
  type LabStorage,
} from '../src/engine/lab'
import { createGame } from '../src/engine/state'
import type { LabProject } from '../src/engine/types'

class MemoryStorage implements LabStorage {
  values = new Map<string, string>()

  getItem(key: string): string | null {
    return this.values.get(key) ?? null
  }

  setItem(key: string, value: string): void {
    this.values.set(key, value)
  }
}

const customProject: LabProject = {
  id: 'custom-test',
  name: 'Test Lantern',
  note: 'A test draft.',
  slots: {
    frame: 'frame-relic',
    seeker: 'seeker-eye',
    effector: 'effector-ledger',
    veil: 'veil-fog',
    protocol: 'protocol-keys',
  },
  preset: false,
}

describe('fictional laboratory content', () => {
  it('provides five slots, four options per slot, and eight presets', () => {
    expect(LAB_SLOTS).toHaveLength(5)
    for (const slot of LAB_SLOTS) expect(slot.options).toHaveLength(4)
    expect(LAB_PRESETS).toHaveLength(8)
  })

  it('keeps every preset resolvable and its statistics bounded', () => {
    for (const preset of LAB_PRESETS) {
      for (const slot of LAB_SLOTS) {
        expect(LAB_OPTION_BY_ID[preset.slots[slot.id]]).toBeDefined()
      }
      const stats = computeLabStats(preset)
      for (const [statId, value] of Object.entries(stats)) {
        expect(value).toBeGreaterThanOrEqual(0)
        expect(value).toBeLessThanOrEqual(LAB_STAT_MAXES[statId as keyof typeof LAB_STAT_MAXES])
      }
    }
  })

  it('shows the fictional disclaimer and derives abstract sandbox values', () => {
    expect(LAB_DISCLAIMER.toLowerCase()).toContain('fiction')
    expect(LAB_DISCLAIMER.toLowerCase()).toContain('no real technical specifications')
    const overrides = projectToSandbox(customProject)
    expect(overrides).toEqual({
      conventional: 45 + computeLabStats(customProject).reach * 2,
      strategic: 30 + computeLabStats(customProject).subtlety * 2,
      defense: 30 + computeLabStats(customProject).resilience * 2,
      stability: 60 + computeLabStats(customProject).restraint * 2,
    })
  })
})

describe('laboratory persistence and sandbox use', () => {
  it('saves, copies, duplicates, and deletes custom projects', () => {
    const storage = new MemoryStorage()
    expect(loadLabProjects(storage)).toEqual([])
    const saved = saveLabProject(storage, customProject)
    expect(saved).toHaveLength(1)
    expect(loadLabProjects(storage)[0].name).toBe('Test Lantern')
    expect(JSON.parse(copyLabProject(customProject)).name).toBe('Test Lantern')

    const duplicate = duplicateLabProject(customProject, 'custom-copy')
    const withCopy = saveLabProject(storage, duplicate)
    expect(withCopy).toHaveLength(2)
    expect(withCopy.some((project) => project.name === 'Test Lantern Copy')).toBe(true)

    const afterDelete = deleteLabProject(storage, 'custom-test')
    expect(afterDelete).toHaveLength(1)
    expect(afterDelete[0].id).toBe('custom-copy')
    expect(storage.getItem(LAB_STORAGE_KEY)).not.toBeNull()
  })

  it('ignores malformed stored data and rejects incomplete projects', () => {
    const storage = new MemoryStorage()
    storage.setItem(LAB_STORAGE_KEY, '{not valid json')
    expect(loadLabProjects(storage)).toEqual([])
    expect(() =>
      saveLabProject(storage, {
        ...customProject,
        slots: { ...customProject.slots, frame: 'frame-missing' },
      }),
    ).toThrow()
  })

  it('uses a saved custom project as sandbox starting conditions', () => {
    const overrides = projectToSandbox(customProject)
    const game = createGame({
      mode: 'sandbox',
      playerBloc: 'atlantic',
      sandbox: overrides,
      labProject: customProject.name,
    })
    expect(game.labProject).toBe('Test Lantern')
    expect(game.sandbox).toEqual(overrides)
    expect(game.blocs.atlantic.conventional).toBe(overrides.conventional)
    expect(game.blocs.atlantic.strategic).toBe(overrides.strategic)
    expect(game.blocs.atlantic.defense).toBe(overrides.defense)
    expect(game.blocs.atlantic.stability).toBe(overrides.stability)
    expect(game.log.some((entry) => entry.message.includes('Sandbox laboratory loadout: Test Lantern'))).toBe(
      true,
    )
  })
})
