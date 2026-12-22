import { describe, expect, it } from 'vitest'
import {
  AUDIO_CUE_NAMES,
  type MusicTrackId,
  MUSIC_TRACKS,
  MUSIC_TRACK_IDS,
  endingCue,
  isAudioCue,
  musicTrackForScene,
  orderCue,
} from '../src/ui/audio'
import { ORDERS } from '../src/engine/orders'
import type { GameEndingId } from '../src/engine/types'

describe('audio cue coverage', () => {
  it('has a distinct cue name for every order type', () => {
    for (const order of ORDERS) {
      expect(isAudioCue(orderCue(order.id))).toBe(true)
    }
  })

  it('maps every ending to a valid cue', () => {
    const endings: GameEndingId[] = [
      'peace-worth-keeping',
      'cost-of-victory',
      'victory-in-the-ashes',
      'midnight',
      'fragile-continuation',
      'strategic-defeat',
    ]
    for (const ending of endings) {
      expect(isAudioCue(endingCue(ending))).toBe(true)
    }
  })

  it('declares every cue used by the interface', () => {
    for (const cue of [
      'click',
      'select',
      'confirm',
      'event',
      'event-choice',
      'event-resolve',
      'turn',
      'order',
      'research-start',
      'research-complete',
      'allocation',
      'tutorial-step',
      'tutorial-complete',
      'victory',
      'defeat',
    ]) {
      expect(AUDIO_CUE_NAMES).toContain(cue)
    }
  })

  it('maps every music scene to a declared track', () => {
    for (const scene of ['title', 'command', 'battle', 'tension', 'ending'] as const) {
      const track = musicTrackForScene(scene)
      expect(track).not.toBeNull()
      expect(MUSIC_TRACK_IDS).toContain(track)
      expect(MUSIC_TRACKS[track!].file).toMatch(/\.mp3$/)
      expect(MUSIC_TRACKS[track!].license).toBe('AFOW')
    }
    expect(musicTrackForScene('none')).toBeNull()
    expect(musicTrackForScene('title')).toBe('contact')
    const soundtrack = new Set<MusicTrackId>()
    for (const scene of ['title', 'command', 'battle', 'tension', 'ending'] as const) {
      const rotation = new Set<MusicTrackId>()
      let track = musicTrackForScene(scene)
      while (track && !rotation.has(track)) {
        rotation.add(track)
        soundtrack.add(track)
        track = musicTrackForScene(scene, track)
      }
      expect(track).toBe(musicTrackForScene(scene))
      expect(rotation.has('contact')).toBe(true)
    }
    expect(soundtrack).toEqual(new Set(MUSIC_TRACK_IDS))
    for (const id of ['sector','pulse','urgent','transmission'] as const) {
      expect(MUSIC_TRACKS[id].license).toBe('CC0 1.0')
    }
  })
})
