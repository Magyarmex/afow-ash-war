import type { GameEndingId, OrderType } from '../engine/types'

/**
 * Every audible moment in AFOW is a named cue. The sounds are short,
 * synthesized, and deliberately quiet: they should mark an action, not
 * become the action.
 */
export const AUDIO_CUE_NAMES = [
  'click',
  'select',
  'slider',
  'toggle',
  'confirm',
  'back',
  'error',
  'help',
  'event',
  'event-choice',
  'event-resolve',
  'turn',
  'warning',
  'order',
  'deploy',
  'assault',
  'strike',
  'diplomacy',
  'fortify',
  'research-start',
  'research-complete',
  'allocation',
  'codex-open',
  'codex-page',
  'lab-save',
  'lab-copy',
  'lab-delete',
  'victory',
  'defeat',
  'midnight',
  'tutorial-step',
  'tutorial-complete',
  'observer-pause',
  'save',
  'archive',
] as const

export type AudioCue = (typeof AUDIO_CUE_NAMES)[number]

interface ToneSpec {
  frequency: number
  endFrequency?: number
  duration: number
  type: OscillatorType
  gain: number
  delay?: number
}

interface NoiseSpec {
  duration: number
  gain: number
  filterFrequency: number
  delay?: number
}

interface CueSpec {
  tones: ToneSpec[]
  noise?: NoiseSpec[]
}

const tone = (
  frequency: number,
  duration: number,
  type: OscillatorType = 'sine',
  gain = 0.04,
  delay = 0,
  endFrequency?: number,
): ToneSpec => ({ frequency, endFrequency, duration, type, gain, delay })

const noise = (
  duration: number,
  gain: number,
  filterFrequency: number,
  delay = 0,
): NoiseSpec => ({ duration, gain, filterFrequency, delay })

