import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdir, writeFile } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import { chromium } from '@playwright/test';
import { advanceSector } from '../tests/browser/sector-driver.ts';
import { readTelemetry } from '../src/telemetry/analysis.ts';

const output = resolve(process.argv[2] ?? '.cache/alpha-004/clips');
const port = Number(process.env.PLAYWRIGHT_DEV_PORT ?? 5173);
const ffmpeg = process.env.FFMPEG_PATH ?? resolve('.cache/playwright/ffmpeg-1013/ffmpeg-win64.exe');
await mkdir(output, { recursive: true });
const browser = await chromium.launch({ channel: process.env.PLAYWRIGHT_CHANNEL || 'chrome' });

async function screen(page, action, file) {
  const frames = [], start = performance.now();
  const animation = action();
  for (;;) {
    const at = performance.now() - start;
    frames.push({ at, jpeg: await page.screenshot({ type: 'jpeg', quality: 90 }) });
    if (at >= 7500) break;
    await page.waitForTimeout(60);
  }
  await animation;
  let cursor = 0;
  const video = [];
  for (let t = 0; t <= frames.at(-1).at; t += 40) {
    while (frames[cursor + 1]?.at <= t) cursor++;
    video.push(frames[cursor].jpeg);
  }
  execFileSync(ffmpeg, ['-hide_banner', '-loglevel', 'error', '-y', '-f', 'image2pipe', '-framerate', '25', '-c:v', 'mjpeg', '-i', 'pipe:0',
    '-vf', 'scale=960:540', '-c:v', 'libvpx-vp9', '-deadline', 'realtime', '-cpu-used', '6', '-b:v', '1200k', join(output, file)],
  { input: Buffer.concat(video) });
}

async function boot(reserve = 0) {
  const context = await browser.newContext({ viewport: { width: 1280, height: 720 }, locale: 'en-US' });
  const page = await context.newPage();
  await page.addInitScript(reserve => {
    localStorage.setItem('space-runner.audio.v1', JSON.stringify({ master: .65, music: .35, sfx: .75, muted: true }));
    localStorage.setItem('space-runner.fleet.v1', JSON.stringify({ reserve, equipped: 'standard', owned: ['standard'] }));
  }, reserve);
  await page.goto(`http://127.0.0.1:${port}/?debug=integrated&seed=42&tutorial=0&telemetry=1`, { waitUntil: 'domcontentloaded', timeout: 90_000 });
  await page.locator('#game[data-state=MENU]').waitFor({ timeout: 45_000 });
  return { context, page };
}

try {
  const deep = await boot();
  await deep.page.locator('#launch').click();
  const stage = await advanceSector(deep.page, 366);
  assert.equal(stage.sector, 3);
  await deep.page.evaluate(() => {
    const game = window.spaceRunner;
    Object.defineProperty(game.input, 'axis', { get() {
      const m = game.model, witness = m.field.certificate;
      let tick = witness ? Math.round((m.elapsed - witness.context.elapsed) * 120) : 0;
      for (const control of witness?.controls ?? []) {
        if (tick < control.ticks) return control.input;
        tick -= control.ticks;
      }
      return { x: 0, y: 0 };
    } });
    game.loop.start();
  });
  await screen(deep.page, async () => {
    await deep.page.waitForTimeout(1550);
    await deep.page.locator('#pause').click();
    await deep.page.locator('#dev-telemetry summary').click();
    await deep.page.waitForTimeout(2000);
    const pending = deep.page.waitForEvent('download');
    await deep.page.locator('#telemetry-export').click();
    await pending;
  }, 'deep-sector-inspector.webm');
  await deep.page.screenshot({ path: join(output, 'paused-deep-inspector.png') });
  const bookmark = readTelemetry(await deep.page.evaluate(() => window.spaceRunnerTelemetry.snapshot()));
  assert.equal(bookmark.runs[0].highestSector, 3);
  await writeFile(join(output, 'deep-inspector-session.json'), JSON.stringify(bookmark, null, 2) + '\n');
  await deep.context.close();

  const specter = await boot(15);
  await specter.page.locator('#open-hangar').click();
  await specter.page.locator('[data-preview=specter]').click();
  await specter.page.locator('#hangar-action').click();
  await specter.page.locator('#hangar-action').click();
  await specter.page.locator('#hangar-close').click();
  await specter.page.locator('#launch').click();
  await screen(specter.page, async () => {
    await specter.page.waitForTimeout(600);
    await specter.page.keyboard.press('KeyF');
    await specter.page.waitForTimeout(2500);
    await specter.page.locator('#pause').click();
    await specter.page.locator('#dev-telemetry summary').click();
  }, 'specter-phase-inspector.webm');
  const activation = readTelemetry(await specter.page.evaluate(() => window.spaceRunnerTelemetry.snapshot()));
  assert.equal(activation.runs[0].phaseActivations, 1);
  await specter.context.close();
  console.log('Two native-animation clips and the inspector screenshot exported');
} finally { await browser.close(); }
