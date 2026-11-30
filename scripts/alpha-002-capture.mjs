import { existsSync } from 'node:fs';
import { mkdir } from 'node:fs/promises';
import { join, resolve } from 'node:path';

const output = process.argv[2] ?? '.cache/alpha-002/clips';
const localBrowsers = resolve('.cache/playwright');
if (!process.env.PLAYWRIGHT_BROWSERS_PATH && existsSync(localBrowsers)) process.env.PLAYWRIGHT_BROWSERS_PATH = localBrowsers;
const { chromium } = await import('@playwright/test');
const browser = await chromium.launch({ channel: process.env.PLAYWRIGHT_CHANNEL || 'chrome' });
await mkdir(output, { recursive: true });

async function clip(filename, locale, play) {
  const context = await browser.newContext({
    locale, viewport: { width: 1280, height: 720 },
    recordVideo: { dir: '.cache/alpha-002/video-raw', size: { width: 960, height: 540 } },
  });
  const page = await context.newPage();
  const video = page.video();
  try {
    await page.addInitScript(() => {
      localStorage.setItem('space-runner.audio.v1', JSON.stringify({ master: .65, music: .35, sfx: .75, muted: true }));
      localStorage.setItem('space-runner.fleet.v1', JSON.stringify({ reserve: 24, owned: ['standard'], equipped: 'standard' }));
    });
    await page.goto('http://127.0.0.1:5173/?debug=integrated&seed=42&tutorial=0');
    await page.waitForFunction(() => !!window.spaceRunner, null, { polling: 50 });
    await play(page);
  } finally { await context.close(); }
  await video.saveAs(join(output, filename));
  console.log(filename);
}

async function preview(page, ship) {
  await page.locator(`#hangar [data-preview=${ship}]`).click();
  await page.waitForFunction(id => window.spaceRunner.world.showcase.shipId === id, ship, { polling: 50 });
}

try {
  await clip('hangar-menu-en.webm', 'en-US', async page => {
    await page.waitForTimeout(1300);
    await page.locator('#preview-next').click();
    await page.waitForFunction(() => window.spaceRunner.world.showcase.shipId === 'bastion', null, { polling: 50 });
    await page.waitForTimeout(1100);
    await page.locator('#open-hangar').click();
    await page.waitForTimeout(900);
    await page.locator('#hangar-action').click();
    await page.waitForTimeout(700);
    await page.locator('#hangar-action').click();
    await page.waitForTimeout(850);
    await page.keyboard.press('Escape');
    await page.waitForTimeout(1200);
  });
  await clip('specter-phase-ru.webm', 'ru-RU', async page => {
    await page.locator('#open-hangar').click();
    await preview(page, 'specter');
    await page.waitForTimeout(700);
    await page.locator('#hangar-action').click();
    await page.locator('#hangar-action').click();
    await page.locator('#hangar-close').click();
    await page.locator('#launch').click();
    await page.waitForTimeout(600);
    await page.keyboard.press('KeyF');
    await page.keyboard.down('KeyD');
    await page.waitForTimeout(270);
    await page.keyboard.up('KeyD');
    await page.waitForTimeout(2800);
  });
} finally { await browser.close(); }