const CUES: Record<AudioCue, CueSpec> = {
  click: { tones: [tone(720, 0.028, 'triangle', 0.028)] },
  select: { tones: [tone(520, 0.055, 'sine', 0.035, 0, 660)] },
  slider: { tones: [tone(620, 0.022, 'triangle', 0.022)] },
  toggle: { tones: [tone(440, 0.05, 'sine', 0.032), tone(660, 0.055, 'sine', 0.028, 0.045)] },
  confirm: { tones: [tone(392, 0.07, 'triangle', 0.04), tone(523, 0.11, 'triangle', 0.035, 0.055)] },
  back: { tones: [tone(330, 0.06, 'sine', 0.03, 0, 220)] },
  error: { tones: [tone(180, 0.1, 'sawtooth', 0.03), tone(135, 0.14, 'sawtooth', 0.025, 0.08)] },
  help: { tones: [tone(392, 0.07, 'sine', 0.03), tone(587, 0.1, 'sine', 0.028, 0.055)] },
  event: { tones: [tone(440, 0.09, 'triangle', 0.04), tone(660, 0.14, 'triangle', 0.032, 0.075)] },
  'event-choice': {
    tones: [tone(494, 0.06, 'triangle', 0.035), tone(622, 0.09, 'triangle', 0.03, 0.05)],
  },
  'event-resolve': {
    tones: [
      tone(392, 0.07, 'sine', 0.035),
      tone(523, 0.08, 'sine', 0.032, 0.055),
      tone(659, 0.12, 'sine', 0.028, 0.11),
    ],
  },
  turn: {
    tones: [
      tone(220, 0.09, 'triangle', 0.04),
      tone(330, 0.11, 'triangle', 0.035, 0.075),
      tone(440, 0.16, 'sine', 0.03, 0.16),
    ],
  },
  warning: { tones: [tone(160, 0.16, 'sawtooth', 0.032), tone(120, 0.2, 'sawtooth', 0.028, 0.12)] },
  order: { tones: [tone(440, 0.065, 'triangle', 0.035, 0, 554)] },
  deploy: { tones: [tone(300, 0.06, 'triangle', 0.03), tone(450, 0.09, 'sine', 0.03, 0.05)] },
  assault: {
    tones: [tone(220, 0.13, 'sawtooth', 0.03), tone(165, 0.16, 'sawtooth', 0.026, 0.09)],
    noise: [noise(0.08, 0.025, 900)],
  },
  strike: {
    tones: [
      tone(92, 0.22, 'sine', 0.055),
      tone(138, 0.18, 'sine', 0.035, 0.07),
      tone(69, 0.26, 'sawtooth', 0.025, 0.12),
    ],
    noise: [noise(0.18, 0.04, 420)],
  },
  diplomacy: { tones: [tone(523, 0.07, 'sine', 0.032), tone(659, 0.12, 'sine', 0.028, 0.06)] },
  fortify: { tones: [tone(260, 0.07, 'triangle', 0.03), tone(330, 0.1, 'triangle', 0.03, 0.055)] },
  'research-start': {
    tones: [tone(330, 0.08, 'sine', 0.032), tone(494, 0.12, 'sine', 0.03, 0.07)],
  },
  'research-complete': {
    tones: [
      tone(523, 0.08, 'triangle', 0.035),
      tone(659, 0.09, 'triangle', 0.032, 0.07),
      tone(784, 0.16, 'triangle', 0.03, 0.14),
    ],
  },
  allocation: {
    tones: [
      tone(392, 0.07, 'sine', 0.03),
      tone(494, 0.08, 'sine', 0.028, 0.055),
      tone(587, 0.12, 'sine', 0.026, 0.11),
    ],
  },
  'codex-open': { tones: [tone(392, 0.07, 'sine', 0.03), tone(587, 0.11, 'sine', 0.027, 0.06)] },
  'codex-page': { tones: [tone(494, 0.045, 'triangle', 0.028, 0, 587)] },
  'lab-save': { tones: [tone(392, 0.07, 'sine', 0.03), tone(523, 0.11, 'sine', 0.028, 0.06)] },
  'lab-copy': { tones: [tone(523, 0.055, 'triangle', 0.028), tone(659, 0.09, 'triangle', 0.026, 0.05)] },
  'lab-delete': { tones: [tone(220, 0.1, 'sawtooth', 0.028, 0, 110)] },
  victory: {
    tones: [
      tone(392, 0.12, 'triangle', 0.045),
      tone(523, 0.14, 'triangle', 0.04, 0.11),
      tone(659, 0.16, 'triangle', 0.035, 0.23),
      tone(784, 0.28, 'triangle', 0.03, 0.37),
    ],
  },
  defeat: {
    tones: [
      tone(196, 0.18, 'sawtooth', 0.032),
      tone(147, 0.22, 'sawtooth', 0.028, 0.16),
      tone(98, 0.32, 'sine', 0.04, 0.34),
    ],
  },
  midnight: {
    tones: [
      tone(110, 0.28, 'sawtooth', 0.04),
      tone(82, 0.38, 'sine', 0.045, 0.2),
      tone(55, 0.5, 'sine', 0.04, 0.42),
    ],
    noise: [noise(0.32, 0.035, 240, 0.18)],
  },
  'tutorial-step': {
    tones: [tone(494, 0.06, 'sine', 0.03), tone(659, 0.1, 'sine', 0.028, 0.05)],
  },
  'tutorial-complete': {
    tones: [
      tone(523, 0.08, 'triangle', 0.035),
      tone(659, 0.1, 'triangle', 0.032, 0.07),
      tone(784, 0.14, 'triangle', 0.03, 0.15),
      tone(1047, 0.22, 'sine', 0.026, 0.25),
    ],
  },
  'observer-pause': { tones: [tone(330, 0.06, 'sine', 0.03), tone(220, 0.1, 'sine', 0.03, 0.055)] },
  save: { tones: [tone(440, 0.07, 'sine', 0.03), tone(550, 0.11, 'sine', 0.028, 0.06)] },
  archive: { tones: [tone(349, 0.07, 'sine', 0.03), tone(523, 0.12, 'sine', 0.027, 0.06)] },
}

let audioEnabled = false
let audioVolume = 0.65
let audioContext: AudioContext | null = null

export function setAudioEnabled(enabled: boolean): void {
  audioEnabled = enabled
  if (enabled && audioContext?.state === 'suspended') void audioContext.resume()
}

export function isAudioEnabled(): boolean {
  return audioEnabled
}

export function setAudioVolume(volume: number): void {
  audioVolume = Math.min(1, Math.max(0, Number.isFinite(volume) ? volume : 0.65))
}

export function getAudioVolume(): number {
  return audioVolume
}

export function isAudioCue(value: string): value is AudioCue {
  return (AUDIO_CUE_NAMES as readonly string[]).includes(value)
}

export function orderCue(orderType: OrderType): AudioCue {
  switch (orderType) {
    case 'assault':
      return 'assault'
    case 'strategic-strike':
      return 'strike'
    case 'deploy':
      return 'deploy'
    case 'diplomatic-overture':
      return 'diplomacy'
    case 'fortify':
      return 'fortify'
    default:
      return 'order'
  }
}

