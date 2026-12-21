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
  it('defaults synthesized audio to on at a moderate volume', () => {
    expect(defaultPreferences().sound).toBe(true)
    expect(defaultPreferences().volume).toBe(0.65)
    expect(defaultPreferences().music).toBe(true)
    expect(defaultPreferences().musicVolume).toBe(0.4)
  })

  it('round-trips saved preferences', () => {
    const storage = new MemoryStorage()
    savePreferences(storage, {
      reducedMotion: true,
      sound: true,
      volume: 0.4,
      music: false,
      musicVolume: 0.25,
    })
    expect(loadPreferences(storage)).toEqual({
      reducedMotion: true,
      sound: true,
      volume: 0.4,
      music: false,
      musicVolume: 0.25,
    })
    expect(storage.getItem(PREFERENCES_KEY)).not.toBeNull()
  })

  it('falls back safely on malformed storage', () => {
    const storage = new MemoryStorage()
    storage.setItem(PREFERENCES_KEY, '{not valid json')
    expect(
      loadPreferences(storage, {
        reducedMotion: false,
        sound: false,
        volume: 0.65,
        music: true,
        musicVolume: 0.4,
      }),
    ).toEqual({
      reducedMotion: false,
      sound: false,
      volume: 0.65,
      music: true,
      musicVolume: 0.4,
    })
  })

  it('merges a preference update and persists it', () => {
    const storage = new MemoryStorage()
    savePreferences(storage, {
      reducedMotion: false,
      sound: false,
      volume: 0.65,
      music: true,
      musicVolume: 0.4,
    })
    const next = updatePreferences(storage, { sound: true })
    expect(next).toEqual({
      reducedMotion: false,
      sound: true,
      volume: 0.65,
      music: true,
      musicVolume: 0.4,
    })
    expect(loadPreferences(storage).sound).toBe(true)
  })

  it('adds music defaults to settings saved before music existed', () => {
    const storage = new MemoryStorage()
    storage.setItem(
      PREFERENCES_KEY,
      JSON.stringify({ reducedMotion: false, sound: false, volume: 0.5 }),
    )
    expect(
      loadPreferences(storage, {
        reducedMotion: false,
        sound: false,
        volume: 0.5,
        music: true,
        musicVolume: 0.4,
      }),
    ).toEqual({
      reducedMotion: false,
      sound: false,
      volume: 0.5,
      music: true,
      musicVolume: 0.4,
    })
  })
})
