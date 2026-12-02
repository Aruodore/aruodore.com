import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'

describe('content component resolution', () => {
  it.each([
    ['content/pieces/brownian-motion.md', '::brownian-motion'],
    ['content/pieces/ornstein-uhlenbeck.md', '::ornstein-uhlenbeck'],
    ['content/pieces/first-passage.md', '::first-passage'],
    ['content/pieces/beta-binomial-update.md', '::beta-binomial-update'],
    ['content/pieces/brownian-bridge.md', '::brownian-bridge'],
    ['content/pieces/metropolis-hastings.md', '::metropolis-hastings'],
    ['content/pieces/gibbs-sampling.md', '::gibbs-sampling'],
    ['content/pieces/hamiltonian-monte-carlo.md', '::hamiltonian-monte-carlo'],
    ['content/pieces/gaussian-process-regression.md', '::gaussian-process-regression'],
    ['content/pieces/kalman-filtering.md', '::kalman-filtering'],
    ['content/pieces/kalman-smoothing.md', '::kalman-smoothing'],
    ['content/pieces/extended-kalman-filtering.md', '::extended-kalman-filtering'],
    ['content/pieces/bayesian-optimisation.md', '::bayesian-optimisation'],
    ['content/pieces/particle-filtering.md', '::particle-filtering'],
    ['content/pieces/variational-inference.md', '::variational-inference'],
    ['content/pieces/particle-smoothing.md', '::particle-smoothing'],
  ])('%s uses a registered kebab-case MDC component', (contentPath, embed) => {
    const content = readFileSync(contentPath, 'utf8')
    const page = readFileSync('pages/pieces/[slug].vue', 'utf8')
    expect(content).toContain(embed)
    expect(page).toContain(`'${embed.slice(2)}':`)
  })

  it('maps the live sketch to its kebab-case file', () => {
    const page = readFileSync('pages/sketches/[slug].vue', 'utf8')
    expect(page).toContain("'ornstein-uhlenbeck':")
    expect(page).toContain('ornstein-uhlenbeck-sketch.vue')
  })
})
