import { describe, expect, it } from 'vitest'
import { endLabelOffsets } from '../src/charts/options'

describe('endLabelOffsets', () => {
  it('pushes colliding end labels at least the gap apart, keeping their order', () => {
    // two series ending at almost the same value on a 0..6000 axis drawn 300px tall
    const off = endLabelOffsets([2597, 2700, 5000], [0, 2597, 2700, 5000], 300, 15)
    const y = (v: number) => (v / 6000) * 300
    const placed = [y(2597) - off[0], y(2700) - off[1], y(5000) - off[2]]
    expect(placed[1] - placed[0]).toBeGreaterThanOrEqual(14.99)
    expect(Math.abs(off[2])).toBeLessThan(8)
  })
  it('leaves well-separated labels alone and skips missing series', () => {
    expect(endLabelOffsets([10, 90, null], [0, 10, 90], 300)).toEqual([0, 0, 0])
  })
})
