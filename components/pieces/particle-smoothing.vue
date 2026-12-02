<script setup lang="ts">
import InferenceFigure from './inference-figure.vue'
import { DEFAULT_SETTINGS, type Settings } from '~/pieces/particle-smoothing/model'
import { createView } from '~/pieces/particle-smoothing/figure'
import type { Definition } from '~/pieces/inference/types'
const definition: Definition = {
  slug: 'particle-smoothing',
  title: 'Particle Smoothing',
  alt: 'Left: paths traced through recorded resampling ancestors. Right: backward-sampled paths with the same terminal draws. The gap omits readings at steps 10 through 15. Dashed filtering and solid smoothing densities compare the same earlier state.',
  defaults: { ...DEFAULT_SETTINGS },
  duration: 2600,
  presets: [
    { label: 'Before readings resume', settings: { cutoff: 15, inspect: 12, particles: 80, seed: 20261082 } },
    { label: 'First new reading', settings: { cutoff: 16, inspect: 12 } },
    { label: 'Compare histories at step 20', settings: { cutoff: 20, inspect: 12 } },
  ],
  stepLabel: 'Add next reading',
  playKey: 'cutoff',
  controls: [
    { key: 'cutoff', label: 'Measurements available through', min: 0, max: 30, step: 1 },
    { key: 'inspect', label: 'Inspect state', min: 0, max: 30, step: 1 },
    { key: 'particles', advanced: true, label: 'Particle count', min: 32, max: 160, step: 16 },
  ],
  compute: (settings) => createView(settings as unknown as Settings),
}
</script>
<template><inference-figure :definition="definition" /></template>
