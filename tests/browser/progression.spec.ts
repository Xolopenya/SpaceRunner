import { mkdir } from 'node:fs/promises';
import { expect, test, type Page } from '@playwright/test';
import { advanceSector } from './sector-driver.ts';

async function boot(page: Page) {
  await page.addInitScript(() => {
    window.requestAnimationFrame = () => 0;
    window.cancelAnimationFrame = () => {};
    localStorage.setItem('space-runner.audio.v1', JSON.stringify({ master: .65, music: .35, sfx: .75, muted: true }));
  });
  await page.goto('/?debug=integrated&seed=42&tutorial=0');
  await expect(page.locator('#game')).toHaveAttribute('data-state', 'MENU', { timeout: 20_000 });
  await page.locator('#launch').click();
  expect((await advanceSector(page, 0)).state).toBe('PLAYING');
}

async function capture(page: Page, name: string) {
  const root = process.env.ALPHA_PROGRESSION_SCREENSHOTS;
  if (!root) return;
  await mkdir(root, { recursive: true });
  await page.waitForFunction(() => {
    const { width, height } = document.querySelector('#flight')!.getBoundingClientRect();
    const world = (window.spaceRunner as any).world;
    return Math.abs(world.width - width) < 1 && Math.abs(world.height - height) < 1;
  }, null, { polling: 50 });
  await page.evaluate(async () => { await document.fonts.ready; });
  await page.evaluate(() => { (window.spaceRunner as any).loop.render(0); });
  await page.screenshot({ path: `${root}/${name}.png`, animations: 'disabled' });
}

test('real sector boundaries freeze on pause and on the visibility handler; notices use the existing HUD slot', async ({ page }) => {
  await boot(page);
  await expect(page.locator('#phase-label')).toHaveText('Early Sector');
  const before = await advanceSector(page, 179.75);
  expect(before).toMatchObject({ state: 'PLAYING', hull: 3, sector: 1 });
  await page.locator('#pause').click();
  expect((await advanceSector(page, 180.25)).elapsed).toBe(before.elapsed);
  await page.locator('#resume').click();
  expect(await advanceSector(page, 180.25)).toMatchObject({ state: 'PLAYING', sector: 2, hull: 3, fault: undefined });
  await expect(page.locator('#phase-label')).toHaveText('Hazardous Sector');
  await expect(page.locator('#phase-notice')).toHaveText('Entering Hazardous Sector');
  await expect(page.locator('#phase-notice')).toBeVisible();
  await capture(page, 'hazardous-enter-en');
  await advanceSector(page, 185);
  await expect(page.locator('#phase-notice')).toBeHidden();
  const beforeDeep = await advanceSector(page, 359.75);
  expect(beforeDeep.sector).toBe(2);
  await page.evaluate(() => {
    Object.defineProperty(document, 'hidden', { configurable: true, value: true });
    document.dispatchEvent(new Event('visibilitychange'));
  });
  await expect(page.locator('#game')).toHaveAttribute('data-state', 'PAUSED');
  expect((await advanceSector(page, 360.25)).elapsed).toBe(beforeDeep.elapsed);
  await page.locator('#resume').click();
  await expect(page.locator('#game')).toHaveAttribute('data-state', 'PAUSED');
  await page.evaluate(() => { Reflect.deleteProperty(document, 'hidden'); document.dispatchEvent(new Event('visibilitychange')); });
  await page.locator('#resume').click();
  expect(await advanceSector(page, 360.25)).toMatchObject({ state: 'PLAYING', sector: 3, hull: 3, fault: undefined });
  await expect(page.locator('#phase-label')).toHaveText('Deep Sector');
  await expect(page.locator('#phase-notice')).toHaveText('Entering Deep Sector');
  await expect(page.locator('#phase-notice')).toBeVisible();
  await capture(page, 'deep-enter-en');
});

test('deaths in every sector use the real damage, breakup, results and replay paths', async ({ page }) => {
  await boot(page);
  for (const [index, time] of [30, 198, 383].entries()) {
    const before = await advanceSector(page, time);
    expect(before).toMatchObject({ sector: index + 1, state: 'PLAYING', hull: 3, fault: undefined });
    const hits = await page.evaluate(() => {
      const game = window.spaceRunner as any, model = game.model;
      const field = model.field, update = field.update;
      const before = model.hitSerial;
      field.update = () => {};
      try {
        for (let hit = 0; hit < 3; hit++) {
          for (const slot of field.slots) slot.active = false;
          Object.assign(field.slots[0], { active: true, x: model.ship.x, y: model.ship.y,
            z: -.2, radius: 1, kind: 0, planned: undefined, spin: 0, phase: 0 });
          model.invulnerability = 0;
          model.step(1 / 120, { x: 0, y: 0 });
          model.events.flush();
          game.feedback.flush();
          if (model.hitSerial !== before + hit + 1) throw new Error('The collision fixture missed the actual hull');
        }
        game.loop.render(0);
        return model.hitSerial - before;
      } finally { field.update = update; }
    });
    expect(hits).toBe(3);
    await expect(page.locator('#skip-destruction')).toBeVisible();
    await page.locator('#skip-destruction').click();
    await expect(page.locator('#result-ship')).toHaveText('Standard');
    await expect(page.locator('#game-over')).toBeVisible();
    await capture(page, `death-sector-${index + 1}-en`);
    await page.locator('#replay').click();
    expect(await advanceSector(page, 0)).toMatchObject({ sector: 1, state: 'PLAYING', elapsed: 0, hull: 3 });
    await expect(page.locator('#phase-notice')).toBeHidden();
  }
});

test.describe('Russian touch layout', () => {
  test.use({ locale: 'ru-RU', isMobile: true, hasTouch: true, viewport: { width: 390, height: 844 } });
  test('sector labels and compact announcements fit portrait and landscape', async ({ page }) => {
    await boot(page);
    await expect(page.locator('#phase-label')).toHaveText('Начальный сектор');
    expect((await advanceSector(page, 181)).sector).toBe(2);
    await expect(page.locator('#phase-label')).toHaveText('Опасный сектор');
    await expect(page.locator('#phase-notice')).toHaveText('Вход в сектор · Опасный сектор');
    await capture(page, 'hazardous-portrait-ru');
    await page.setViewportSize({ width: 667, height: 320 });
    expect((await advanceSector(page, 361)).sector).toBe(3);
    await expect(page.locator('#phase-label')).toHaveText('Дальний сектор');
    await expect(page.locator('#phase-notice')).toHaveText('Вход в сектор · Дальний сектор');
    await expect(page.locator('#phase-notice')).toBeInViewport({ ratio: 1 });
    const overflow = await page.locator('#phase-notice').evaluate(node => node.scrollWidth > node.clientWidth);
    expect(overflow).toBe(false);
    await capture(page, 'deep-landscape-ru');
  });
});
