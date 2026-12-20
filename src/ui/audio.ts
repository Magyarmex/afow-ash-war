export type AudioCue = 'click' | 'turn' | 'event' | 'warning'

let audioEnabled = false
let audioContext: AudioContext | null = null

const CUES: Record<AudioCue, { frequency: number; duration: number; type: OscillatorType }> = {
  click: { frequency: 420, duration: 0.035, type: 'triangle' },
  turn: { frequency: 280, duration: 0.08, type: 'sine' },
  event: { frequency: 520, duration: 0.12, type: 'triangle' },
  warning: { frequency: 180, duration: 0.18, type: 'sawtooth' },
}

export function setAudioEnabled(enabled: boolean): void {
  audioEnabled = enabled
}

export function isAudioEnabled(): boolean {
  return audioEnabled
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

export function playCue(cue: AudioCue): void {
  const context = getContext()
  if (!context) return
  try {
    if (context.state === 'suspended') void context.resume()
    const now = context.currentTime
    const cueSettings = CUES[cue]
    const oscillator = context.createOscillator()
    const gain = context.createGain()
    oscillator.type = cueSettings.type
    oscillator.frequency.setValueAtTime(cueSettings.frequency, now)
    gain.gain.setValueAtTime(0.0001, now)
    gain.gain.exponentialRampToValueAtTime(0.035, now + 0.01)
    gain.gain.exponentialRampToValueAtTime(0.0001, now + cueSettings.duration)
    oscillator.connect(gain)
    gain.connect(context.destination)
    oscillator.start(now)
    oscillator.stop(now + cueSettings.duration + 0.02)
  } catch {
    // Audio is optional; a refused context must never interrupt play.
  }
}