export function endingCue(endingId: GameEndingId): AudioCue {
  if (endingId === 'midnight') return 'midnight'
  if (endingId === 'strategic-defeat') return 'defeat'
  if (endingId === 'victory-in-the-ashes' || endingId === 'cost-of-victory') return 'victory'
  return 'confirm'
}

function getContext(): AudioContext | null {
  if (!audioEnabled || typeof window === 'undefined') return null
  if (audioContext) return audioContext
  const extendedWindow = window as typeof window & {
    webkitAudioContext?: typeof AudioContext
  }
  const Context = window.AudioContext ?? extendedWindow.webkitAudioContext
  if (!Context) return null
  audioContext = new Context()
  return audioContext
}

function playTone(context: AudioContext, now: number, spec: ToneSpec): void {
  const oscillator = context.createOscillator()
  const gain = context.createGain()
  const start = now + (spec.delay ?? 0)
  oscillator.type = spec.type
  oscillator.frequency.setValueAtTime(spec.frequency, start)
  if (spec.endFrequency !== undefined) {
    oscillator.frequency.exponentialRampToValueAtTime(spec.endFrequency, start + spec.duration)
  }
  gain.gain.setValueAtTime(0.0001, start)
  gain.gain.exponentialRampToValueAtTime(
    Math.max(0.0001, spec.gain * audioVolume),
    start + Math.min(0.012, spec.duration / 3),
  )
  gain.gain.exponentialRampToValueAtTime(0.0001, start + spec.duration)
  oscillator.connect(gain)
  gain.connect(context.destination)
  oscillator.start(start)
  oscillator.stop(start + spec.duration + 0.02)
}

function playNoise(context: AudioContext, now: number, spec: NoiseSpec): void {
  const start = now + (spec.delay ?? 0)
  const frames = Math.max(1, Math.floor(context.sampleRate * spec.duration))
  const buffer = context.createBuffer(1, frames, context.sampleRate)
  const data = buffer.getChannelData(0)
  for (let index = 0; index < frames; index++) {
    data[index] = Math.random() * 2 - 1
  }
  const source = context.createBufferSource()
  const filter = context.createBiquadFilter()
  const gain = context.createGain()
  source.buffer = buffer
  filter.type = 'lowpass'
  filter.frequency.setValueAtTime(spec.filterFrequency, start)
  gain.gain.setValueAtTime(0.0001, start)
  gain.gain.exponentialRampToValueAtTime(
    Math.max(0.0001, spec.gain * audioVolume),
    start + 0.008,
  )
  gain.gain.exponentialRampToValueAtTime(0.0001, start + spec.duration)
  source.connect(filter)
  filter.connect(gain)
  gain.connect(context.destination)
  source.start(start)
  source.stop(start + spec.duration + 0.02)
}

export function playCue(cue: AudioCue): void {
  const context = getContext()
  if (!context) return
  try {
    if (context.state === 'suspended') void context.resume()
    const now = context.currentTime
    const cueSettings = CUES[cue]
    for (const spec of cueSettings.tones) playTone(context, now, spec)
    for (const spec of cueSettings.noise ?? []) playNoise(context, now, spec)
  } catch {
    // Audio is optional; a refused context must never interrupt play.
  }
}

/**
 * Background score. The four tracks are a single CC0 pack by SRG774, chosen
 * for the archive's cold, retrofuturistic command-room tone. They are streamed
 * as HTML audio rather than decoded into the Web Audio context so the game does
 * not keep tens of megabytes of PCM in memory.
 */
export const MUSIC_TRACK_IDS = ['sector', 'pulse', 'urgent', 'transmission'] as const

export type MusicTrackId = (typeof MUSIC_TRACK_IDS)[number]
export type MusicScene = 'title' | 'command' | 'tension' | 'ending' | 'none'

export const MUSIC_TRACKS: Record<
  MusicTrackId,
  { file: string; title: string; source: string; license: string }
> = {
  sector: {
    file: 'sector.mp3',
    title: 'Sector',
    source: 'Dark Sci-Fi Audio Pack by SRG774',
    license: 'CC0 1.0',
  },
  pulse: {
    file: 'pulse.mp3',
    title: 'Pulse',
    source: 'Dark Sci-Fi Audio Pack by SRG774',
    license: 'CC0 1.0',
  },
  urgent: {
    file: 'urgent.mp3',
    title: 'Urgent',
    source: 'Dark Sci-Fi Audio Pack by SRG774',
    license: 'CC0 1.0',
  },
  transmission: {
    file: 'transmission.mp3',
    title: 'Transmission',
    source: 'Dark Sci-Fi Audio Pack by SRG774',
    license: 'CC0 1.0',
  },
}

