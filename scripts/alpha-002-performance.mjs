import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { chromium } from '@playwright/test';

const output = process.argv[2] ?? '.cache/alpha-002/performance';
const viewport = { width: 1280, height: 720 };
const browser = await chromium.launch({ channel: process.env.PLAYWRIGHT_CHANNEL || 'chrome' });
const cases = [
  { name: 'baseline', port: 5174, locale: 'en-US' },
  { name: 'final-standard', port: 5173, locale: 'en-US' },
  { name: 'final-bastion', port: 5173, locale: 'en-US', ship: 'bastion' },
  { name: 'final-specter', port: 5173, locale: 'ru-RU', ship: 'specter' },
];

function percentile(values, fraction) {
  const sorted = [...values].sort((a, b) => a - b);
  return sorted[Math.ceil(sorted.length * fraction) - 1];
}

async function frameSample(page, expectedState) {
  const sample = await page.evaluate(() => new Promise(resolve => {
    const game = window.spaceRunner;
    const loop = game.loop;
    const original = loop.frame;
    const raf = [], cpu = [];
    let count = 0, previous = 0;
    loop.stop();
    loop.frame = now => {
      const start = performance.now();
      original(now);
      if (count++ >= 45) {
        cpu.push(performance.now() - start);
        raf.push(now - previous);
      }
      previous = now;
      if (raf.length === 240) {
        loop.stop();
        loop.frame = original;
        const renderer = game.world.renderer;
        const gl = renderer.getContext(), info = gl.getExtension('WEBGL_debug_renderer_info');
        resolve({ raf, cpu, state: game.model.state, drawCalls: renderer.info.render.calls, gpu: { ...renderer.info.memory },
          programs: renderer.info.programs.length, renderer: info ? gl.getParameter(info.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER) });
        loop.start();
      }
    };
    loop.start();
  }));
  if (sample.state !== expectedState) throw new Error(`Expected ${expectedState}, received ${sample.state}`);
  return { ...sample, fps: 1000 * sample.raf.length / sample.raf.reduce((sum, ms) => sum + ms, 0),
    rafP95: percentile(sample.raf, .95), rafP99: percentile(sample.raf, .99), cpuP95: percentile(sample.cpu, .95) };
}

async function choose(page, id) {
  await page.locator(`#hangar [data-preview=${id}]`).click();
  await page.waitForFunction(id => window.spaceRunner.world.showcase.shipId === id, id, { polling: 50 });
}

async function resources(cdp, page) {
  await cdp.send('HeapProfiler.collectGarbage');
  const { metrics } = await cdp.send('Performance.getMetrics');
  const render = await page.evaluate(() => {
    const { world, model } = window.spaceRunner;
    return { dom: document.getElementsByTagName('*').length, gpu: { ...world.renderer.info.memory },
      programs: world.renderer.info.programs.length, subscribers: model.events.subscriberCount };
  });
  return { ...render, heap: metrics.find(metric => metric.name === 'JSHeapUsedSize')?.value,
    listeners: metrics.find(metric => metric.name === 'JSEventListeners')?.value };
}

async function lifecycleMenu(cdp, page) {
  const menu = [];
  for (let cycle = 0; cycle < 7; cycle++) {
    await page.locator('#open-hangar').click();
    for (const id of ['bastion', 'specter', 'standard']) await choose(page, id);
    await page.keyboard.press('Escape');
    menu.push(await resources(cdp, page));
  }
  return menu;
}

async function lifecycleRestarts(cdp, page) {
  const restarts = [];
  for (let cycle = 0; cycle < 7; cycle++) {
    await page.locator('#pause').click();
    await page.locator('#restart-pause').click();
    restarts.push(await resources(cdp, page));
  }
  return restarts;
}

try {
  const profiles = [];
  const cycles = {};
  for (const item of cases) {
    const context = await browser.newContext({ locale: item.locale, viewport });
    try {
      const page = await context.newPage();
      await page.addInitScript(ship => {
        localStorage.setItem('space-runner.audio.v1', JSON.stringify({ master: .65, music: .35, sfx: .75, muted: true }));
        if (ship) localStorage.setItem('space-runner.fleet.v1', JSON.stringify({ reserve: 0, owned: ['standard', ship], equipped: ship }));
      }, item.ship);
      await page.goto(`http://127.0.0.1:${item.port}/?debug=integrated&seed=42&tutorial=0`);
      await page.waitForFunction(() => !!window.spaceRunner, null, { polling: 50 });
      if (item.ship) await page.waitForFunction(ship => window.spaceRunner.world.showcase.shipId === ship, item.ship, { polling: 50 });
      const cdp = await context.newCDPSession(page);
      await cdp.send('Performance.enable');
      const menu = { ...(await frameSample(page, 'MENU')), resources: await resources(cdp, page) };
      let hangar;
      if (item.name === 'final-standard') {
        await page.locator('#open-hangar').click();
        await choose(page, 'bastion');
        hangar = { ...(await frameSample(page, 'MENU')), resources: await resources(cdp, page) };
        await page.keyboard.press('Escape');
        const menuCycles = await lifecycleMenu(cdp, page);
        cycles[item.name] = { menu: menuCycles };
      }
      await page.locator('#launch').click();
      if (item.ship === 'specter') await page.keyboard.press('KeyF');
      const flight = { ...(await frameSample(page, 'PLAYING')), resources: await resources(cdp, page) };
      if (item.name === 'baseline' || item.name === 'final-standard') {
        cycles[item.name] = { ...cycles[item.name], restarts: await lifecycleRestarts(cdp, page) };
      }
      profiles.push({ name: item.name, menu, hangar, flight });
      console.log(item.name, JSON.stringify({ menu: [menu.fps, menu.rafP95], flight: [flight.fps, flight.rafP95],
        hangar: hangar ? [hangar.fps, hangar.rafP95] : undefined }));
    } finally { await context.close(); }
  }
  await mkdir(output, { recursive: true });
  await writeFile(join(output, 'performance.json'), JSON.stringify({ browser: browser.version(), viewport, profiles, cycles }, null, 2) + '\n');
} finally { await browser.close(); }
