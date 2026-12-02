import { createRecord, type Settings } from './model'
import { weightedMean } from '../particle-filtering/model'
import { C, figure, path, histogram, text, dot } from '../inference/figure'
import { attribute, axis, clamp, mix, node, phase, setPath } from '../inference/motion'
export function createView(settings: Settings) {
  const r = createRecord(settings),
    fr = r.frames[r.inspect]!
  let previous: ReturnType<typeof createRecord> | null = null
  const before = () => previous ?? (previous = createRecord({ ...settings, cutoff: Math.max(0, r.cutoff - 1) }))
  const filtered = histogram(fr.positions, fr.weights),
    smoothed = histogram(fr.positions, r.smoothed[r.inspect]!)
  const positiveMass = (weights: number[]) => fr.positions.reduce((sum, x, i) => sum + (x > 0 ? weights[i]! : 0), 0)
  const reference = createRecord({ ...settings, cutoff: Math.min(15, r.cutoff) })
  const referenceWeights = reference.inspect === r.inspect ? reference.smoothed[r.inspect]! : fr.weights
  const densityCeiling = Math.max(0.02, ...filtered.map((p) => p.density), ...smoothed.map((p) => p.density)) * 1.15
  const layout = (mobile: boolean) => {
    const f = figure(
      'ps',
      'Particle smoothing',
      `Two path constructions share the same terminal samples. Left: traced recorded ancestors. Right: backward samples that can reconnect stored particles. Below: filtering and smoothing at state ${r.inspect}.`,
      mobile,
    )
    return {
      f,
      top: f.plot(
        0,
        0,
        Math.max(16, r.cutoff),
        -40,
        40,
        'step k',
        mobile ? 'Backward samples' : 'Backward reconnections',
        {
          left: mobile ? 365 : 540,
          right: mobile ? 575 : 875,
          top: 100,
          bottom: mobile ? 300 : 265,
        },
      ),
      ancestry: f.plot(2, 0, Math.max(16, r.cutoff), -40, 40, 'step k', 'Recorded ancestry', {
        left: 65,
        right: mobile ? 275 : 400,
        top: 100,
        bottom: mobile ? 300 : 265,
      }),
      bottom: f.plot(
        1,
        -40,
        40,
        0,
        densityCeiling,
        'hidden state x',
        `State ${r.inspect}: later evidence changes branch probability`,
        { top: mobile ? 470 : 380, bottom: mobile ? 650 : 515 },
      ),
    }
  }
  const blend = (p: number) => {
    const travel = phase(p, 0.12, 0.9),
      front = r.cutoff * (1 - travel)
    const crossing = r.cutoff === 0 ? 0 : 1 - r.inspect / r.cutoff
    return { front, amount: phase(travel, Math.max(0, crossing - 0.08), Math.min(1, crossing + 0.12)) }
  }
  const stats = [
    { label: 'Inspected state', value: `${r.inspect}` },
    {
      label: 'Probability of a positive state: filtering / smoothing',
      value: `${(positiveMass(fr.weights) * 100).toFixed(1)}% / ${(positiveMass(r.smoothed[r.inspect]!) * 100).toFixed(1)}%`,
    },
    { label: 'Measurements available through', value: `${r.cutoff}` },
    { label: 'Distinct resampling ancestors at inspected state', value: `${r.distinct} / ${r.settings.particles}` },
    {
      label: 'Filtered / smoothed mean',
      value: `${r.filteredMeans[r.inspect]!.toFixed(2)} / ${r.smoothedMeans[r.inspect]!.toFixed(2)}`,
    },
  ]
  const oldWeights = () => (before().inspect === r.inspect ? before().smoothed[r.inspect]! : fr.weights)
  const weightsAt = (p: number) => {
    const { amount } = blend(p),
      old = oldWeights()
    return r.smoothed[r.inspect]!.map((w, i) => mix(old[i]!, w, amount))
  }
  return {
    insight: `Measurements through ${Math.min(15, r.cutoff)} → ${r.cutoff} move P(x${r.inspect} > 0) from ${(100 * positiveMass(referenceWeights)).toFixed(1)}% to ${(100 * positiveMass(r.smoothed[r.inspect]!)).toFixed(1)}%. Both path panels share terminal draws; ${r.distinct} of ${r.settings.particles} recorded ancestors survive at this state.`,
    stats,
    phase: (p: number) =>
      p < 0.12
        ? 'Extend the forward particle cloud'
        : p < 0.9
          ? `Condition backwards · step ${Math.round(blend(p).front)}`
          : 'Backward pass complete',
    statsAt(p: number) {
      return stats.map((stat) =>
        stat.label === 'Probability of a positive state: filtering / smoothing'
          ? {
              ...stat,
              value: `${(positiveMass(fr.weights) * 100).toFixed(1)}% / ${(positiveMass(weightsAt(p)) * 100).toFixed(1)}%`,
            }
          : stat.label === 'Filtered / smoothed mean'
            ? {
                ...stat,
                value: `${r.filteredMeans[r.inspect]!.toFixed(2)} / ${weightedMean(fr.positions, weightsAt(p)).toFixed(2)}`,
              }
            : stat,
      )
    },
    render(mobile: boolean) {
      const { f, top, bottom, ancestry } = layout(mobile)
      return (
        f.start +
        f.subtitle(
          mobile
            ? 'Gap: 10–15 · Same terminal draws'
            : 'Gap: steps 10–15 · Same terminal draws, different earlier histories',
        ) +
        ancestry.open +
        `<rect x="${ancestry.x(10)}" y="${ancestry.top}" width="${ancestry.x(15) - ancestry.x(10)}" height="${ancestry.bottom - ancestry.top}" fill="${C.rule}" opacity="0.5"/>` +
        r.tracedPaths
          .map((p) =>
            path(
              p.map((x, i) => [ancestry.x(i), ancestry.y(x)]),
              C.posterior,
              'opacity="0.28"',
            ),
          )
          .join('') +
        `<line x1="${ancestry.x(r.inspect)}" x2="${ancestry.x(r.inspect)}" y1="${ancestry.top}" y2="${ancestry.bottom}" stroke="${C.ink}" stroke-dasharray="3 4"/>` +
        ancestry.close +
        top.open +
        `<rect x="${top.x(10)}" y="${top.top}" width="${top.x(15) - top.x(10)}" height="${top.bottom - top.top}" fill="${C.rule}" opacity="0.5"/>` +
        `<defs><clipPath id="ps-backward-reveal"><rect data-motion="reveal" x="${top.left}" y="${top.top}" width="${top.right - top.left}" height="${top.bottom - top.top}"/></clipPath></defs>` +
        `<g clip-path="url(#ps-backward-reveal)">` +
        r.paths
          .map((p) =>
            path(
              p.map((x, i) => [top.x(i), top.y(x)]),
              C.posterior,
              'opacity="0.25"',
            ),
          )
          .join('') +
        '</g>' +
        `<g data-motion="ghost" opacity="0"></g>` +
        `<line x1="${top.x(r.inspect)}" x2="${top.x(r.inspect)}" y1="${top.top}" y2="${top.bottom}" stroke="${C.ink}" stroke-dasharray="3 4"/>` +
        `<line data-motion="front" x1="${top.x(r.cutoff)}" x2="${top.x(r.cutoff)}" y1="${top.top}" y2="${top.bottom}" stroke="${C.posterior}" opacity="0"/>` +
        r.paths
          .map((p, i) =>
            dot(
              top.x(r.cutoff),
              top.y(p.at(-1)!),
              mobile ? 3 : 2.5,
              C.posterior,
              `data-motion="backward-${i}" opacity="0"`,
            ),
          )
          .join('') +
        top.close +
        bottom.open +
        path(
          filtered.map((p) => [bottom.x(p.x), bottom.y(p.density)]),
          C.posterior,
          'stroke-dasharray="6 4" data-motion="filtered"',
        ) +
        path(
          smoothed.map((p) => [bottom.x(p.x), bottom.y(p.density)]),
          C.posterior,
          'stroke-width="3" data-motion="marginal"',
        ) +
        bottom.close +
        text(
          65,
          mobile ? 740 : 565,
          `P(x${r.inspect} > 0): ${(100 * positiveMass(fr.weights)).toFixed(1)}% filtered → ${(100 * positiveMass(r.smoothed[r.inspect]!)).toFixed(1)}% smoothed`,
          `data-motion="branch-mass" fill="${C.posterior}" font-size="${mobile ? 20 : 16}"`,
        ) +
        text(
          65,
          f.height - 12,
          mobile
            ? 'Dashed: filtering · Solid: smoothing · Same particles'
            : 'Dashed: filtering · Solid: smoothing · Earlier states use the same stored particles',
          `fill="${C.muted}" font-size="${mobile ? 16 : 12}"`,
        ) +
        f.end
      )
    },
    motion(svg: SVGSVGElement, mobile: boolean) {
      const { top, bottom } = layout(mobile),
        reveal = node(svg, 'reveal'),
        front = node(svg, 'front'),
        marginal = node(svg, 'marginal'),
        ghost = node(svg, 'ghost'),
        filteredCurve = node(svg, 'filtered'),
        branchMass = node(svg, 'branch-mass')
      const dots = r.paths.map((_, i) => node(svg, `backward-${i}`)),
        old = before()
      const oldDensity = histogram(fr.positions, oldWeights())
      const oldMaximum = Math.max(0.02, ...filtered.map((p) => p.density), ...oldDensity.map((p) => p.density)) * 1.15
      const updateAxis = axis(svg, 1, oldMaximum, densityCeiling)
      ghost.innerHTML = old.paths
        .map((p) =>
          path(
            p.map((x, i) => [top.x(i), top.y(x)]),
            C.posterior,
            'opacity="0.25"',
          ),
        )
        .join('')
      return (p: number) => {
        const { front: time } = blend(p),
          x = top.x(time),
          visibility = phase(p, 0.03, 0.12) * (1 - phase(p, 0.9, 1))
        attribute(reveal, 'x', x)
        attribute(reveal, 'width', top.right - x)
        attribute(front, 'x1', x)
        attribute(front, 'x2', x)
        attribute(front, 'opacity', visibility * 0.65)
        attribute(ghost, 'opacity', 1 - phase(p, 0, 0.28))
        r.paths.forEach((trajectory, i) => {
          const index = Math.min(Math.max(0, trajectory.length - 2), Math.floor(time)),
            fraction = clamp(time - index)
          const value = mix(trajectory[index]!, trajectory[Math.min(index + 1, trajectory.length - 1)]!, fraction)
          attribute(dots[i]!, 'cx', x)
          attribute(dots[i]!, 'cy', top.y(value))
          attribute(dots[i]!, 'opacity', visibility * 0.7)
        })
        branchMass.textContent = `P(x${r.inspect} > 0): ${(100 * positiveMass(fr.weights)).toFixed(1)}% filtered → ${(100 * positiveMass(weightsAt(p))).toFixed(1)}% smoothed`
        const maximum = updateAxis(blend(p).amount),
          y = (v: number) => bottom.bottom - (v / maximum) * (bottom.bottom - bottom.top)
        setPath(
          filteredCurve,
          filtered.map((point) => [bottom.x(point.x), y(point.density)]),
        )
        setPath(
          marginal,
          histogram(fr.positions, weightsAt(p)).map((point) => [bottom.x(point.x), y(point.density)]),
        )
      }
    },
  }
}
