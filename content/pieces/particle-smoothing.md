---
title: Particle Smoothing
slug: particle-smoothing
published: 2026-12-01
modified: 2026-12-01
version: 1.0.0
author: Lucas Aruodore Adomi
canonical_url: https://aruodore.com/pieces/particle-smoothing
license_url: https://creativecommons.org/licenses/by/4.0/
citation_title: 'Particle Smoothing: Later Evidence and Earlier Paths'
summary: 'Later observations revise a nonlinear hidden trajectory across a sensor gap, while a backward particle calculation exposes the histories lost through resampling.'
learning_objectives:
  - 'Distinguish filtering particles from a smoothing distribution over their earlier states.'
  - 'Read backward smoothing weights as transition compatibility times filtering probability.'
  - 'Explain why tracing resampling ancestors can leave few distinct histories.'
  - 'Recognise that a smoother cannot recover state support absent from the stored forward clouds.'
limitations:
  - 'The smoother operates on a finite collection of forward particles.'
  - 'Its all-pairs backward calculation has quadratic cost in particle count.'
  - 'Backward paths are approximate posterior samples, not exact draws from the continuous-state model.'
math_topics: ['Particle smoothing', 'sequential Monte Carlo', 'backward simulation', 'path degeneracy']
techniques: [SVG, seeded simulation, small dense matrix algebra]
references:
  - kind: 'paper'
    author: 'Godsill, S. J., Doucet, A. and West, M.'
    title: 'Monte Carlo smoothing for nonlinear time series'
    year: 2004
    venue: 'Journal of the American Statistical Association'
    volume: '99'
    issue: '465'
    pages: '156-168'
    doi: '10.1198/016214504000000151'
    url: 'https://doi.org/10.1198/016214504000000151'
  - kind: 'book'
    author: 'Särkkä, S. and Svensson, L.'
    title: 'Bayesian Filtering and Smoothing'
    year: 2023
    venue: 'Cambridge University Press'
    locator: 'Second edition, Chapter 15'
    url: 'https://users.aalto.fi/~ssarkka/pub/bfs_book_2023_online.pdf'
preview_image: /pieces/particle-smoothing/preview.svg
preview_video: /pieces/particle-smoothing/preview.webm
social_image: /pieces/particle-smoothing/social-card.png
source_url: https://github.com/Aruodore/aruodore.com
source_file_url: https://github.com/Aruodore/aruodore.com/blob/main/pieces/particle-smoothing/model.ts
downloads:
  - label: Particle Smoothing figure
    url: /pieces/particle-smoothing/preview.svg
    format: SVG
    description: Static figure generated with the interactive model
---

::particle-smoothing
::

## What is this?

A sensor goes quiet from steps 10 through 15. In the opening example, the probability that the hidden state at step 12 was positive is about 50% before readings resume. The measurement at step 16 moves it to about 91%. A later reading has changed which earlier branch is plausible.

The lower panel compares the filtering density at the inspected step with its smoothing density given the readings available through the cutoff. Its positive-state probability is printed on the figure. Use **Before readings resume** and **First new reading** to compare cutoffs 15 and 16 while holding the stored forward particle cloud at step 12 fixed.

The two upper panels ask a second question: which earlier histories can be reconstructed? Both start from the same sixteen terminal particle draws. The left panel follows their recorded resampling parents. The right panel samples earlier states using transition compatibility with all particles in each stored filtering cloud. It can reconnect histories that the forward resampling links no longer contain.

Select **Compare histories at step 20** to see the genealogy narrow: in this example the 80 particles at step 20 trace back to only 13 distinct ancestors at step 12. The backward sampler has additional compatible histories to draw from. It still cannot recover a state that was absent from the stored cloud. **New noise sample** explores other generated episodes; the large branch shift is a property of the selected example, not a guarantee for every reading.

## What is the math?

The forward pass uses the [particle filtering model](/pieces/particle-filtering): nonlinear growth with Gaussian process noise, a squared-state sensor with Gaussian measurement noise, and systematic resampling when effective sample size falls below half the particle count. Measurements at steps 10 through 15 are omitted; their sensor updates are skipped.

At step $k$, filtering particles $x_k^{(i)}$ have weights $w_k^{(i)}$ approximating $p(x_k\mid z_{0:k})$. Given a particular next state, its earlier state has density proportional to the filtering density times the transition density,

$$
\begin{aligned}
&p(x_k\mid x_{k+1},z_{0:k})\\
&\quad\propto p(x_k\mid z_{0:k})f(x_{k+1}\mid x_k).
\end{aligned}
$$

The Markov property means later measurements add no information about $x_k$ once $x_{k+1}$ and the earlier observations are fixed. For a next particle $x_{k+1}^{(j)}$, the discrete backward probabilities are therefore

$$
b_k(i\mid j)=
\frac{w_k^{(i)}f(x_{k+1}^{(j)}\mid x_k^{(i)})}
{\sum_\ell w_k^{(\ell)}f(x_{k+1}^{(j)}\mid x_k^{(\ell)})}.
$$

