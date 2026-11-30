import assert from 'node:assert/strict';
import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { chromium } from '@playwright/test';

const [variant = 'final', port = '5173', target = '920', output = '.cache/alpha-003/native'] = process.argv.slice(2);
const isBaseline = variant === 'baseline';
const seconds = Number(target);
const clips = [12, 38, 181, 236, 361, 430, 610, 910].filter(time => time < seconds);
await mkdir(output, { recursive: true });
const browser = await chromium.launch({ channel: process.env.PLAYWRIGHT_CHANNEL || 'chrome' });
try {
  const context = await browser.newContext({ viewport: { width: 1280, height: 720 }, locale: 'en-US' });
  await context.addInitScript(() => {
    const Native = window.AudioContext;
    window.alphaAudio = { contexts: 0, looping: 0 };
    window.AudioContext = class extends Native {
      constructor(options) {
        super(options);
        window.alphaAudio.contexts++;
        const create = this.createBufferSource.bind(this);
        this.createBufferSource = () => {
          const source = create();
          const start = source.start.bind(source);
          source.start = (...args) => { if (source.loop) window.alphaAudio.looping++; start(...args); };
          return source;
        };
      }
    };
  });
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.goto(`http://127.0.0.1:${port}/?debug=integrated&seed=42&tutorial=0`, { waitUntil: 'commit', timeout: 90_000 });
  await page.waitForFunction(() => !!window.spaceRunner, null, { polling: 100, timeout: 90_000 });
  const cdp = await context.newCDPSession(page);
  await cdp.send('Performance.enable');
  await page.evaluate(() => {
    const g = window.spaceRunner, model = g.model;
    const stage = () => model.sector ?? (model.elapsed >= 360 ? 3 : model.elapsed >= 180 ? 2 : 1);
    Object.defineProperty(g.input, 'axis', { configurable: true, get() {
      const witness = model.field.certificate;
      let tick = witness ? Math.round((model.elapsed - witness.context.elapsed) * 120) : 0;
      for (const control of witness?.controls ?? []) {
        if (tick < control.ticks) return control.input;
        tick -= control.ticks;
      }
      return { x: 0, y: 0 };
    } });
    const bands = Array.from({ length: 3 }, () => ({ frames: [], cpu: [], projected: [], pacing: { regular: 0, rising: 0, high: 0, recovery: 0 } }));
    const timeline = [];
    const original = g.loop.frame;
    let previous = 0, frames = 0, publication;
    function projected() {
      const view = g.world.camera.matrixWorldInverse.elements;
      const lens = g.world.camera.projectionMatrix.elements;
      let threats = 0, rocks = 0, metal = 0, mine = 0, station = 0;
      const visibleMine = g.world.collisionDebug.root.getObjectByName('integrated-adaptive-mine').visible;
      for (const hazard of model.field.slots) {
        if (!hazard.active || hazard.z > 0 || hazard.z < -85 || (hazard.kind === 9 && !visibleMine)) continue;
        const { x, y, z } = hazard;
        const vx = view[0] * x + view[4] * y + view[8] * z + view[12];
        const vy = view[1] * x + view[5] * y + view[9] * z + view[13];
        const depth = -(view[2] * x + view[6] * y + view[10] * z + view[14]);
        if (depth < .1 || Math.abs(vx * lens[0] / depth) > 1 || Math.abs(vy * lens[5] / depth) > 1
          || hazard.radius * Math.abs(lens[5]) / depth * innerHeight / 2 < 3) continue;
        threats++;
        if (hazard.kind === 9) mine++;
        else if (hazard.kind >= 4) station++;
        else if (hazard.kind === 2) metal++;
        else rocks++;
      }
      return [model.elapsed, threats, rocks, metal, mine, station];
    }
    g.loop.stop();
    g.loop.frame = now => {
      const start = performance.now();
      original(now);
      if (model.state === 'PLAYING') {
        const row = bands[stage() - 1];
        if (previous > 0) row.frames.push(now - previous);
        row.cpu.push(performance.now() - start);
        const pacing = g.audio.pressure.current;
        row.pacing[pacing]++;
        if (frames++ % 12 === 0) row.projected.push(projected());
        const entry = model.field.lastOutcome;
        if (entry && entry !== publication) {
          publication = entry;
          timeline.push([model.elapsed, model.distance, stage(), entry.section.pacing, entry.section.encounter ?? entry.section.family,
            entry.status, entry.transaction?.hazards.length ?? 0, model.field.fault ?? null]);
        }
      }
      previous = model.state === 'PLAYING' ? now : 0;
    };
    g.loop.start();
    window.alphaNative = { bands, timeline };
  });
  const wallStart = performance.now();
  await page.locator('#launch').click();
  const samples = [];
  const snapshot = async requested => {
    await cdp.send('HeapProfiler.collectGarbage');
    const { metrics } = await cdp.send('Performance.getMetrics');
    const state = await page.evaluate(() => {
      const game = window.spaceRunner, { model, world, audio } = game;
      return { elapsed: model.elapsed, state: model.state, sector: model.sector, hull: model.hull, distance: model.distance,
        hits: model.hitSerial, shards: model.fragments.count, committed: model.field.committed, omitted: model.field.omitted, fault: model.field.fault,
        active: model.field.slots.filter(slot => slot.active).length, allocatedSlots: model.field.slots.length,
        ledger: model.field.ledger.snapshot().length, eventSubscribers: model.events.subscriberCount,
        geometries: world.renderer.info.memory.geometries, textures: world.renderer.info.memory.textures, programs: world.renderer.info.programs.length,
        draws: world.renderer.info.render.calls, audio: { ...window.alphaAudio, state: audio.status, pressure: audio.pressure.current,
          temporaryVoices: audio.graph?.voices.size }, label: document.querySelector('#phase-label').textContent };
    });
    const result = { requested, ...state, wall: (performance.now() - wallStart) / 1000,
      heap: metrics.find(x => x.name === 'JSHeapUsedSize')?.value, listeners: metrics.find(x => x.name === 'JSEventListeners')?.value,
      nodes: metrics.find(x => x.name === 'Nodes')?.value };
    samples.push(result);
    console.log(JSON.stringify(result));
    return result;
  };
  for (const time of [...clips, seconds]) {
    await page.waitForFunction(target => {
      const m = window.spaceRunner.model;
      return m.elapsed >= target || m.state === 'GAME_OVER' || !!m.field.fault;
    }, time, { polling: 250, timeout: (seconds + 120) * 1000 });
    const status = await snapshot(time);
    assert.equal(status.state, 'PLAYING', JSON.stringify(status));
    assert.equal(status.fault, undefined);
    await page.screenshot({ path: join(output, `${variant}-${time}s.png`), animations: 'disabled' });
    await writeFile(join(output, `${variant}-checkpoint.json`), JSON.stringify({ browser: browser.version(), samples, errors }, null, 2));
  }
  const result = await page.evaluate(() => window.alphaNative);
  const last = samples.at(-1);
  assert.equal(last.hull, 3);
  assert.equal(last.hits, 0);
  let after;
  if (!isBaseline) {
    assert.equal(last.sector, 3);
    assert.equal(last.audio.contexts, 1);
    await page.locator('#pause').click();
    const frozen = await page.evaluate(() => window.spaceRunner.model.elapsed);
    await page.setViewportSize({ width: 390, height: 844 });
    await page.waitForTimeout(450);
    assert.equal(await page.evaluate(() => window.spaceRunner.model.elapsed), frozen);
    await page.locator('#resume').click();
    await page.waitForFunction(previous => window.spaceRunner.model.elapsed > previous + .1, frozen);
    await page.screenshot({ path: join(output, 'deep-portrait-resumed.png') });
    await page.setViewportSize({ width: 932, height: 430 });
    await page.screenshot({ path: join(output, 'deep-landscape-resumed.png') });
    await page.locator('#pause').click();
    await page.locator('#restart-pause').click();
    after = await snapshot('restart');
    assert.equal(after.sector, 1);
    assert.equal(after.hull, 3);
    assert.ok(after.elapsed < 2);
    assert.equal(after.eventSubscribers, 1);
    assert.deepEqual([after.audio.contexts, after.audio.looping], [last.audio.contexts, last.audio.looping]);
  }
  assert.deepEqual(errors, []);
  await writeFile(join(output, `${variant}.json`), JSON.stringify({ browser: browser.version(), variant, seconds, samples, after, errors, ...result }) + '\n');
} finally { await browser.close(); }
