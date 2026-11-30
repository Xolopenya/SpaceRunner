import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { expect, test, type Page } from '@playwright/test';
import { readTelemetry } from '../../src/telemetry/analysis.ts';
import type { TelemetryExport } from '../../src/telemetry/schema.ts';
import { advanceSector } from './sector-driver.ts';

const sample = (page: Page) => page.evaluate((): TelemetryExport => window.spaceRunnerTelemetry!.snapshot());
const labels = (data: TelemetryExport) => data.events.map(event => event.event);
const evidence = process.env.ALPHA_TELEMETRY_EVIDENCE;

async function save(name: string, data: string) {
  if (!evidence) return;
  await mkdir(evidence, { recursive: true });
  await writeFile(join(evidence, name), data);
}

async function shot(page: Page, name: string) {
  if (!evidence) return;
  await mkdir(evidence, { recursive: true });
  await page.screenshot({ path: join(evidence, `${name}.png`) });
}

async function boot(page: Page, options: { reserve?: number; denied?: boolean } = {}) {
  await page.addInitScript(({ reserve, denied }) => {
    window.requestAnimationFrame = () => 0;
    window.cancelAnimationFrame = () => {};
    if (denied) {
      Object.defineProperty(window, 'localStorage', { get() { throw new DOMException('Blocked', 'SecurityError'); } });
      return;
    }
    localStorage.setItem('space-runner.audio.v1', JSON.stringify({ master: .65, music: .35, sfx: .75, muted: true }));
    if (reserve !== undefined && !localStorage.getItem('space-runner.fleet.v1')) {
      localStorage.setItem('space-runner.fleet.v1', JSON.stringify({ reserve, equipped: 'standard', owned: ['standard'] }));
    }
  }, options);
  await page.goto('/?debug=integrated&telemetry=1&seed=42&tutorial=0');
  await expect(page.locator('#game')).toHaveAttribute('data-state', 'MENU', { timeout: 25_000 });
  await expect(page.locator('#dev-telemetry summary')).toBeVisible();
}

async function hit(page: Page, kind: number, clearProtection: boolean, includeShard = false) {
  return page.evaluate(([kind, clearProtection, includeShard]) => {
    const g = window.spaceRunner as any, model = g.model, field = model.field;
    const update = field.update;
    field.update = () => {};
    try {
      for (const slot of field.slots) {
        slot.active = false;
        if (includeShard) slot.planned = undefined;
      }
      Object.assign(field.slots[0], { active: true, x: model.ship.x, y: model.ship.y,
        z: -.2, radius: 1, kind, planned: undefined, spin: 0, phase: 0 });
      if (includeShard) {
        const slot = model.fragments.slots.find((slot: any) => slot.state !== 'active');
        Object.assign(slot, { state: 'active', proposal: { id: 'controlled-final-pickup', section: 0, anchor: 'controlled',
          situation: 'debris', x: model.ship.x, y: model.ship.y, passDistance: model.distance + model.speed / 240 } });
      }
      if (clearProtection) model.invulnerability = 0;
      g.loop.update(1 / 120); g.loop.render(1 / 60);
      return { hull: model.hull, elapsed: model.elapsed, distance: model.distance };
    } finally { field.update = update; }
  }, [kind, clearProtection, includeShard] as const);
}

