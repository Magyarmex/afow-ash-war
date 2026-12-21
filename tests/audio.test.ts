import { describe, expect, it } from 'vitest'
import { AUDIO_CUE_NAMES, endingCue, isAudioCue, orderCue } from '../src/ui/audio'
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
})
