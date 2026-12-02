import { createSeededRandom } from '../gaussian-process-regression/model'
import {
  createRecord as filterRecord,
  DEFAULT_SETTINGS as FILTER_DEFAULTS,
  normaliseLogWeights,
  transitionMean,
  weightedMean,
  type Record as FilterRecord,
} from '../particle-filtering/model'
export interface Settings {
  inspect: number
  cutoff: number
  particles: number
  seed: number
}
export const DEFAULT_SETTINGS: Settings = { inspect: 12, cutoff: 16, particles: 80, seed: 20261082 }
/* FFBSm: sum over all forward particles instead of retaining only their
 * recorded resampling ancestry. Log normalisation protects narrow transitions. */
export function smoothWeights(record: FilterRecord): number[][] {
  const { frames, settings } = record
  const result = frames.map((f) => f.weights.slice())
  for (let k = frames.length - 2; k >= 0; k--) {
    const current = frames[k]!,
      next = frames[k + 1]!
    const weights = Array<number>(current.positions.length).fill(0)
    for (let j = 0; j < next.positions.length; j++) {
      if (result[k + 1]![j] === 0) continue
      const backward = normaliseLogWeights(
        current.positions.map(
          (x, i) =>
            Math.log(current.weights[i]!) -
            0.5 * ((next.positions[j]! - transitionMean(x, k + 1)) / settings.processNoise) ** 2,
        ),
      )
      for (let i = 0; i < weights.length; i++) weights[i]! += result[k + 1]![j]! * backward[i]!
    }
    const total = weights.reduce((sum, w) => sum + w, 0)
    result[k] = weights.map((w) => w / total)
  }
  return result
}
const drawIndex = (weights: number[], u: number) => {
  let total = 0
  for (let i = 0; i < weights.length; i++) {
    total += weights[i]!
    if (u < total) return i
  }
  return weights.length - 1
}
export function createRecord(settings: Settings = DEFAULT_SETTINGS) {
  const cutoff = Math.max(0, Math.min(30, Math.round(settings.cutoff)))
  const record = filterRecord(
    { ...FILTER_DEFAULTS, particles: Math.min(160, settings.particles), seed: settings.seed },
    cutoff,
    true,
  )
  const smoothed = smoothWeights(record)
  const inspect = Math.max(0, Math.min(cutoff, Math.round(settings.inspect)))
  const final = record.frames.at(-1)!
  const lineages = final.positions.map((_, i) => {
    const path = [i]
    for (let k = cutoff; k > 0; k--) path.unshift(record.frames[k]!.ancestors[path[0]!]!)
    return path
  })
  const distinct = new Set(lineages.map((p) => p[inspect])).size
  const random = createSeededRandom(settings.seed ^ 5303)
  const tracedPaths: number[][] = []
  const paths = Array.from({ length: 16 }, () => {
    const terminal = drawIndex(final.weights, random())
    tracedPaths.push(lineages[terminal]!.map((index, k) => record.frames[k]!.positions[index]!))
    const indices = [terminal]
    for (let k = cutoff - 1; k >= 0; k--) {
      const current = record.frames[k]!,
        next = record.frames[k + 1]!.positions[indices[0]!]!
      const backward = normaliseLogWeights(
        current.positions.map(
          (x, i) =>
            Math.log(current.weights[i]!) -
            0.5 * ((next - transitionMean(x, k + 1)) / record.settings.processNoise) ** 2,
        ),
      )
      indices.unshift(drawIndex(backward, random()))
    }
    return indices.map((i, k) => record.frames[k]!.positions[i]!)
  })
  return {
    ...record,
    smoothed,
    inspect,
    cutoff,
    distinct,
    paths,
    tracedPaths,
    filteredMeans: record.frames.map((f) => weightedMean(f.positions, f.weights)),
    smoothedMeans: record.frames.map((f, k) => weightedMean(f.positions, smoothed[k]!)),
  }
}