export const MUSIC_SCENE_TRACKS: Record<Exclude<MusicScene, 'none'>, MusicTrackId> = {
  title: 'sector',
  command: 'pulse',
  tension: 'urgent',
  ending: 'transmission',
}

export function musicTrackForScene(scene: MusicScene): MusicTrackId | null {
  if (scene === 'none') return null
  return MUSIC_SCENE_TRACKS[scene]
}

let musicEnabled = false
let musicVolume = 0.4
let musicScene: MusicScene = 'none'
let musicTrack: MusicTrackId | null = null
let musicAudio: HTMLAudioElement | null = null
let musicFadeTimer: number | null = null
let musicGeneration = 0

function clampVolume(volume: number): number {
  return Math.min(1, Math.max(0, Number.isFinite(volume) ? volume : 0.4))
}

function ensureMusicAudio(): HTMLAudioElement | null {
  if (typeof window === 'undefined' || typeof Audio === 'undefined') return null
  if (!musicAudio) {
    musicAudio = new Audio()
    musicAudio.loop = true
    musicAudio.preload = 'auto'
    musicAudio.dataset.afowMusic = 'true'
    musicAudio.style.display = 'none'
    musicAudio.setAttribute('aria-hidden', 'true')
    document.body.appendChild(musicAudio)
  }
  return musicAudio
}

function clearMusicFade(): void {
  if (musicFadeTimer !== null) {
    window.clearInterval(musicFadeTimer)
    musicFadeTimer = null
  }
}

function fadeMusic(
  audio: HTMLAudioElement,
  target: number,
  duration: number,
  done?: () => void,
): void {
  clearMusicFade()
  const start = audio.volume
  const started = performance.now()
  const step = () => {
    const progress = Math.min(1, (performance.now() - started) / Math.max(1, duration))
    audio.volume = Math.min(1, Math.max(0, start + (target - start) * progress))
    if (progress >= 1) {
      clearMusicFade()
      done?.()
    }
  }
  if (duration <= 0) {
    audio.volume = target
    done?.()
    return
  }
  musicFadeTimer = window.setInterval(step, 40)
  step()
}

function pauseMusic(): void {
  musicGeneration++
  if (!musicAudio) return
  fadeMusic(musicAudio, 0, 400, () => musicAudio?.pause())
}

function stopMusic(): void {
  musicGeneration++
  clearMusicFade()
  musicTrack = null
  if (musicAudio) {
    musicAudio.pause()
    musicAudio.removeAttribute('src')
    musicAudio.load()
  }
}

function startMusic(scene: MusicScene): void {
  const track = musicTrackForScene(scene)
  if (!track) {
    stopMusic()
    return
  }
  const audio = ensureMusicAudio()
  if (!audio) return

  if (musicTrack === track) {
    clearMusicFade()
    audio.volume = musicVolume
    if (audio.paused) {
      void audio.play().catch(() => {
        // The first gesture will retry. A refused play must never interrupt play.
      })
    }
    return
  }

  const generation = ++musicGeneration
  const begin = () => {
    if (generation !== musicGeneration) return
    musicTrack = track
    audio.src = `${import.meta.env.BASE_URL}audio/${MUSIC_TRACKS[track].file}`
    audio.loop = true
    audio.volume = 0
    void audio
      .play()
      .then(() => {
        if (generation !== musicGeneration) return
        fadeMusic(audio, musicVolume, 1200)
      })
      .catch(() => {
        // Autoplay is often refused until a gesture. unlockMusic() retries.
      })
  }

  if (!audio.paused && audio.src) {
    fadeMusic(audio, 0, 500, () => {
      if (generation !== musicGeneration) return
      audio.pause()
      begin()
    })
  } else {
    begin()
  }
}

export function setMusicEnabled(enabled: boolean): void {
  if (musicEnabled === enabled) return
  musicEnabled = enabled
  if (!enabled) {
    pauseMusic()
    return
  }
  if (musicScene !== 'none') startMusic(musicScene)
}

export function setMusicVolume(volume: number): void {
  musicVolume = clampVolume(volume)
  if (musicEnabled && musicAudio && !musicAudio.paused && musicTrack) {
    clearMusicFade()
    musicAudio.volume = musicVolume
  }
}

export function setMusicScene(scene: MusicScene): void {
  if (scene === musicScene) return
  musicScene = scene
  if (scene === 'none') {
    stopMusic()
    return
  }
  if (musicEnabled) startMusic(scene)
}

export function unlockMusic(): void {
  if (!musicEnabled || musicScene === 'none') return
  if (!musicAudio || musicAudio.paused || !musicTrack) startMusic(musicScene)
}
