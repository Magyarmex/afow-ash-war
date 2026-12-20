import { describe, expect, it } from 'vitest'
import {
  PREFERENCES_KEY,
  defaultPreferences,
  loadPreferences,
  savePreferences,
  updatePreferences,
  type PreferenceStorage,
} from '../src/ui/preferences'

class MemoryStorage implements PreferenceStorage {
  values = new Map<string, string>()

  getItem(key: string): string | null {
    return this.values.get(key) ?? null
  }

  setItem(key: string, value: string): void {
    this.values.set(key, value)
  }
}

describe('interface preferences', () => {
  it('defaults synthesized audio to off', () => {
    expect(defaultPreferences().sound).toBe(false)
  })

  it('round-trips saved preferences', () => {
    const storage = new MemoryStorage()
    savePreferences(storage, { reducedMotion: true, sound: true })
    expect(loadPreferences(storage)).toEqual({ reducedMotion: true, sound: true })
    expect(storage.getItem(PREFERENCES_KEY)).not.toBeNull()
  })

  it('falls back safely on malformed storage', () => {
    const storage = new MemoryStorage()
    storage.setItem(PREFERENCES_KEY, '{not valid json')
    expect(loadPreferences(storage, { reducedMotion: false, sound: false })).toEqual({
      reducedMotion: false,
      sound: false,
    })
  })

  it('merges a preference update and persists it', () => {
    const storage = new MemoryStorage()
    savePreferences(storage, { reducedMotion: false, sound: false })
    const next = updatePreferences(storage, { sound: true })
    expect(next).toEqual({ reducedMotion: false, sound: true })
    expect(loadPreferences(storage).sound).toBe(true)
  })
})
