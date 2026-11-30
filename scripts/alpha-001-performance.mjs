import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { chromium } from '@playwright/test';

const directory = process.argv[2] ?? '.cache/alpha-001/performance';
const variants = [
  { name: 'baseline-en', locale: 'en-US', dev: 5174, preview: 4174 },
  { name: 'final-en', locale: 'en-US', dev: 5173, preview: 4173 },
  { name: 'final-ru', locale: 'ru-RU', dev: 5173, preview: 4173 },
];
const viewport = { width: 1280, height: 720 };
const warmup = 60;
const frames = 360;
const browser = await chromium.launch({ channel: process.env.PLAYWRIGHT_CHANNEL || 'chrome' });

function percentile(values, fraction) {
  const sorted = [...values].sort((a, b) => a - b);
  return sorted[Math.ceil(sorted.length * fraction) - 1];
}

async function profile(variant) {
  const context = await browser.newContext({ locale: variant.locale, viewport });
  try {
    const page = await context.newPage();
    await page.goto(`http://127.0.0.1:${variant.dev}/?debug=integrated&seed=42&tutorial=0`);
    await page.waitForFunction(() => !!window.spaceRunner, null, { polling: 50 });
    await page.locator('#launch').click();
    const sample = await page.evaluate(({ warmup, frames }) => new Promise(resolve => {
      const game = window.spaceRunner;
      const renderer = game.world.renderer;
      const gl = renderer.getContext();
      const debug = gl.getExtension('WEBGL_debug_renderer_info');
      const loop = game.loop;
      const ordinaryFrame = loop.frame;
      const raf = [];
      const cpu = [];
      let count = 0;
      let previous = 0;
      loop.stop();
      loop.frame = now => {
        const start = performance.now();
        ordinaryFrame(now);
        const duration = performance.now() - start;
        if (count >= warmup) {
          raf.push(now - previous);
          cpu.push(duration);
        }
        previous = now;
        count++;
        if (raf.length === frames) {
          loop.stop();
          resolve({
            raf, cpu, renderer: debug ? gl.getParameter(debug.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER),
            state: game.model.state, hull: game.model.hull, distance: game.model.distance,
            draws: renderer.info.render.calls, gpu: renderer.info.memory, programs: renderer.info.programs.length,
          });
        }
      };
      loop.start();
    }), { warmup, frames });
    if (sample.state !== 'PLAYING') throw new Error(`${variant.name} stopped flying before the sample ended`);
    const stats = {
      fps: 1000 * sample.raf.length / sample.raf.reduce((sum, interval) => sum + interval, 0),
      rafP50: percentile(sample.raf, 0.5),
      rafP95: percentile(sample.raf, 0.95),
      rafP99: percentile(sample.raf, 0.99),
      rafMax: Math.max(...sample.raf),
      cpuP95: percentile(sample.cpu, 0.95),
    };
    return { ...sample, stats };
  } finally {
    await context.close();
  }
}

async function startup(variant) {
  const context = await browser.newContext({ locale: variant.locale, viewport });
  try {
    const page = await context.newPage();
    await page.addInitScript(() => {
      const observer = new MutationObserver(() => {
        if (document.getElementById('game')?.dataset.state !== 'MENU') return;
        performance.mark('alpha-menu-ready');
        observer.disconnect();
      });
      observer.observe(document, { attributes: true, attributeFilter: ['data-state'], subtree: true });
    });
    await page.goto(`http://127.0.0.1:${variant.preview}/?seed=42&tutorial=0`);
    await page.locator('#launch').waitFor();
    const timings = await page.evaluate(async () => {
      await document.fonts.ready;
      const menuMs = performance.getEntriesByName('alpha-menu-ready')[0].startTime;
      const assets = performance.getEntriesByType('resource').filter(({ name }) => /\.(?:js|css|ttf)$/.test(name))
        .map(({ name, transferSize, decodedBodySize }) => ({ name: new URL(name).pathname, transferSize, decodedBodySize }));
      return { menuMs, language: document.documentElement.lang, assets };
    });
    const cdp = await context.newCDPSession(page);
    await cdp.send('DOM.enable');
    await cdp.send('CSS.enable');
    const { root } = await cdp.send('DOM.getDocument');
    const fontsFor = async selector => {
      const { nodeId } = await cdp.send('DOM.querySelector', { nodeId: root.nodeId, selector });
      return (await cdp.send('CSS.getPlatformFontsForNode', { nodeId })).fonts;
    };
    return { ...timings, titleFonts: await fontsFor('#menu-title > span'), launchFonts: await fontsFor('#launch') };
  } finally {
    await context.close();
  }
}

try {
  const profiles = [];
  const startups = [];
  for (const { name, ...variant } of variants) {
    const result = await profile({ name, ...variant });
    profiles.push({ name, ...result });
    console.log(name, JSON.stringify(result.stats));
  }
  for (let iteration = 0; iteration < 3; iteration++) {
    for (const { name, ...variant } of variants) {
      startups.push({ name, ...await startup(variant) });
    }
  }
  await mkdir(directory, { recursive: true });
  await writeFile(join(directory, 'performance.json'), JSON.stringify({
    browser: browser.version(), viewport, warmup, frames, profiles, startups,
  }, null, 2) + '\n');
} finally {
  await browser.close();
}
