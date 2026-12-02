/* global InferencePreview, document, setTimeout */
import { build } from 'esbuild'
import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { spawnSync } from 'node:child_process'
import { chromium } from '@playwright/test'

const pieces = [
  {
    slug: 'bayesian-optimisation',
    title: 'Bayesian Optimisation',
    subtitle: 'Choosing the next observation.',
    key: 'iterations',
    first: 5,
    last: 8,
    duration: 2200,
  },
  {
    slug: 'particle-filtering',
    title: 'Particle Filtering',
    subtitle: 'Weights, resampling, and missing modes.',
    key: 'inspect',
    first: 8,
    last: 10,
    duration: 2400,
  },
  {
    slug: 'variational-inference',
    title: 'Variational Inference',
    subtitle: 'Fitting a posterior and losing its shape.',
    key: 'iteration',
    first: 0,
    last: 6,
    duration: 1100,
  },
  {
    slug: 'particle-smoothing',
    title: 'Particle Smoothing',
    subtitle: 'Later evidence and earlier paths.',
    key: 'cutoff',
    first: 15,
    last: 20,
    duration: 2600,
  },
]
const browser = await chromium.launch({ headless: true })
try {
  for (const piece of pieces.filter((p) => !process.argv[2] || p.slug === process.argv[2])) {
    const directory = `public/pieces/${piece.slug}`
    mkdirSync(directory, { recursive: true })
    const bundle = await build({
      stdin: {
        contents: `export { DEFAULT_SETTINGS } from './pieces/${piece.slug}/model'; export { createView } from './pieces/${piece.slug}/figure'; export { mountPlayback } from './pieces/inference/playback';`,
        resolveDir: process.cwd(),
        loader: 'ts',
      },
      bundle: true,
      write: false,
      format: 'iife',
      globalName: 'InferencePreview',
    })
    const page = await browser.newPage({ viewport: { width: 1200, height: 630 }, deviceScaleFactor: 1 })
    await page.addScriptTag({ content: bundle.outputFiles[0].text })
    const { desktop, mobile } = await page.evaluate(() => {
      const view = InferencePreview.createView(InferencePreview.DEFAULT_SETTINGS)
      return { desktop: view.render(false), mobile: view.render(true) }
    })
    writeFileSync(`${directory}/preview.svg`, desktop)
    writeFileSync(`${directory}/preview-mobile.svg`, mobile)
    await page.setContent(
      `<html><body style="margin:0;background:#FAFAF7;color:#1A1A1A"><main style="padding:30px 48px;font-family:Georgia,serif"><div style="font:16px system-ui;color:#6B6B66">ARUODORE · PROBABILITY AND INFERENCE</div><h1 style="font-size:42px;font-weight:400;margin:14px 0 6px">${piece.title}</h1><p style="font-size:23px;margin:0">${piece.subtitle}</p><div style="width:630px;margin:0 auto">${desktop}</div></main></body></html>`,
    )
    await page.screenshot({ path: `${directory}/social-card.png` })
    await page.close()
    const temporary = mkdtempSync(join(tmpdir(), `${piece.slug}-video-`))
    const context = await browser.newContext({
      viewport: { width: 900, height: 600 },
      recordVideo: { dir: temporary, size: { width: 900, height: 600 } },
    })
    const clip = await context.newPage()
    const errors = []
    clip.on('pageerror', (e) => errors.push(e.message))
    await clip.setContent('<body style="margin:0"><div id="figure"></div></body>')
    await clip.addScriptTag({ content: bundle.outputFiles[0].text })
    await clip.evaluate(async ({ key, first, last, duration }) => {
      const settings = { ...InferencePreview.DEFAULT_SETTINGS, [key]: first }
      const host = document.getElementById('figure')
      let view = InferencePreview.createView(settings)
      await Promise.race([
        new Promise((resolve) => {
          const handle = InferencePreview.mountPlayback(host, {
            plot: host,
            duration,
            onSize: () => {},
            onRunning: (active) => {
              if (!active) resolve()
            },
            onTick() {
              if (settings[key] >= last) return false
              settings[key] += 1
              view = InferencePreview.createView(settings)
              handle.draw(view.render(false), (svg) => view.motion(svg, false))
              return true
            },
          })
          handle.draw(view.render(false))
          const height = host.querySelector('svg').viewBox.baseVal.height
          host.style.width = `${Math.min(900, (900 * 600) / height)}px`
          host.style.margin = '0 auto'
          handle.play()
        }),
        new Promise((_, reject) => setTimeout(() => reject(new Error('Preview playback timed out')), 30000)),
      ])
      await new Promise((resolve) => setTimeout(resolve, 250))
      await host.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 180, fill: 'forwards' }).finished
      host.innerHTML = InferencePreview.createView({ ...InferencePreview.DEFAULT_SETTINGS, [key]: first }).render(false)
      await host.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 180, fill: 'forwards' }).finished
    }, piece)
    await clip.waitForTimeout(100)
    const video = clip.video()
    await context.close()
    if (errors.length) throw new Error(errors.join('\n'))
    const result = spawnSync(
      'ffmpeg',
      [
        '-y',
        '-loglevel',
        'error',
        '-i',
        await video.path(),
        '-an',
        '-c:v',
        'libvpx-vp9',
        '-deadline',
        'realtime',
        '-cpu-used',
        '8',
        '-r',
        '25',
        '-crf',
        '38',
        '-b:v',
        '0',
        '-pix_fmt',
        'yuv420p',
        `${directory}/preview.webm`,
      ],
      { stdio: 'inherit' },
    )
    if (result.status !== 0) throw new Error(`Video encoding failed for ${piece.slug}`)
    console.log(`Generated SVG, social card, and video for ${piece.slug}`)
  }
} finally {
  await browser.close()
}
