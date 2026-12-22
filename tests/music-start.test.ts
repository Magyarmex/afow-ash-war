import { afterEach, expect, it, vi } from 'vitest'
import { applyPreferences, defaultPreferences } from '../src/ui/preferences'
import {
  needsMusicGesture,
  playingTrack,
  setMusicScene,
  unlockMusic,
} from '../src/ui/audio'

const play = vi.fn()

class TestAudio {
  dataset = {}
  paused = true
  volume = 0

  play() {
    const result = play(this.volume)
    if (result) return result
    this.paused = false
    return Promise.resolve()
  }

  pause() {
    this.paused = true
  }
}

function openMenu(patch = {}) {
  vi.stubGlobal('window', { clearInterval })
  vi.stubGlobal('document', {
    documentElement: { dataset: {} },
    body: { appendChild: vi.fn() },
  })
  vi.stubGlobal('Audio', TestAudio)
  applyPreferences({ ...defaultPreferences(), ...patch })
  setMusicScene('title')
}

afterEach(() => {
  setMusicScene('none')
  vi.unstubAllGlobals()
  play.mockReset()
})

it('starts First Contact at the saved volume without waiting for input', () => {
  openMenu({ musicVolume: 0.65 })
  expect(play).toHaveBeenCalledWith(0.65)
  expect(playingTrack()).toBe('contact')
  unlockMusic()
  expect(play).toHaveBeenCalledTimes(1)
})

it('recovers from a blocked autoplay on the first gesture', async () => {
  play.mockRejectedValueOnce(new DOMException('Gesture required', 'NotAllowedError'))
  openMenu()
  await Promise.resolve()
  expect(needsMusicGesture()).toBe(true)
  expect(playingTrack()).toBeNull()
  unlockMusic()
  expect(needsMusicGesture()).toBe(false)
  expect(playingTrack()).toBe('contact')
  expect(play).toHaveBeenCalledTimes(2)
})

it.each([{ sound: false }, { music: false }, { musicVolume: 0 }])(
  'respects silent preferences %j even after a gesture',
  (patch) => {
    openMenu(patch)
    unlockMusic()
    expect(play).not.toHaveBeenCalled()
    expect(needsMusicGesture()).toBe(false)
  },
)
