import { describe, it, expect } from 'vitest'
import { createRecord, DEFAULT_SETTINGS, smoothWeights } from '../../pieces/particle-smoothing/model'
import { transitionMean, type Record as FilterRecord } from '../../pieces/particle-filtering/model'
describe('particle smoothing', () => {
  it('matches enumeration of every path in a three-step, two-particle approximation', () => {
    const frames = [
      { positions: [-1, 1], weights: [0.7, 0.3] },
      { positions: [-3, 3], weights: [0.2, 0.8] },
      { positions: [-2, 2], weights: [0.6, 0.4] },
    ].map((f) => ({ ...f, priorWeights: [0.5, 0.5], ancestors: [0, 1], ess: 1, resampled: false }))
    const record = { frames, settings: { processNoise: 10 } } as FilterRecord
    const expected = frames.map(() => [0, 0])
    const density = (x: number, mean: number) => Math.exp(-0.5 * ((x - mean) / 10) ** 2)
    for (let i = 0; i < 2; i++)
      for (let j = 0; j < 2; j++)
        for (let h = 0; h < 2; h++) {
          const d0 = frames[0]!.positions.reduce(
            (sum, x, l) => sum + frames[0]!.weights[l]! * density(frames[1]!.positions[j]!, transitionMean(x, 1)),
            0,
          )
          const d1 = frames[1]!.positions.reduce(
            (sum, x, l) => sum + frames[1]!.weights[l]! * density(frames[2]!.positions[h]!, transitionMean(x, 2)),
            0,
          )
          const mass =
            (((frames[2]!.weights[h]! *
              frames[1]!.weights[j]! *
              density(frames[2]!.positions[h]!, transitionMean(frames[1]!.positions[j]!, 2))) /
              d1) *
              frames[0]!.weights[i]! *
              density(frames[1]!.positions[j]!, transitionMean(frames[0]!.positions[i]!, 1))) /
            d0
          expected[0]![i]! += mass
          expected[1]![j]! += mass
          expected[2]![h]! += mass
        }
    const actual = smoothWeights(record)
    actual.forEach((weights, k) => weights.forEach((w, i) => expect(w).toBeCloseTo(expected[k]![i]!, 12)))
  })
  it('uses a shared forward prefix, preserves terminal weights, and normalises earlier marginals', () => {
    const early = createRecord({ ...DEFAULT_SETTINGS, cutoff: 15, particles: 32 })
    const late = createRecord({ ...DEFAULT_SETTINGS, cutoff: 20, particles: 32 })
    expect(early.frames).toEqual(late.frames.slice(0, 16))
    expect(early.observations).toEqual(late.observations)
    expect(late.smoothed.at(-1)).toEqual(late.frames.at(-1)!.weights)
    for (const weights of late.smoothed) {
      expect(weights.every((w) => Number.isFinite(w) && w >= 0)).toBe(true)
      expect(weights.reduce((sum, w) => sum + w, 0)).toBeCloseTo(1, 11)
    }
    expect(late.smoothed[12]).not.toEqual(early.smoothed[12])
    expect(late.paths).toHaveLength(16)
    expect(late.paths.every((p) => p.length === 21 && p.every(Number.isFinite))).toBe(true)
  })
  it('demonstrates branch revision in the disclosed episode and shares terminal draws across path constructions', () => {
    const before = createRecord({ ...DEFAULT_SETTINGS, cutoff: 15 })
    const after = createRecord({ ...DEFAULT_SETTINGS, cutoff: 16 })
    const mass = (r: ReturnType<typeof createRecord>) =>
      r.frames[12]!.positions.reduce((sum, x, i) => sum + (x > 0 ? r.smoothed[12]![i]! : 0), 0)
    expect(mass(before)).toBeCloseTo(0.5022, 3)
    expect(mass(after)).toBeCloseTo(0.9083, 3)
    expect(after.frames[12]).toEqual(before.frames[12])
    const later = createRecord({ ...DEFAULT_SETTINGS, cutoff: 20 })
    expect(later.distinct).toBe(13)
    later.paths.forEach((path, draw) => {
      const traced = later.tracedPaths[draw]!
      expect(traced.at(-1)).toBe(path.at(-1))
      for (let k = 20; k > 0; k--) {
        const index = later.frames[k]!.positions.indexOf(traced[k]!)
        expect(traced[k - 1]).toBe(later.frames[k - 1]!.positions[later.frames[k]!.ancestors[index]!]!)
      }
    })
  })
  it('handles a cutoff at the initial measurement and bounds inspection to available history', () => {
    const r = createRecord({ ...DEFAULT_SETTINGS, cutoff: 0 })
    expect(r.inspect).toBe(0)
    expect(r.smoothed[0]).toEqual(r.frames[0]!.weights)
    expect(r.paths.every((p) => p.length === 1)).toBe(true)
  })
})