Here $f$ is Gaussian around the nonlinear transition mean, with process variance $3^2$. An earlier particle receives backward weight only if it had filtering weight and its transition could plausibly have produced the selected next state.

For a cutoff $T$, initialise the smoothing weights with $s_T^{(i)}=w_T^{(i)}$. Working backwards gives

$$
s_k^{(i)}=\sum_j s_{k+1}^{(j)}b_k(i\mid j).
$$

This forward-filtering backward-smoothing calculation sums over all pairs of adjacent particle clouds. It produces the solid marginal density in the lower panel. At the cutoff itself, filtering and smoothing agree because there are no later measurements to add.

The paths use the related backward-simulation construction: draw a terminal index from $w_T$, then repeatedly draw an earlier index from $b_k(\cdot\mid j)$ conditional on the next index already selected (Godsill et al. 2004; Särkkä and Svensson 2023). These draws use the same backward probabilities as the marginal recursion, rather than the parent links recorded during forward resampling.

## Why is it interesting?

The [Kalman smoother](/pieces/kalman-smoothing) carries later evidence backwards through Gaussian means and covariances. Here the distribution can have several separated peaks. A later reading can move probability from one earlier branch to another, and the resulting mean can fall between regions containing most of the mass. The lower density plot is therefore as important as the trajectories above it.

Nonlinear smoothing also changes the uncertainty story. In a fixed linear Gaussian model, later conditioning cannot increase the covariance. For a general nonlinear posterior, a particular new observation can reveal an alternative explanation and increase the conditional variance. Smoothing is additional conditioning, rather than a promise that every interval or realised error must shrink.

Resampling makes retrospective inference harder in a way that a current-state view can hide. The filter may have many distinct current positions because process noise separates copied particles. Their earlier histories still share parents. With enough resampling, tracing those parents backwards produces the same old states repeatedly, even when the current cloud looks broad.

Backward simulation uses stored filtering clouds to avoid being limited to those recorded links. A particle at step 12 can be paired with a different particle at step 13 if the transition model supports that pairing. This can restore diversity among trajectories assembled from the stored clouds. It cannot invent an earlier location that the forward filter never represented. Increase the particle count and compare both the density change and the number of surviving recorded ancestors.

## How was it built?

The forward record reuses the particle filter with process standard deviation 3, sensor standard deviation 2, and a resampling threshold of $N/2$. Separate seeded streams preserve the observations when the particle count changes. Every sensor disturbance is generated before the gap is applied, so removing a reading does not shift the noise sequence at later steps. No reading after the cutoff enters either inference pass.

The marginal backward recursion evaluates every adjacent particle pair. Its cost is $O(TN^2)$, so this figure limits the population to 160 particles. Backward probabilities are normalised on the log scale. Sixteen paths are sampled using a separate seeded stream, while the lower histograms use the full smoothing weights rather than those sixteen paths.

The opening episode uses seed 20261082, selected to make a change in branch probability visible. The two path constructions share each terminal particle draw, allowing their earlier histories to be compared without changing the endpoint.

The ancestor count follows the actual recorded resampling links from all particles at the cutoff to the inspected step. It measures distinct genealogy, not independent posterior information. The path panels show recorded ancestry and backward samples on matching state and time scales. Neither construction uses the hidden truth. Each new cutoff launches a visible backward pass. A front moves from the end of the available record towards earlier states, revealing the sampled paths from right to left. When it reaches the inspected state, the marginal transitions to its newly computed smoothing weights. Intermediate frames illustrate the transition between completed calculations rather than new observations. **Add next reading** extends the cutoff by one step and pauses; continuous playback advances to the end of the record, while the inspection control selects an earlier state. The figure pauses off-screen and in hidden tabs, and reduced motion retains its static fallback until explicitly started.

## Questions to try

1. Inspect step 12 and move the cutoff from 15 to 16, then onwards. Which earlier possibilities gain or lose probability when readings resume?
2. Set the inspected step equal to the cutoff. Why do the two marginal densities agree?
3. Inspect an early state while advancing the cutoff. How does the number of distinct recorded ancestors change?
4. Open Model settings and compare 32 and 160 particles on several noise samples. Does reconnecting histories guarantee that every plausible state was represented?

## Assumptions and limitations

The dynamics and noise parameters are known, with a fixed missing-observation interval and no data-association problem. The backward calculation and its sampled paths approximate the continuous-state posterior using finite forward particle clouds. A lost mode can remain absent even if backward computation is exact for those clouds. Histograms add binning error and the plot can clip tails. The reported means need not be typical states when the marginal is multimodal. Stored forward clouds require $O(TN)$ memory, and the all-pairs marginal recursion becomes expensive as the particle count grows. More efficient smoothing algorithms exist, but they introduce different computational and Monte Carlo tradeoffs.