test('a real route emits pickups and three sectors, survives visibility pause, and records two deaths once', async ({ page }) => {
  const remote: string[] = [];
  page.on('request', request => { const url = new URL(request.url()); if (url.protocol.startsWith('http') && url.hostname !== '127.0.0.1') remote.push(url.hostname); });
  await boot(page);
  expect((await sample(page)).events).toEqual([]);
  await page.locator('#launch').click();
  await expect(page.locator('#dev-telemetry')).toBeHidden();
  expect(labels(await sample(page))).toEqual(['session_started', 'run_started', 'sector_entered']);
  await advanceSector(page, 50);
  const flight = await sample(page);
  expect(flight.runs[0]!.shardsCollected).toBeGreaterThan(0);
  expect(flight.events.filter(e => e.event === 'shard_collected').at(-1)?.payload.shardsCollected).toBe(flight.runs[0]!.shardsCollected);
  await advanceSector(page, 179.75);
  await page.evaluate(() => {
    Object.defineProperty(document, 'hidden', { configurable: true, value: true });
    document.dispatchEvent(new Event('visibilitychange'));
  });
  await expect(page.locator('#paused')).toBeVisible();
  const frozen = await sample(page);
  await advanceSector(page, 181);
  expect(await sample(page)).toEqual(frozen);
  await page.locator('#resume').click();
  await expect(page.locator('#paused')).toBeVisible();
  await page.evaluate(() => { Reflect.deleteProperty(document, 'hidden'); document.dispatchEvent(new Event('visibilitychange')); });
  await page.locator('#resume').click();
  expect(await advanceSector(page, 361)).toMatchObject({ state: 'PLAYING', sector: 3, hull: 3 });
  const entered = (await sample(page)).events.filter(e => e.event === 'sector_entered');
  expect(entered.map(e => [e.payload.sector, Math.round(e.payload.activeTimeSec)])).toEqual([[1, 0], [2, 180], [3, 360]]);
  expect(entered[2]!.payload.distance).toBeGreaterThan(entered[1]!.payload.distance);
  expect((await hit(page, 2, true)).hull).toBe(2);
  expect((await hit(page, 0, false)).hull).toBe(2);
  expect((await sample(page)).events.filter(e => e.event === 'hull_damaged')).toHaveLength(1);
  expect((await hit(page, 0, true)).hull).toBe(1);
  const fatal = await hit(page, 0, true, true);
  expect(fatal.hull).toBe(0);
  const first = await sample(page);
  expect(labels(first).slice(-2)).toEqual(['shard_collected', 'run_ended']);
  expect(first.runs[0]!.shardsBySector.reduce((sum, count) => sum + count, 0)).toBe(first.runs[0]!.shardsCollected);
  expect(first.events.at(-1)).toMatchObject({ event: 'run_ended', payload: { runEndReason: 'destroyed', fatalObstacle: 'asteroid', activeTimeSec: fatal.elapsed, distance: fatal.distance } });
  await expect(page.locator('#skip-destruction')).toBeVisible();
  await page.locator('#skip-destruction').click();
  expect(await sample(page)).toEqual(first);
  await page.locator('#replay').click();
  for (let n = 0; n < 3; n++) await hit(page, 0, true);
  await expect(page.locator('#skip-destruction')).toBeVisible();
  const second = await sample(page);
  await page.evaluate(() => {
    const g = window.spaceRunner as any;
    for (let i = 0; i < 360 && g.world.destruction.sequence.active; i++) g.loop.render(1 / 60);
    // The next frame presents results after the world completes the cinematic.
    g.loop.render(0);
  });
  await expect(page.locator('#game-over')).toBeVisible();
  expect(await sample(page)).toEqual(second);
  await page.locator('#back-menu').click();
  expect(await sample(page)).toEqual(second);
  expect(new Set(second.runs.map(run => run.runId)).size).toBe(2);
  expect(second.events.filter(e => e.event === 'run_ended')).toHaveLength(2);
  expect(second.runs.map(run => run.acceptedHullHits)).toEqual([3, 3]);
  expect(remote).toEqual([]);
  await save('standard-results-session.json', JSON.stringify(readTelemetry(second), null, 2));
});

