import { setAudioEnabled, setAudioVolume, setMusicEnabled, setMusicVolume } from './audio'

export interface Preferences {
  reducedMotion: boolean
  sound: boolean
  /** Master volume for synthesized cues, from 0 to 1. */
  volume: number
  /** Background music can be muted independently while cues remain on. */
  music: boolean
  /** Background music volume, from 0 to 1. */
  musicVolume: number
}

export const PREFERENCES_KEY = 'afow:settings'

export interface PreferenceStorage {
  getItem(key: string): string | null
  setItem(key: string, value: string): void
}

function systemReducedMotion(): boolean {
  return (
    typeof window !== 'undefined' &&
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches
  )
}

export function defaultPreferences(): Preferences {
  return {
    reducedMotion: systemReducedMotion(),
    sound: true,
    volume: 0.65,
    music: true,
    musicVolume: 0.4,
  }
}

export function loadPreferences(
  storage: PreferenceStorage,
  defaults: Preferences = defaultPreferences(),
): Preferences {
  try {
    const raw = storage.getItem(PREFERENCES_KEY)
    if (!raw) return defaults
    const parsed = JSON.parse(raw) as Partial<Preferences>
    return {
      reducedMotion:
        typeof parsed.reducedMotion === 'boolean'
          ? parsed.reducedMotion
          : defaults.reducedMotion,
      sound: typeof parsed.sound === 'boolean' ? parsed.sound : defaults.sound,
      volume:
        typeof parsed.volume === 'number' && Number.isFinite(parsed.volume)
          ? Math.min(1, Math.max(0, parsed.volume))
          : defaults.volume,
      music: typeof parsed.music === 'boolean' ? parsed.music : defaults.music,
      musicVolume:
        typeof parsed.musicVolume === 'number' && Number.isFinite(parsed.musicVolume)
          ? Math.min(1, Math.max(0, parsed.musicVolume))
          : defaults.musicVolume,
    }
  } catch {
    return defaults
  }
}

export function savePreferences(storage: PreferenceStorage, preferences: Preferences): void {
  storage.setItem(PREFERENCES_KEY, JSON.stringify(preferences))
}

export function applyPreferences(preferences: Preferences): void {
  if (typeof document !== 'undefined') {
    document.documentElement.dataset.reducedMotion = preferences.reducedMotion ? 'true' : 'false'
  }
  setAudioEnabled(preferences.sound)
  setAudioVolume(preferences.volume)
  setMusicVolume(preferences.musicVolume)
  setMusicEnabled(preferences.sound && preferences.music && preferences.musicVolume > 0)
}

export function updatePreferences(
  storage: PreferenceStorage,
  patch: Partial<Preferences>,
): Preferences {
  const next = { ...loadPreferences(storage), ...patch }
  savePreferences(storage, next)
  applyPreferences(next)
  return next
}
