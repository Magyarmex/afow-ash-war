import type { GameEndingId, OrderType } from '../engine/types'

/**
 * Every audible moment in AFOW is a named cue. The sounds are short,
 * synthesized, and deliberately quiet: they should mark an action, not
 * become the action.
 */
export const AUDIO_CUE_NAMES = [
  'pan',
  'rotate',
  'zoom',
  'pencil',
  'pin',
  'contact',
  'secured',
  'retreat',
  'supplies',
  'speed',
  'pause',
  'day',
  'objective',
  'treaty',
  'rejected',
  'dispatch',
  'industry',
  'shelter',
  'field',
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

const noise = (duration: number, gain: number, filterFrequency: number, delay = 0): NoiseSpec => ({
  duration,
  gain,
  filterFrequency,
  delay,
})

const CUES: Record<AudioCue, CueSpec> = {
  pan: { tones: [], noise: [noise(0.21, 0.085, 1100)] },
  rotate: { tones: [tone(136, 0.13, 'triangle', 0.04, 0, 104)], noise: [noise(0.17, 0.07, 1800)] },
  zoom: { tones: [tone(440, 0.078, 'sine', 0.036, 0, 740)] },
  pencil: { tones: [], noise: [noise(0.29, 0.11, 3800), noise(0.1, 0.045, 6200, 0.09)] },
  pin: { tones: [tone(560, 0.07, 'triangle', 0.07, 0, 190)], noise: [noise(0.06, 0.1, 1700)] },
  contact: {
    tones: [tone(108, 0.52, 'sine', 0.2, 0, 36), tone(78, 0.38, 'triangle', 0.09, 0.19, 36)],
    noise: [noise(0.72, 0.55, 930), noise(0.27, 0.26, 1300, 0.24)],
  },
  secured: {
    tones: [
      tone(294, 0.33, 'triangle', 0.09),
      tone(440, 0.4, 'triangle', 0.085, 0.11),
      tone(587, 0.56, 'sine', 0.074, 0.24),
    ],
  },
  retreat: {
    tones: [tone(220, 0.4, 'triangle', 0.1, 0, 196), tone(147, 0.55, 'triangle', 0.085, 0.21, 110)],
    noise: [noise(0.4, 0.17, 700)],
  },
  supplies: {
    tones: [tone(147, 0.13, 'triangle', 0.08), tone(220, 0.18, 'triangle', 0.08, 0.09)],
    noise: [noise(0.09, 0.2, 1100), noise(0.09, 0.21, 1300, 0.11)],
  },
  speed: { tones: [tone(392, 0.08, 'triangle', 0.06), tone(784, 0.09, 'triangle', 0.035, 0.04)] },
  pause: { tones: [tone(392, 0.1, 'triangle', 0.055, 0, 262)], noise: [noise(0.07, 0.09, 2300)] },
  day: { tones: [tone(155, 0.07, 'triangle', 0.04)], noise: [noise(0.1, 0.07, 2500)] },
  objective: {
    tones: [
      tone(587, 0.18, 'sine', 0.065),
      tone(880, 0.27, 'sine', 0.055, 0.08),
      tone(1175, 0.39, 'sine', 0.04, 0.16),
    ],
  },
  treaty: {
    tones: [
      tone(349, 0.33, 'sine', 0.073),
      tone(523, 0.33, 'sine', 0.068, 0.09),
      tone(698, 0.44, 'triangle', 0.06, 0.18),
    ],
  },
  rejected: {
    tones: [tone(293, 0.13, 'triangle', 0.073), tone(196, 0.23, 'triangle', 0.065, 0.13)],
  },
  dispatch: {
    tones: [
      tone(790, 0.05, 'sine', 0.04),
      tone(790, 0.05, 'sine', 0.05, 0.09),
      tone(620, 0.16, 'sine', 0.05, 0.18),
    ],
    noise: [noise(0.32, 0.07, 2600)],
  },
  industry: {
    tones: [tone(110, 0.26, 'triangle', 0.1, 0, 73)],
    noise: [noise(0.15, 0.21, 820), noise(0.13, 0.2, 890, 0.11)],
  },
  shelter: { tones: [tone(440, 0.19, 'sine', 0.055), tone(587, 0.29, 'sine', 0.06, 0.12)] },
  field: {
    tones: [
      tone(98, 0.39, 'triangle', 0.11, 0, 196),
      tone(294, 0.36, 'triangle', 0.065, 0.16),
      tone(440, 0.49, 'sine', 0.058, 0.23),
    ],
  },
  click: { tones: [tone(720, 0.028, 'triangle', 0.028)] },
  select: { tones: [tone(520, 0.055, 'sine', 0.035, 0, 660)] },
  slider: { tones: [tone(620, 0.022, 'triangle', 0.022)] },
  toggle: { tones: [tone(440, 0.05, 'sine', 0.032), tone(660, 0.055, 'sine', 0.028, 0.045)] },
  confirm: {
    tones: [tone(392, 0.07, 'triangle', 0.04), tone(523, 0.11, 'triangle', 0.035, 0.055)],
  },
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
  'lab-copy': {
    tones: [tone(523, 0.055, 'triangle', 0.028), tone(659, 0.09, 'triangle', 0.026, 0.05)],
  },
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
    case 'industrial-grant':
      return 'industry'
    case 'civil-defense':
      return 'shelter'
    case 'garrison':
      return 'supplies'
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
  gain.gain.exponentialRampToValueAtTime(Math.max(0.0001, spec.gain * audioVolume), start + 0.008)
  gain.gain.exponentialRampToValueAtTime(0.0001, start + spec.duration)
  source.connect(filter)
  filter.connect(gain)
  gain.connect(context.destination)
  source.start(start)
  source.stop(start + spec.duration + 0.02)
}

const lastPlayed = new Map<AudioCue, number>()
let lastAction = -Infinity
export function playCue(cue: AudioCue): void {
  try {
    const context = getContext()
    if (!context || !audioVolume) return
    const time = performance.now()
    if (cue === 'click' && time - lastAction < 35) return
    const interval = ['zoom', 'pan', 'rotate', 'slider'].includes(cue) ? 115 : 42
    if (time - (lastPlayed.get(cue) ?? -Infinity) < interval) return
    lastPlayed.set(cue, time)
    lastAction = time
    if (context.state === 'suspended') void context.resume()
    const now = context.currentTime
    const cueSettings = CUES[cue]
    for (const spec of cueSettings.tones) playTone(context, now, spec)
    for (const spec of cueSettings.noise ?? []) playNoise(context, now, spec)
  } catch {
    // Audio is optional; a refused context must never interrupt play.
  }
}

// The instrumental cue for each scene alternates with a track from the archive.
export const MUSIC_TRACK_IDS = [
  'embers',
  'meridian',
  'contact',
  'blackout',
  'dawn',
  'sector',
  'pulse',
  'urgent',
  'transmission',
] as const
export type MusicTrackId = (typeof MUSIC_TRACK_IDS)[number]
export type MusicScene = 'title' | 'command' | 'battle' | 'tension' | 'ending' | 'none'
function original(file: string, title: string) {
  return { file: file + '.mp3', title, source: 'AFOW original score', license: 'AFOW' }
}
export const MUSIC_TRACKS = {
  embers: original('embers', 'City of Embers'),
  meridian: original('meridian', 'The Meridian Line'),
  contact: original('contact', 'First Contact'),
  blackout: original('blackout', 'Blackout Protocol'),
  dawn: original('dawn', 'What Remains'),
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

type ScoredScene = Exclude<MusicScene, 'none'>
const playlists: Record<ScoredScene, readonly MusicTrackId[]> = {
  title: ['contact', 'embers', 'sector'],
  command: ['meridian', 'pulse', 'contact'],
  battle: ['contact', 'urgent'],
  tension: ['blackout', 'urgent', 'contact'],
  ending: ['dawn', 'transmission', 'contact'],
}

export function musicTrackForScene(scene: MusicScene, after?: MusicTrackId): MusicTrackId | null {
  if (scene === 'none') return null
  const tracks = playlists[scene]
  const index = after ? tracks.indexOf(after) + 1 : 0
  return tracks[index % tracks.length]
}

let musicEnabled = false
let musicVolume = 0.4
let scene: MusicScene = 'none'
let selected: MusicTrackId | null = null
let current: MusicTrackId | null = null
let autoplayBlocked = false
let timer: number | undefined
const players = new Map<MusicTrackId, HTMLAudioElement>()
const listeners = new Set<() => void>()
export const subscribeMusic = (fn: () => void) => {
  listeners.add(fn)
  return () => {
    listeners.delete(fn)
  }
}
export const playingTrack = () => (musicEnabled ? current : null)
export const chosenTrack = () => selected
export const needsMusicGesture = () => musicEnabled && autoplayBlocked
const notify = () => listeners.forEach((fn) => fn())

// Reuse each stream so returning to a scene resumes its musical phrase.
function playTrack(track: MusicTrackId) {
  if (!musicEnabled || typeof Audio === 'undefined') return
  let audio = players.get(track)
  if (!audio) {
    audio = new Audio()
    audio.dataset.afowMusic = track
    audio.hidden = true
    audio.volume = 0
    audio.src = `${import.meta.env.BASE_URL}audio/${MUSIC_TRACKS[track].file}`
    document.body.appendChild(audio)
    players.set(track, audio)
    audio.onended = () => {
      if (current !== track || scene === 'none' || !musicEnabled) return
      const next = selected ?? musicTrackForScene(scene, track)
      if (next) playTrack(next)
    }
  }
  const target = audio
  window.clearInterval(timer)
  timer = undefined
  const sources = [...players.values()]
    .filter((player) => player === target || !player.paused)
    .map((player) => ({ player, start: player.volume }))
  // Start audibly so the browser checks autoplay permission at play(), not mid-fade.
  if (sources.length === 1) target.volume = musicVolume
  if (target.ended) target.currentTime = 0
  current = track
  autoplayBlocked = false
  notify()
  void target.play().catch((error) => {
    if (current === track && target.paused) {
      autoplayBlocked = error?.name === 'NotAllowedError'
      current = null
      notify()
    }
  })
  if (sources.length === 1) return
  const started = performance.now()
  timer = window.setInterval(() => {
    const t = Math.min(1, (performance.now() - started) / 900)
    for (const { player, start } of sources) {
      player.volume = Math.max(
        0,
        Math.min(1, start * (1 - t) + (player === target ? musicVolume * t : 0)),
      )
      if (t === 1 && player !== target) player.pause()
    }
    if (t === 1) {
      window.clearInterval(timer)
      timer = undefined
    }
  }, 35)
}
function sync() {
  const next = selected ?? musicTrackForScene(scene)
  if (musicEnabled && next && scene !== 'none') {
    playTrack(next)
    return
  }
  if (typeof window !== 'undefined') window.clearInterval(timer)
  timer = undefined
  for (const player of players.values()) {
    player.pause()
    player.volume = 0
  }
  current = null
  autoplayBlocked = false
  notify()
}
export function chooseMusic(track: MusicTrackId | null) {
  selected = track
  sync()
  notify()
}
export function setMusicEnabled(enabled: boolean) {
  if (enabled !== musicEnabled) {
    musicEnabled = enabled
    sync()
  }
}
export function setMusicVolume(volume: number) {
  musicVolume = Math.max(0, Math.min(1, Number.isFinite(volume) ? volume : 0.4))
  const player = current && players.get(current)
  if (player && timer === undefined) player.volume = musicVolume
}
export function setMusicScene(next: MusicScene) {
  if (scene === next) return
  scene = next
  if (scene === 'title') selected = null
  if (!selected || scene === 'none') sync()
}
export function unlockMusic() {
  if (!musicEnabled || scene === 'none') return
  if (!current) sync()
  else if (players.get(current)?.paused) playTrack(current)
}
