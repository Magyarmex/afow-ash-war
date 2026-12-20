import { describe, expect, it } from 'vitest'
import {
  ALIGNMENT_THRESHOLD,
  OVERTURE_ALIGNMENT_GAIN,
  addAlignmentInPlace,
  alignmentOf,
} from '../src/engine/diplomacy'
import { issueOrder } from '../src/engine/orders'
import { createGame } from '../src/engine/state'

describe('diplomacy', () => {
  it('builds per-bloc influence with a diplomatic overture', () => {
    const game = createGame({ seed: 'DIPLOMACY' })
    const next = issueOrder(game, 'diplomatic-overture', 'caribbean')

    expect(alignmentOf(next, 'caribbean', 'atlantic')).toBe(OVERTURE_ALIGNMENT_GAIN)
    expect(alignmentOf(next, 'caribbean', 'union')).toBe(0)
    expect(next.regions.caribbean.owner).toBe('neutral')
    expect(next.blocs.atlantic.political).toBe(game.blocs.atlantic.political - 4)
  })

  it('aligns a neutral region when a bloc reaches the threshold', () => {
    const game = createGame({ seed: 'DIPLOMACY' })
    game.regions.caribbean.alignments.atlantic = ALIGNMENT_THRESHOLD - OVERTURE_ALIGNMENT_GAIN

    const next = issueOrder(game, 'diplomatic-overture', 'caribbean')

    expect(next.regions.caribbean.owner).toBe('atlantic')
    expect(next.regions.caribbean.alignments).toEqual({
      atlantic: 0,
      union: 0,
      shanghai: 0,
    })
    expect(next.log.some((entry) => entry.kind === 'diplomacy')).toBe(true)
  })

  it('lets rival blocs court the same neutral region independently', () => {
    const game = createGame({ seed: 'DIPLOMACY' })
    const next = addAlignmentInPlace(game, 'caribbean', 'union', 10)

    expect(next).toBe(false)
    expect(alignmentOf(game, 'caribbean', 'union')).toBe(10)
    expect(alignmentOf(game, 'caribbean', 'atlantic')).toBe(0)
    expect(game.regions.caribbean.owner).toBe('neutral')
  })
})
