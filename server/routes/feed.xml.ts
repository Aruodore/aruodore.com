const entries = [
  {
    title: 'Particle Smoothing: Later Evidence and Earlier Paths',
    url: 'https://aruodore.com/pieces/particle-smoothing',
    date: '2026-12-01T00:00:00Z',
    summary:
      'Later observations revise a nonlinear hidden trajectory across a sensor gap, while a backward particle calculation exposes the histories lost through resampling.',
  },
  {
    title: 'Variational Inference: Fitting a Posterior and Losing Its Shape',
    url: 'https://aruodore.com/pieces/variational-inference',
    date: '2026-11-24T00:00:00Z',
    summary:
      'An independent Gaussian approximation is fitted to a correlated posterior, separating optimisation progress from uncertainty that the chosen family cannot represent.',
  },
  {
    title: 'Particle Filtering: Weights, Resampling, and Missing Modes',
    url: 'https://aruodore.com/pieces/particle-filtering',
    date: '2026-11-17T00:00:00Z',
    summary:
      'A cloud of weighted particles follows a nonlinear hidden state, making sensor ambiguity, effective sample size, and resampling visible.',
  },
  {
    title: 'Bayesian Optimisation: Choosing the Next Observation',
    url: 'https://aruodore.com/pieces/bayesian-optimisation',
    date: '2026-11-10T00:00:00Z',
    summary:
      'A Gaussian process posterior becomes a decision about where to evaluate next, exposing the tradeoff between a promising prediction and an uncertain region.',
  },
  {
    title: 'Extended Kalman Filtering: A Tangent to a Nonlinear Sensor',
    url: 'https://aruodore.com/pieces/extended-kalman-filtering',
    date: '2026-11-03T00:00:00Z',
    summary:
      'A pendulum swings beyond the small-angle regime: local linearisation tracks its hidden angle, while a tangent to the sensor reveals where Gaussian updates lose information.',
  },
  {
    title: 'Kalman Smoothing: Revising the Past with Later Measurements',
    url: 'https://aruodore.com/pieces/kalman-smoothing',
    date: '2026-10-27T00:00:00Z',
    summary:
      'Later measurements revise earlier state estimates: a backward pass through a Kalman filter recovers a hidden trajectory and narrows its uncertainty across a measurement gap.',
  },
  {
    title: 'Kalman Filtering: Prediction, Correction, and Occlusion',
    url: 'https://aruodore.com/pieces/kalman-filtering',
    date: '2026-10-25T00:00:00Z',
    summary:
      'A Kalman filter alternates prediction with Gaussian conditioning on noisy measurements: its belief about a hidden object widens behind an occluder and tightens when measurements resume.',
  },
  {
    title: 'Gaussian Process Regression: A Posterior Over Functions',
    url: 'https://aruodore.com/pieces/gaussian-process-regression',
    date: '2026-10-20T00:00:00Z',
    summary:
      'Noisy observations condition a Gaussian process prior over functions: the posterior band tightens near data and relaxes between them.',
  },
  {
    title: 'The Bootstrap: Resampling, Sampling Distributions, and Uncertainty',
    url: 'https://aruodore.com/pieces/bootstrap',
    date: '2026-09-29T00:00:00Z',
    summary:
      'Resampling one observed dataset with replacement builds an empirical sampling distribution, one bootstrap replicate at a time.',
  },
  {
    title: 'Hamiltonian Monte Carlo: Momentum, Geometry, and Long-Distance Proposals',
    url: 'https://aruodore.com/pieces/hamiltonian-monte-carlo',
    date: '2026-09-20T00:00:00Z',
    summary:
      'Hamiltonian dynamics turns gradients into long proposals that travel along a narrow Gaussian ridge without random-walk diffusion.',
  },
  {
    title: 'Gibbs Sampling: Conditional Draws, Correlation, and Slow Mixing',
    url: 'https://aruodore.com/pieces/gibbs-sampling',
    date: '2026-09-13T00:00:00Z',
    summary:
      'A Gibbs chain moves one coordinate at a time through a correlated Gaussian, showing why exact conditional draws can still mix slowly.',
  },
  {
    title: 'Metropolis-Hastings: Acceptance, Autocorrelation, and the Cost of a Step Size',
    url: 'https://aruodore.com/pieces/metropolis-hastings',
    date: '2026-09-05T00:00:00Z',
    summary:
      'A random-walk chain fills in a bimodal density it is never given in normalised form, and the proposal width decides how quickly.',
  },
  {
    title: 'Brownian Bridge: Gaussian Conditioning and Pinned Paths',
    url: 'https://aruodore.com/pieces/brownian-bridge',
    date: '2026-08-29T00:00:00Z',
    summary:
      'The same Brownian innovations become paths pinned to a chosen endpoint, making Gaussian conditioning visible.',
  },
  {
    title: 'Beta-Binomial Update: Conjugacy and Sequential Bayesian Inference',
    url: 'https://aruodore.com/pieces/beta-binomial-update',
    date: '2026-08-17T00:00:00Z',
    summary:
      'A beta prior meets Bernoulli trials one at a time, and the posterior responds to a probability it is never told.',
  },
  {
    title: 'First Passage of Brownian Motion: Hitting Times and the Reflection Principle',
    url: 'https://aruodore.com/pieces/first-passage',
    date: '2026-08-10T00:00:00Z',
    summary:
      'Brownian paths stop at an absorbing boundary, revealing the heavy-tailed distribution of their first hitting times.',
  },
  {
    title: 'Ornstein–Uhlenbeck Process: Mean Reversion and the Stationary Distribution',
    url: 'https://aruodore.com/pieces/ornstein-uhlenbeck',
    date: '2026-08-01T00:00:00Z',
    summary:
      'An interactive explanation of mean reversion, exact transition sampling, and the stationary Gaussian distribution.',
  },
  {
    title: 'Brownian Motion Simulation: Paths, Variance, and the Heat Equation',
    url: 'https://aruodore.com/pieces/brownian-motion',
    date: '2026-05-23T00:00:00Z',
    summary:
      'An interactive explanation connecting Brownian paths, ensemble distributions, diffusive scaling, and the heat equation.',
  },
]

function escapeXml(value: string) {
  return value.replace(
    /[<>&'"]/g,
    (char) => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', "'": '&apos;', '"': '&quot;' })[char]!,
  )
}

export default defineEventHandler((event) => {
  setHeader(event, 'content-type', 'application/atom+xml; charset=utf-8')
  const body = entries
    .map(
      (entry) =>
        `<entry><title>${escapeXml(entry.title)}</title><id>${entry.url}</id><link href="${entry.url}"/><updated>${entry.date}</updated><summary>${escapeXml(entry.summary)}</summary></entry>`,
    )
    .join('')
  return `<?xml version="1.0" encoding="utf-8"?><feed xmlns="http://www.w3.org/2005/Atom"><title>Aruodore</title><id>https://aruodore.com/</id><link href="https://aruodore.com/feed.xml" rel="self"/><link href="https://aruodore.com/"/><updated>2026-12-01T00:00:00Z</updated><author><name>Lucas Aruodore Adomi</name></author>${body}</feed>`
})
