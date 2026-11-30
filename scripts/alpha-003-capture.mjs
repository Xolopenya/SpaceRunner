import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import { execFileSync } from 'node:child_process';
import { advanceSector } from '../tests/browser/sector-driver.ts';

const output = process.argv[2] ?? '.cache/alpha-003/clips';
const port = Number(process.env.PLAYWRIGHT_DEV_PORT ?? 5173);
const browsers = resolve('.cache/playwright');
const { chromium } = await import('@playwright/test');
const browser = await chromium.launch({ channel: process.env.PLAYWRIGHT_CHANNEL || 'chrome' });
await mkdir(output, { recursive: true });
const comparison = join(output, '../sim-final-verified.json');
const trace = existsSync(comparison) ? JSON.parse(await readFile(comparison, 'utf8')).runs[0].trace : [];
const mixed = trace.find(section => section.sector === 3 && section.seconds > 375 && section.pacing === 'high'
  && section.status === 'committed' && section.counts.length >= 2);
const scenarios = [
  { name: 'early-flight-en', locale: 'en-US', start: 24, endSector: 1 },
  { name: 'hazardous-entry-en', locale: 'en-US', start: 178.9, endSector: 2 },
  { name: 'deep-entry-ru', locale: 'ru-RU', start: 358.9, endSector: 3 },
  { name: 'deep-pressure-en', locale: 'en-US', start: mixed ? mixed.seconds + 1 : 402, endSector: 3 },
];
const receipts = [];

try {
  for (const clip of scenarios) {
    const context = await browser.newContext({ locale: clip.locale, viewport: { width: 1280, height: 720 } });
    const page = await context.newPage();
    const directory = resolve('.cache/alpha-003/video-frames', clip.name);
    await mkdir(directory, { recursive: true });
    const frames = [];
    const diagnostics = [];
    page.on('pageerror', error => diagnostics.push(error.message));
    page.on('console', message => { if (message.type() === 'error') diagnostics.push(message.text()); });
    page.on('requestfailed', request => diagnostics.push(`${request.url()} ${request.failure()?.errorText}`));
    try {
      await page.addInitScript(() => localStorage.setItem('space-runner.audio.v1', JSON.stringify({ master: .65, music: .35, sfx: .75, muted: true })));
      await page.goto(`http://127.0.0.1:${port}/?debug=integrated&seed=42&tutorial=0`, { waitUntil: 'domcontentloaded', timeout: 90_000 });
      await page.locator('#game[data-state=MENU]').waitFor({ timeout: 45_000 });
      await page.waitForFunction(() => !!window.spaceRunner, null, { polling: 100, timeout: 15_000 });
      await page.locator('#launch').click();
      const before = await advanceSector(page, clip.start);
      assert.equal(before.state, 'PLAYING');
      await page.evaluate(() => {
        const g = window.spaceRunner;
        Object.defineProperty(g.input, 'axis', { get() {
          const m = g.model, w = m.field.certificate;
          let elapsed = w ? Math.round((m.elapsed - w.context.elapsed) * 120) : 0;
          for (const c of w?.controls ?? []) {
            if (elapsed < c.ticks) return c.input;
            elapsed -= c.ticks;
          }
          return { x: 0, y: 0 };
        } });
        g.loop.start();
      });
      const recordingStart = performance.now();
      for (;;) {
        const time = performance.now() - recordingStart;
        const name = `frame-${frames.length.toString().padStart(3, '0')}.jpg`;
        await page.screenshot({ path: join(directory, name), type: 'jpeg', quality: 90 });
        frames.push({ name, time });
        const elapsed = await page.evaluate(() => window.spaceRunner.model.elapsed);
        if (elapsed >= before.elapsed + 7.5) break;
        if (time > 25_000) throw new Error('Native animation did not advance through the clip');
        await page.waitForTimeout(65);
      }
      const after = await page.evaluate(() => {
        const m = window.spaceRunner.model;
        return { state: m.state, elapsed: m.elapsed, sector: m.sector, hull: m.hull, label: document.querySelector('#phase-label').textContent };
      });
      assert.equal(after.state, 'PLAYING');
      assert.equal(after.sector, clip.endSector);
      receipts.push({ ...clip, before, after, frames: frames.length, wallSeconds: frames.at(-1).time / 1000 });
    } catch (error) {
      console.error(clip.name, page.url(), diagnostics);
      throw error;
    } finally { await context.close(); }
    const ffmpeg = process.env.FFMPEG_PATH ?? join(browsers, 'ffmpeg-1013/ffmpeg-win64.exe');
    const destination = join(output, `${clip.name}.webm`);
    const jpeg = await Promise.all(frames.map(frame => readFile(join(directory, frame.name))));
    const playback = [];
    let frame = 0;
    for (let time = 0; time <= frames.at(-1).time; time += 40) {
      while (frames[frame + 1]?.time <= time) frame++;
      playback.push(jpeg[frame]);
    }
    execFileSync(ffmpeg, ['-hide_banner', '-loglevel', 'error', '-y', '-f', 'image2pipe', '-framerate', '25', '-c:v', 'mjpeg', '-i', 'pipe:0',
      '-vf', 'scale=960:540', '-c:v', 'libvpx-vp9', '-deadline', 'realtime', '-cpu-used', '6', '-b:v', '1200k', destination],
    { input: Buffer.concat(playback) });
    console.log(clip.name, receipts.at(-1).after);
    await writeFile(join(output, 'capture.json'), JSON.stringify({ browser: browser.version(), mixed, receipts }, null, 2) + '\n');
  }
} finally { await browser.close(); }
