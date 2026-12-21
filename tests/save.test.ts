import { describe, expect, it } from 'vitest'
import { applyEconomy } from '../src/engine/economy'
import {
  deleteSave,
  deserializeSave,
  exportSave,
  hasSave,
  importSave,
  loadFromStorage,
  SAVE_KEY,
  saveToStorage,
  serializeSave,
  type SaveStorage,
} from '../src/engine/save'
import { startResearch } from '../src/engine/research'
import { createGame } from '../src/engine/state'
import { finalizeGame } from '../src/engine/ending'

class MemoryStorage implements SaveStorage {
  private readonly data = new Map<string, string>()

  getItem(key: string): string | null {
    return this.data.get(key) ?? null
  }

  setItem(key: string, value: string): void {
    this.data.set(key, value)
  }

  removeItem(key: string): void {
    this.data.delete(key)
  }
}

describe('save/load', () => {
  it('round-trips the same state', () => {
    const game = startResearch(applyEconomy(createGame({ seed: 'SAVE' })), 'conv-logistics')
    const json = serializeSave(game, '2026-12-19T00:00:00.000Z')
    const loaded = deserializeSave(json)

    expect(loaded).toEqual(game)
    expect(loaded.rngState).toBe(game.rngState)
    expect(loaded.blocs.atlantic.currentResearch).toBe('conv-logistics')
  })

  it('supports export/import aliases', () => {
    const game = createGame({ seed: 'SAVE' })
    const exported = exportSave(game, '2026-12-19T00:00:00.000Z')

    expect(importSave(exported)).toEqual(game)
  })

  it('loads an M1 save that predates the orders counter', () => {
    const game = createGame({ seed: 'SAVE' })
    const envelope = JSON.parse(
      serializeSave(game, '2026-12-19T00:00:00.000Z'),
    ) as Record<string, unknown>
    const state = { ...(envelope.state as Record<string, unknown>) }
    delete state.ordersThisTurn

    const loaded = deserializeSave(JSON.stringify({ ...envelope, state }))
    expect(loaded.ordersThisTurn).toBe(0)
  })

  it('migrates the M2 single alignment value into per-bloc influence', () => {
    const game = createGame({ seed: 'SAVE' })
    const envelope = JSON.parse(
      serializeSave(game, '2026-12-19T00:00:00.000Z'),
    ) as Record<string, unknown>
    const state = envelope.state as {
      regions: Record<string, Record<string, unknown>>
    }
    const caribbean = state.regions.caribbean
    if (!caribbean) throw new Error('Missing Caribbean region')
    delete caribbean.alignments
    caribbean.alignment = 7

    const loaded = deserializeSave(JSON.stringify(envelope))
    expect(loaded.regions.caribbean.alignments).toEqual({
      atlantic: 7,
      union: 0,
      shanghai: 0,
    })
    expect('alignment' in loaded.regions.caribbean).toBe(false)
  })

  it('normalizes an M3 ending without a civilization outcome or epilogue', () => {
    const ended = finalizeGame(createGame({ seed: 'SAVE' }))
    const envelope = JSON.parse(
      serializeSave(ended, '2026-12-19T00:00:00.000Z'),
    ) as Record<string, unknown>
    const state = envelope.state as {
      ending: Record<string, unknown>
    }
    delete state.ending.civilizationOutcome
    delete state.ending.epilogue

    const loaded = deserializeSave(JSON.stringify(envelope))
    expect(loaded.ending?.civilizationOutcome).toBeDefined()
    expect(loaded.ending?.epilogue.length).toBeGreaterThan(0)
  })

  it('normalizes an M4 save without the sandbox field', () => {
    const game = createGame({ seed: 'SAVE' })
    const envelope = JSON.parse(
      serializeSave(game, '2026-12-19T00:00:00.000Z'),
    ) as Record<string, unknown>
    const state = envelope.state as Record<string, unknown>
    delete state.sandbox

    const loaded = deserializeSave(JSON.stringify(envelope))
    expect(loaded.sandbox).toBeNull()
  })

  it('normalizes older saves without a laboratory loadout and round-trips the current field', () => {
    const game = createGame({
      seed: 'SAVE',
      mode: 'sandbox',
      sandbox: { conventional: 51 },
      labProject: 'The Quiet Bell',
    })
    const envelope = JSON.parse(
      serializeSave(game, '2026-12-19T00:00:00.000Z'),
    ) as Record<string, unknown>
    const state = envelope.state as Record<string, unknown>
    delete state.labProject

    const loaded = deserializeSave(JSON.stringify({ ...envelope, state }))
    expect(loaded.labProject).toBeNull()
    expect(deserializeSave(serializeSave(game, '2026-12-19T00:00:00.000Z')).labProject).toBe(
      'The Quiet Bell',
    )
  })

  it('rejects malformed, unsupported, and incomplete saves', () => {
    expect(() => deserializeSave('{')).toThrow()
    expect(() => deserializeSave('null')).toThrow()

    const game = createGame({ seed: 'SAVE' })
    const envelope = JSON.parse(serializeSave(game, '2026-12-19T00:00:00.000Z')) as Record<
      string,
      unknown
    >

    expect(() => deserializeSave(JSON.stringify({ ...envelope, format: 'other' }))).toThrow()
    expect(() => deserializeSave(JSON.stringify({ ...envelope, version: 99 }))).toThrow()
    expect(() => deserializeSave(JSON.stringify({ format: 'afow-save', version: 1 }))).toThrow()
    expect(() =>
      deserializeSave(JSON.stringify({ ...envelope, state: { ...(envelope.state as object), seed: 1 } })),
    ).toThrow()
  })

  it('saves, loads, and deletes through a storage adapter', () => {
    const storage = new MemoryStorage()
    const game = createGame({ seed: 'SAVE' })

    expect(hasSave(storage)).toBe(false)
    expect(loadFromStorage(storage)).toBeNull()

    saveToStorage(storage, game)
    expect(hasSave(storage)).toBe(true)
    expect(storage.getItem(SAVE_KEY)).not.toBeNull()
    expect(loadFromStorage(storage)).toEqual(game)

    deleteSave(storage)
    expect(hasSave(storage)).toBe(false)
    expect(loadFromStorage(storage)).toBeNull()
  })

  it('rejects inconsistent phases, endings, allocations, owners, and research ids', () => {
    const base = serializeSave(createGame({ seed: 'SAVE' }))
    const rejects = (change: (state: any) => void) => {
      const envelope = JSON.parse(base) as { state: any }
      change(envelope.state)
      expect(() => deserializeSave(JSON.stringify(envelope))).toThrow()
    }

    rejects((state) => {
      state.phase = 'event'
      state.events.pending = []
    })
    rejects((state) => {
      state.phase = 'event'
      state.events.pending = ['missing-event']
    })
    rejects((state) => {
      state.phase = 'ended'
      state.ending = null
    })
    rejects((state) => {
      state.blocs.atlantic.allocation.research = 200
    })
    rejects((state) => {
      state.regions.northreach.owner = 'bogus'
    })
    rejects((state) => {
      state.blocs.atlantic.currentResearch = 'missing-tech'
    })
  })
})
