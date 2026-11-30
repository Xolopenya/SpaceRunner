import assert from 'node:assert/strict';
import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { chromium } from '@playwright/test';
import { analyzeTelemetry, readTelemetry } from '../src/telemetry/analysis.ts';

const [variant = 'final', port = '5176', limit = '915', output = '.cache/alpha-004/native'] = process.argv.slice(2);
const enabled = variant === 'final';
const target = Number(limit);
const cases = [12, 32, 50, 181, 361, 610, 901].filter(second => second < target);
await mkdir(output, { recursive: true });
const browser = await chromium.launch({ channel: process.env.PLAYWRIGHT_CHANNEL || 'chrome' });
try {
  const context = await browser.newContext({ viewport: { width: 1280, height: 720 }, locale: 'en-US' });
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.goto(`http://127.0.0.1:${port}/?debug=integrated&seed=42&tutorial=0${enabled ? '&telemetry=1' : ''}`, { waitUntil: 'commit', timeout: 90_000 });
  await page.waitForFunction(() => !!window.spaceRunner, null, { polling: 100, timeout: 90_000 });
  assert.equal(await page.evaluate(() => !!window.spaceRunnerTelemetry), enabled);
  const cdp = await context.newCDPSession(page);
  await cdp.send('Performance.enable');
  await page.evaluate(async enabled => {
    const g = window.spaceRunner, tape = { frames: [], cpu: [], recordMs: [] };
    if (enabled) {
      const path = performance.getEntriesByType('resource').map(r => r.name).find(url => new URL(url).pathname === '/src/telemetry/collector.ts');
      const { TelemetryCollector } = await import(path);
      const original = TelemetryCollector.prototype.record;
      TelemetryCollector.prototype.record = function (...args) {
        const start = performance.now();
        try { return original.apply(this, args); }
        finally { tape.recordMs.push(performance.now() - start); }
      };
    }
    Object.defineProperty(g.input, 'axis', { get() {
      const model = g.model, witness = model.field.certificate;
      let tick = witness ? Math.round((model.elapsed - witness.context.elapsed) * 120) : 0;
      for (const control of witness?.controls ?? []) {
        if (tick < control.ticks) return control.input;
        tick -= control.ticks;
      }
      return { x: 0, y: 0 };
    } });
    const original = g.loop.frame;
    let previous = 0;
    g.loop.stop();
    g.loop.frame = now => {
      const start = performance.now();
      original(now);
      if (g.model.state === 'PLAYING') {
        if (previous) tape.frames.push([g.model.elapsed, now - previous]);
        tape.cpu.push([g.model.elapsed, performance.now() - start]);
      }
      previous = g.model.state === 'PLAYING' ? now : 0;
    };
    g.loop.start();
    window.alpha004Native = tape;
  }, enabled);
  await page.locator('#launch').click();
  const wallStart = performance.now();
  const samples = [];
  const sample = async (requested, includeHeap = true) => {
    if (includeHeap) await cdp.send('HeapProfiler.collectGarbage');
    const { metrics } = await cdp.send('Performance.getMetrics');
    const model = await page.evaluate(() => {
      const { model, world, audio } = window.spaceRunner, snapshot = window.spaceRunnerTelemetry?.snapshot();
      const run = snapshot?.runs.at(-1);
      return { elapsed: model.elapsed, state: model.state, distance: model.distance, sector: model.sector, hull: model.hull,
        shards: model.fragments.count, planned: model.field.slots.length, active: model.field.slots.filter(h => h.active).length,
        fault: model.field.fault, subscribers: model.events.subscriberCount, dom: document.querySelectorAll('*').length,
        draws: world.renderer.info.render.calls, gpu: { ...world.renderer.info.memory, programs: world.renderer.info.programs.length },
        audio: { state: audio.status, pressure: audio.pressure.current, voices: audio.graph?.voices.size },
        telemetry: run ? { sessionId: snapshot.session.sessionId, runId: run.runId, events: snapshot.events.length,
          jsonBytes: new TextEncoder().encode(JSON.stringify(snapshot)).length, activeTimeSec: run.activeTimeSec,
          durationWithoutEnd: run.runEndReason === undefined } : undefined };
    });
    const record = { requested, ...model, wall: (performance.now() - wallStart) / 1000,
      heap: metrics.find(metric => metric.name === 'JSHeapUsedSize')?.value,
      listeners: metrics.find(metric => metric.name === 'JSEventListeners')?.value };
    samples.push(record);
    console.log(JSON.stringify(record));
    return record;
  };
  for (const second of [...cases, target]) {
    await page.waitForFunction(second => {
      const m = window.spaceRunner.model;
      return m.elapsed >= second || m.state === 'GAME_OVER' || !!m.field.fault;
    }, second, { polling: 250, timeout: (target + 120) * 1000 });
    const status = await sample(second);
    assert.equal(status.state, 'PLAYING');
    assert.equal(status.fault, undefined);
    if (enabled) assert.equal(status.telemetry.activeTimeSec, status.elapsed);
    await writeFile(join(output, `${variant}-checkpoint.json`), JSON.stringify({ browser: browser.version(), samples }) + '\n');
  }
  const timing = await page.evaluate(() => window.alpha004Native);
  if (enabled) {
    const flying = await page.evaluate(() => window.spaceRunnerTelemetry.snapshot());
    assert.equal(flying.runs[0].shipId, 'standard');
    assert.equal(flying.runs[0].acceptedHullHits, 0);
    assert.deepEqual(flying.runs[0].sectors.map(x => [x.sector, Math.round(x.activeTimeSec)]), [[1, 0], [2, 180], [3, 360]]);
    assert.equal(flying.runs[0].runEndReason, undefined);
    await page.evaluate(() => {
      Object.defineProperty(document, 'hidden', { configurable: true, value: true });
      document.dispatchEvent(new Event('visibilitychange'));
    });
    await page.locator('#paused').waitFor();
    const frozen = await page.evaluate(() => window.spaceRunnerTelemetry.snapshot());
    await page.waitForTimeout(450);
    assert.deepEqual(await page.evaluate(() => window.spaceRunnerTelemetry.snapshot()), frozen);
    await page.evaluate(() => { Reflect.deleteProperty(document, 'hidden'); document.dispatchEvent(new Event('visibilitychange')); });
    await page.locator('#dev-telemetry summary').click();
    await page.screenshot({ path: join(output, 'long-flight-paused-inspector.png') });
    await page.locator('#dev-telemetry summary').click();
    await page.locator('#resume').click();
    await page.waitForFunction(previous => window.spaceRunner.model.elapsed > previous, frozen.runs[0].activeTimeSec);
    for (let cycle = 1; cycle <= 7; cycle++) {
      await page.locator('#pause').click();
      await page.locator('#restart-pause').click();
      const reset = await sample(`restart-${cycle}`);
      assert.equal(reset.subscribers, 2);
      assert.equal(reset.planned, 72);
      assert.equal(reset.sector, 1);
    }
    const receipt = readTelemetry(await page.evaluate(() => window.spaceRunnerTelemetry.snapshot()));
    assert.equal(receipt.runs.length, 8);
    assert.equal(receipt.runs.filter(run => run.runEndReason === 'restarted').length, 7);
    assert.equal(new Set(receipt.runs.map(run => run.runId)).size, 8);
    assert.equal(receipt.events.filter(event => event.event === 'run_ended').length, 7);
    assert.equal(receipt.session.eventsDiscarded, 0);
    await writeFile(join(output, 'standard-long-session.json'), JSON.stringify(receipt, null, 2) + '\n');
    await writeFile(join(output, 'standard-long-analysis.json'), JSON.stringify(analyzeTelemetry(receipt), null, 2) + '\n');
  }
  assert.deepEqual(errors, []);
  await writeFile(join(output, `${variant}-native.json`), JSON.stringify({ browser: browser.version(), variant, target, samples, errors, ...timing }) + '\n');
} finally { await browser.close(); }
