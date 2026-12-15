import { mkdir } from 'node:fs/promises';
import { expect, test, type Page } from '@playwright/test';
import { declineStatistics } from './helpers';
import { advanceSector } from './sector-driver.ts';

async function boot(page: Page) {
  await declineStatistics(page);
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

async function checkAnnouncement(page: Page) {
  const notice = page.locator('#sector-announcement');
  await expect(notice).toBeInViewport({ ratio: 1 });
  const conflicts = await notice.evaluate(node => {
    const a = node.getBoundingClientRect();
    const instruments = document.querySelectorAll('.hud .hull-block, .distance-block, #energy-block, #pause, #onboarding');
    return Array.from(instruments).filter(other => {
      const b = other.getBoundingClientRect();
      return b.width && b.height && a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom;
    }).map(other => other.id || other.className);
  });
  expect(conflicts).toEqual([]);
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
  await page.screenshot({ path: `${root}/${name}.png` });
}

test('real sector boundaries freeze on pause and on the visibility handler; notices expire on the flight clock', async ({ page }) => {
  await boot(page);
  await expect(page.locator('#phase-label')).toHaveText('Early Sector');
  const notice = page.locator('#sector-announcement');
  await expect(page.locator('#sector-number')).toHaveText('SECTOR 01');
  await advanceSector(page, 1);
  await expect(notice).toHaveCSS('opacity', '1');
  await expect(notice).toHaveCSS('pointer-events', 'none');
  await checkAnnouncement(page);
  await capture(page, 'early-enter-en');
  await page.keyboard.press('Escape');
  await expect(notice).toBeHidden();
  await page.locator('#resume').click();
  await advanceSector(page, 1);
  await expect(notice).toHaveCSS('opacity', '1');
  await advanceSector(page, 3.1);
  await expect(page.locator('#phase-label')).toBeHidden();
  const before = await advanceSector(page, 179.75);
  await expect(notice).toBeHidden();
  expect(before).toMatchObject({ state: 'PLAYING', hull: 3, sector: 1 });
  await page.locator('#pause').click();
  expect((await advanceSector(page, 180.25)).elapsed).toBe(before.elapsed);
  await page.locator('#resume').click();
  expect(await advanceSector(page, 180.25)).toMatchObject({ state: 'PLAYING', sector: 2, hull: 3, fault: undefined });
  await expect(page.locator('#phase-label')).toHaveText('Hazardous Sector');
  await expect(page.locator('#sector-number')).toHaveText('SECTOR 02');
  await expect(notice).toBeVisible();
  await capture(page, 'hazardous-enter-en');
  await advanceSector(page, 185);
  await expect(notice).toBeHidden();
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
  await expect(page.locator('#sector-number')).toHaveText('SECTOR 03');
  await expect(notice).toBeVisible();
  await capture(page, 'deep-enter-en');
  await advanceSector(page, 364);
  await expect(notice).toBeHidden();
  await page.locator('#pause').click();
  await page.locator('#restart-pause').click();
  await advanceSector(page, 1);
  await expect(page.locator('#sector-number')).toHaveText('SECTOR 01');
  await expect(notice).toHaveCSS('opacity', '1');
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
    await expect(page.locator('#result-sector')).toHaveText(['Early Sector', 'Hazardous Sector', 'Deep Sector'][index]!);
    await expect(page.locator('#result-ship')).toHaveText('Standard');
    await expect(page.locator('#game-over')).toBeVisible();
    await capture(page, `death-sector-${index + 1}-en`);
    await page.locator('#replay').click();
    expect(await advanceSector(page, 0)).toMatchObject({ sector: 1, state: 'PLAYING', elapsed: 0, hull: 3 });
    await expect(page.locator('#phase-notice')).toBeHidden();
    await expect(page.locator('#sector-number')).toHaveText('SECTOR 01');
  }
});

test.describe('Russian touch layout', () => {
  test.use({ locale: 'ru-RU', isMobile: true, hasTouch: true, viewport: { width: 390, height: 844 } });
  test('sector labels and compact announcements fit portrait and landscape', async ({ page }) => {
    await boot(page);
    await expect(page.locator('#phase-label')).toHaveText('Начальный сектор');
    expect((await advanceSector(page, 181)).sector).toBe(2);
    await expect(page.locator('#phase-label')).toHaveText('Опасный сектор');
    await expect(page.locator('#sector-number')).toHaveText('СЕКТОР 02');
    await checkAnnouncement(page);
    await capture(page, 'hazardous-portrait-ru');
    await page.setViewportSize({ width: 844, height: 390 });
    await expect(page.locator('#sector-announcement')).toHaveCSS('opacity', '1');
    await checkAnnouncement(page);
    await capture(page, 'hazardous-landscape-ru');
    await page.setViewportSize({ width: 667, height: 320 });
    expect((await advanceSector(page, 361)).sector).toBe(3);
    await expect(page.locator('#phase-label')).toHaveText('Дальний сектор');
    await expect(page.locator('#sector-number')).toHaveText('СЕКТОР 03');
    await checkAnnouncement(page);
    const overflow = await page.locator('#phase-label').evaluate(node => node.scrollWidth > node.clientWidth);
    expect(overflow).toBe(false);
    await capture(page, 'deep-landscape-ru');
  });
});