test.describe('fleet and export in emulated touch', () => {
  test.use({ locale: 'ru-RU', viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
  test('successful purchases, selection, phase, restart, download, clear and reload preserve IDs', async ({ page }) => {
    await boot(page, { reserve: 24 });
    await page.locator('#open-hangar').tap();
    expect(labels(await sample(page))).toEqual(['session_started']);
    for (const ship of ['bastion', 'specter']) {
      await page.locator(`[data-preview=${ship}]`).tap();
      await expect(page.locator('#hangar-action')).toBeEnabled();
      await page.locator('#hangar-action').tap();
      await page.locator('#hangar-action').tap();
    }
    await expect(page.locator('#hangar-action')).toBeDisabled();
    await page.locator('#hangar-close').tap();
    await page.locator('#launch').tap();
    await page.locator('#phase-drive').tap();
    await page.keyboard.press('KeyF');
    await advanceSector(page, 14);
    await page.locator('#pause').tap();
    await page.locator('#dev-telemetry summary').tap();
    await expect(page.locator('[data-metric=ship]')).toHaveText('specter');
    await expect(page.locator('#telemetry-clear')).toBeDisabled();
    const panel = await page.locator('#dev-telemetry').boundingBox();
    const resume = await page.locator('#resume').boundingBox();
    expect(panel!.y + panel!.height).toBeLessThanOrEqual(resume!.y);
    await shot(page, 'specter-paused-portrait');
    await page.locator('#dev-telemetry summary').tap();
    await page.locator('#restart-pause').tap();
    await page.locator('#pause').tap();
    await page.locator('#dev-telemetry summary').tap();
    const download = page.waitForEvent('download');
    await page.locator('#telemetry-export').tap();
    const report = await download;
    expect(report.suggestedFilename()).toBe('space-runner-telemetry.json');
    const json = await readFile((await report.path())!, 'utf8');
    const data = readTelemetry(JSON.parse(json));
    expect(data.runs.map(run => [run.shipId, run.phaseActivations, run.runEndReason])).toEqual([
      ['specter', 1, 'restarted'], ['specter', 0, undefined],
    ]);
    expect(data.events.filter(e => e.event === 'ship_selected' || e.event === 'ship_purchased').map(e => [e.event, e.payload.shipId])).toEqual([
      ['ship_purchased', 'bastion'], ['ship_selected', 'bastion'], ['ship_purchased', 'specter'], ['ship_selected', 'specter'],
    ]);
    expect(data.events.filter(e => e.event === 'phase_activated')).toHaveLength(1);
    await save('specter-purchase-export.json', json);
    // Reload while a run is open. The exported attempt remains incomplete.
    await page.reload();
    await expect(page.locator('#game')).toHaveAttribute('data-state', 'MENU');
    expect((await sample(page)).session.sessionId).toBeNull();
    await page.locator('#open-hangar').tap();
    expect((await sample(page)).session.sessionId).not.toBe(data.session.sessionId);
    await page.locator('#hangar-close').tap();
    await page.locator('#dev-telemetry summary').tap();
    await page.locator('#telemetry-clear').tap();
    const cleared = await sample(page);
    expect(cleared.events).toEqual([]);
    expect(cleared.session.eventsDiscarded).toBe(1);
  });
});

test('blocked storage and six restarts retain one extra subscription, stable resources and honest incomplete data', async ({ page }) => {
  await boot(page, { denied: true });
  const cdp = await page.context().newCDPSession(page);
  await cdp.send('Performance.enable');
  await page.locator('#launch').click();
  const footprint = () => page.evaluate(() => {
    const g = window.spaceRunner as any;
    return { events: g.model.events.subscriberCount, slots: g.model.field.slots.length,
      dom: document.querySelectorAll('*').length, geometries: g.world.renderer.info.memory.geometries, textures: g.world.renderer.info.memory.textures };
  });
  await advanceSector(page, 0);
  const initial = await footprint();
  const listeners = async () => {
    await cdp.send('HeapProfiler.collectGarbage');
    return (await cdp.send('Performance.getMetrics')).metrics.find(metric => metric.name === 'JSEventListeners')!.value;
  };
  const firstListeners = await listeners();
  for (let cycle = 0; cycle < 6; cycle++) {
    await page.locator('#pause').click();
    await page.locator('#restart-pause').click();
    await advanceSector(page, 0);
    expect(await footprint()).toEqual(initial);
  }
  const data = readTelemetry(await sample(page));
  expect(new Set(data.runs.map(run => run.runId)).size).toBe(7);
  expect(data.runs.filter(run => run.runEndReason === 'restarted')).toHaveLength(6);
  expect(data.runs.at(-1)?.runEndReason).toBeUndefined();
  expect(await listeners()).toBe(firstListeners);
  await save('restart-resources.json', JSON.stringify({ initial, firstListeners, finalListeners: await listeners(), session: data.session }, null, 2));
  await page.evaluate(() => { (window.spaceRunner as any).dispose(); });
  await expect(page.locator('#dev-telemetry')).toHaveCount(0);
  expect(await page.evaluate(() => window.spaceRunnerTelemetry)).toBeUndefined();
});

test('ordinary DEV and the static production build never load the opt-in telemetry module', async ({ page }) => {
  const loaded: string[] = [];
  page.on('request', request => loaded.push(request.url()));
  await page.goto('/?debug=integrated');
  await expect(page.locator('#game')).toHaveAttribute('data-state', 'MENU');
  await expect(page.locator('#dev-telemetry')).toHaveCount(0);
  expect(await page.evaluate(() => window.spaceRunnerTelemetry)).toBeUndefined();
  await page.goto('http://127.0.0.1:4173/?telemetry=1&seed=42');
  await page.locator('#launch').click();
  await expect(page.locator('#game')).toHaveAttribute('data-state', 'PLAYING');
  await expect(page.locator('#dev-telemetry')).toHaveCount(0);
  expect(await page.evaluate(() => window.spaceRunnerTelemetry)).toBeUndefined();
  expect(loaded.filter(url => url.includes('/src/telemetry/'))).toEqual([]);
  const script = await page.locator('script[type=module]').getAttribute('src');
  const bundle = await (await page.request.get(new URL(script!, page.url()).href)).text();
  expect(bundle).not.toMatch(/spaceRunnerTelemetry|session_started|telemetry-export|alpha-004/);
});
