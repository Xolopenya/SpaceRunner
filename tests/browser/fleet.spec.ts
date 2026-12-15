import { declineStatistics } from './helpers';
import { expect, test, type Page } from '@playwright/test';
import { mkdir } from 'node:fs/promises';

const fleetKey = 'space-runner.fleet.v1';
const launch = '/?debug=integrated&seed=42';
const desktop = [[1920, 1080], [1366, 768], [1280, 720], [1024, 600], [800, 450], [667, 320]] as const;
const mobile = [[390, 844], [360, 800], [932, 430], [768, 1024]] as const;

async function boot(page: Page, options: { tutorial?: boolean; reserve?: number; equipped?: string } = {}) {
  await declineStatistics(page);
  await page.addInitScript(({ reserve, equipped, fleetKey }) => {
    window.requestAnimationFrame = () => 0;
    window.cancelAnimationFrame = () => {};
    localStorage.setItem('space-runner.audio.v1', JSON.stringify({ master: .65, music: .35, sfx: .75, muted: true }));
    if (localStorage.getItem(fleetKey) === null && (reserve !== undefined || equipped)) {
      localStorage.setItem(fleetKey, JSON.stringify({ reserve: reserve ?? 0, owned: equipped ? ['standard', equipped] : ['standard'], equipped: equipped ?? 'standard' }));
    }
  }, { reserve: options.reserve, equipped: options.equipped, fleetKey });
  await page.goto(`${launch}&tutorial=${Number(!!options.tutorial)}`);
  await expect(page.locator('#menu')).toBeVisible({ timeout: 20_000 });
  await page.waitForFunction(() => !!window.spaceRunner, null, { polling: 50 });
  await draw(page);
}

async function draw(page: Page) {
  await page.waitForFunction(() => {
    const rect = document.getElementById('flight')!.getBoundingClientRect();
    const world = (window.spaceRunner as any)?.world;
    return world && Math.abs(world.width - rect.width) < 1 && Math.abs(world.height - rect.height) < 1;
  }, null, { polling: 50 });
  await page.evaluate(() => (window.spaceRunner as any).loop.render(0));
}

async function advance(page: Page, target: { ticks: number } | { distance: number } | { death: true }) {
  return page.evaluate(target => {
    const g = window.spaceRunner as any;
    const draw = g.world.renderer.render;
    const reached = (i: number) => 'ticks' in target ? i >= target.ticks
      : 'distance' in target ? g.model.distance >= target.distance : g.model.state === 'GAME_OVER';
    g.world.renderer.render = () => {};
    try {
      for (let i = 0; i < 16000 && !reached(i) && g.model.state === 'PLAYING'; i += 2) {
        g.loop.update(1 / 120); g.loop.update(1 / 120); g.loop.render(1 / 60);
      }
      if (!('ticks' in target) && !reached(0)) throw new Error('Flight did not reach the capture point');
    } finally { g.world.renderer.render = draw; g.loop.render(0); }
    return { hull: g.model.hull, score: g.model.score, energy: g.model.fragments.count, vx: g.model.ship.vx };
  }, target);
}

async function collide(page: Page, resetProtection = false) {
  await page.evaluate(reset => {
    const g = window.spaceRunner as any, model = g.model;
    if (reset) model.invulnerability = 0;
    model.field.update = () => {};
    model.field.slots.forEach((slot: any) => { slot.active = false; slot.planned = undefined; });
    Object.assign(model.field.slots[0], {
      active: true, x: model.ship.x, y: model.ship.y, z: -.2, kind: 0, radius: 1, phase: 0, spin: 0,
    });
    g.loop.update(1 / 120);
    g.loop.render(0);
  }, resetProtection);
}

async function screenshot(page: Page, name: string) {
  const root = process.env.ALPHA_SCREENSHOTS;
  if (!root) return;
  await mkdir(root, { recursive: true });
  await page.evaluate(async () => { await document.fonts.ready; });
  await page.screenshot({ path: `${root}/${name}.png`, animations: 'disabled' });
}

async function inspectShip(page: Page, id: string) {
  await page.locator(`#hangar [data-preview=${id}]`).click();
  await page.waitForFunction(ship => (window.spaceRunner as any).world.showcase.shipId === ship, id, { polling: 50 });
  await draw(page);
}

test('real tutorial shards become reserve once, and replay, menu and reload keep that balance', async ({ page }) => {
  await boot(page, { tutorial: true });
  await page.locator('#launch').click();
  await page.keyboard.down('KeyD');
  await advance(page, { ticks: 32 });
  await page.keyboard.up('KeyD');
  expect((await advance(page, { distance: 215 })).energy).toBe(3);
  await expect(page.locator('#energy-count')).toHaveText('03');
  expect(await page.evaluate(key => localStorage.getItem(key), fleetKey)).toBeNull();
  const completed = await advance(page, { death: true });
  expect(completed.energy).toBeGreaterThanOrEqual(3);
  const save = () => page.evaluate(key => JSON.parse(localStorage.getItem(key) ?? '{}'), fleetKey);
  expect((await save()).reserve).toBe(completed.energy);
  await page.locator('#skip-destruction').click();
  await expect(page.locator('#result-gain')).toHaveText(`+${completed.energy} to reserve`);
  await expect(page.locator('#result-reserve')).toHaveText(`Reserve ${completed.energy}`);
  await screenshot(page, 'results-reserve-en');
  await page.locator('#replay').click();
  expect((await save()).reserve).toBe(completed.energy);
  expect((await advance(page, { death: true })).energy).toBe(0);
  await page.locator('#skip-destruction').click();
  await page.locator('#back-menu').click();
  expect((await save()).reserve).toBe(completed.energy);
  await page.reload();
  await expect(page.locator('#menu-reserve')).toHaveText(`◇ ${completed.energy}`, { timeout: 20_000 });
});

test('a pause restart discards collected shards from an unfinished run', async ({ page }) => {
  await boot(page, { tutorial: true });
  await page.locator('#launch').click();
  await page.keyboard.down('KeyD');
  await advance(page, { ticks: 32 });
  await page.keyboard.up('KeyD');
  expect((await advance(page, { distance: 170 })).energy).toBe(1);
  await page.locator('#pause').click();
  await page.locator('#restart-pause').click();
  await expect(page.locator('#energy-count')).toHaveText('00');
  expect(await page.evaluate(key => localStorage.getItem(key), fleetKey)).toBeNull();
});

test('menu arrows equip owned models, persist across reload and launch the selected ship', async ({ page }) => {
  await boot(page, { equipped: 'bastion', reserve: 7 });
  await expect(page.locator('#preview-status')).toHaveText('Equipped');
  await page.locator('#preview-prev').click();
  await expect(page.locator('#preview-ship')).toHaveText('Standard');
  await expect(page.locator('#preview-status')).toHaveText('Equipped');
  const save = () => page.evaluate(key => JSON.parse(localStorage.getItem(key)!), fleetKey);
  expect(await save()).toMatchObject({ equipped: 'standard', reserve: 7 });
  await page.locator('#preview-next').click();
  expect(await save()).toMatchObject({ equipped: 'bastion', reserve: 7 });
  await page.locator('#preview-next').click();
  await expect(page.locator('#preview-status')).toHaveText('Locked');
  await page.locator('#launch').click();
  await expect(page.locator('#hangar-ship')).toHaveText('Specter');
  await expect(page.locator('#hangar-action')).toBeDisabled();
  expect(await save()).toEqual({ equipped: 'bastion', owned: ['standard', 'bastion'], reserve: 7 });
  await page.keyboard.press('Escape');
  await page.reload();
  await expect(page.locator('#preview-status')).toHaveText('Equipped', { timeout: 20_000 });
  await expect(page.locator('#preview-ship')).toHaveText('Bastion');
  await page.locator('#launch').click();
  await expect(page.locator('#hull')).toHaveAttribute('aria-valuemax', '5');
  expect(await page.evaluate(() => (window.spaceRunner as any).model.shipId)).toBe('bastion');
});

test('late owned model cannot equip over a newer preview', async ({ page }) => {
  await page.addInitScript(key => localStorage.setItem(key, JSON.stringify({
    reserve: 15, owned: ['standard', 'bastion'], equipped: 'standard',
  })), fleetKey);
  let release!: () => void;
  const gate = new Promise<void>(resolve => { release = resolve; });
  await page.route('**/craft_speederD.glb', async route => { await gate; await route.continue(); });
  await boot(page);
  await page.locator('#preview-next').click();
  await expect(page.locator('#launch')).toBeDisabled();
  await page.locator('#preview-next').click();
  await expect(page.locator('#preview-status')).toHaveText('Available');
  release();
  await page.waitForFunction(() => (window.spaceRunner as any).fleetModels.ready('bastion'), null, { polling: 50 });
  await expect(page.locator('#preview-ship')).toHaveText('Specter');
  await page.locator('#launch').click();
  await expect(page.locator('#hangar-ship')).toHaveText('Specter');
  await expect(page.locator('#hangar-action')).toBeEnabled();
  expect(await page.evaluate(key => JSON.parse(localStorage.getItem(key)!), fleetKey))
    .toEqual({ reserve: 15, owned: ['standard', 'bastion'], equipped: 'standard' });
  await page.keyboard.press('Escape');
  await page.locator('#preview-next').click();
  await expect(page.locator('#preview-status')).toHaveText('Equipped');
  await page.locator('#launch').click();
  await expect(page.locator('#hull')).toHaveAttribute('aria-valuemax', '5');
});

test('menu fits both languages while previewing a locked ship without equipping it', async ({ page }) => {
  await boot(page);
  await page.locator('#preview-prev').click();
  await expect(page.locator('#preview-status')).toHaveText('Locked');
  await expect(page.locator('#preview-position')).toHaveText('03 / 03');
  for (const [width, height] of [[1920, 1080], [1366, 768], [390, 844], [844, 390]] as const) {
    await page.setViewportSize({ width, height });
    for (const lang of ['ru', 'en']) {
      await page.locator(`#menu [data-language=${lang}]`).click();
      const fits = await page.locator('#menu').evaluate(menu => {
        const rects = Array.from(menu.querySelectorAll('button, #preview-space, .preview-details, .menu-heading, .controls'),
          node => node.getBoundingClientRect());
        return menu.scrollWidth <= menu.clientWidth && menu.scrollHeight <= menu.clientHeight &&
          rects.every((a, i) => rects.slice(i + 1).every(b =>
            a.right <= b.left || b.right <= a.left || a.bottom <= b.top || b.bottom <= a.top));
      });
      expect(fits, `${lang} ${width}×${height}`).toBe(true);
    }
  }
  await page.locator('#open-hangar').click();
  await expect(page.locator('#hangar-action')).toBeDisabled();
  await page.keyboard.press('Escape');
  await expect(page.locator('#preview-ship')).toHaveText('Standard');
});

test('menu cycles real models and hangar purchase, equip, Escape and reload retain the selected ship', async ({ page }) => {
  const downloads: string[] = [];
  page.on('request', req => { if (/craft_speeder[BD]\.glb/.test(req.url())) downloads.push(req.url()); });
  await boot(page, { reserve: 9 });
  expect(downloads).toEqual([]);
  const preview = () => page.evaluate(() => {
    const g = window.spaceRunner as any;
    return { id: g.world.showcase.shipId, angle: g.world.showcase.turntable.rotation.y, visible: g.world.showcase.root.visible,
      canvases: document.querySelectorAll('canvas').length, model: g.world.showcase.turntable.children[0].name };
  });
  expect(await preview()).toMatchObject({ id: 'standard', model: 'asset:ship', visible: true, canvases: 1 });
  const angle = (await preview()).angle;
  await page.evaluate(() => (window.spaceRunner as any).loop.render(1 / 30));
  expect((await preview()).angle).not.toBe(angle);
  await screenshot(page, 'menu-standard-en');
  await expect(page.locator('#preview-position')).toHaveText('01 / 03');
  await page.locator('#preview-next').click();
  await expect.poll(async () => (await preview()).id).toBe('bastion');
  await draw(page);
  await expect(page.locator('#preview-position')).toHaveText('02 / 03');
  await expect(page.locator('#preview-hull')).toHaveText('5 hull points');
  await expect(page.locator('#preview-trait')).toContainText('12%');
  await screenshot(page, 'menu-bastion-en');
  await page.locator('#open-hangar').click();
  await draw(page);
  await expect(page.locator('#hangar-state')).toHaveText('Available');
  await expect(page.locator('#hangar-action')).toHaveText('Unlock for 9');
  await expect(page.locator('#hangar-action')).toBeEnabled();
  await screenshot(page, 'hangar-affordable-en');
  await page.locator('#hangar-action').click();
  await expect(page.locator('#hangar-balance')).toHaveText('◇ 0');
  await expect(page.locator('#hangar-state')).toHaveText('Owned');
  await screenshot(page, 'hangar-owned-en');
  await page.locator('#hangar-action').click();
  await expect(page.locator('#hangar-state')).toHaveText('Equipped');
  await screenshot(page, 'hangar-equipped-en');
  await inspectShip(page, 'specter');
  await expect(page.locator('#hangar-action')).toBeDisabled();
  await expect(page.locator('#hangar-note')).toHaveText('Collect 15 more to unlock.');
  await screenshot(page, 'hangar-insufficient-en');
  await page.keyboard.press('Escape');
  await expect(page.locator('#hangar')).toBeHidden();
  await expect(page.locator('#open-hangar')).toBeFocused();
  await expect(page.locator('#preview-ship')).toHaveText('Bastion');
  await expect(page.locator('#preview-status')).toHaveText('Equipped');
  expect(downloads).toHaveLength(2);
  await page.reload();
  await expect(page.locator('#preview-status')).toHaveText('Equipped', { timeout: 20_000 });
  expect(await preview()).toMatchObject({ id: 'bastion', model: 'asset:ship-bastion', canvases: 1 });
});

test('Bastion flies with five hull, reduced acceleration, staged damage and ship-attributed results', async ({ page }) => {
  await boot(page, { equipped: 'bastion' });
  await expect(page.locator('#preview-status')).toHaveText('Equipped');
  await page.locator('#launch').click();
  await expect(page.locator('#hull')).toHaveAttribute('aria-valuenow', '5');
  await expect(page.locator('#hull')).toHaveAttribute('aria-valuemax', '5');
  await expect(page.locator('#hull i:visible')).toHaveCount(5);
  await expect(page.locator('#phase-drive')).toBeHidden();
  await page.keyboard.down('KeyD');
  const flight = await advance(page, { ticks: 12 });
  await page.keyboard.up('KeyD');
  expect(flight.vx).toBeCloseTo(32 * .88 * 12 / 120, 8);
  await screenshot(page, 'flight-bastion-en');
  for (let hp = 4; hp >= 0; hp--) {
    await collide(page, true);
    await expect(page.locator('#hull')).toHaveAttribute('aria-valuenow', String(hp));
  }
  await expect(page.locator('#skip-destruction')).toBeVisible();
  await page.locator('#skip-destruction').click();
  await expect(page.locator('#result-ship')).toHaveText('Bastion');
  await screenshot(page, 'results-bastion-en');
  await page.locator('#replay').click();
  await expect(page.locator('#hull')).toHaveAttribute('aria-valuenow', '5');
});

test('Specter phase passes an actual collision, suppresses damage and freezes cooldown in pause', async ({ page }) => {
  await boot(page, { equipped: 'specter' });
  await expect(page.locator('#preview-status')).toHaveText('Equipped');
  await page.locator('#launch').click();
  await expect(page.locator('#hull')).toHaveAttribute('aria-valuemax', '2');
  await page.keyboard.press('KeyF');
  await expect(page.locator('#phase-drive')).toHaveAttribute('data-phase', 'active');
  await collide(page);
  await expect(page.locator('#hull')).toHaveAttribute('aria-valuenow', '2');
  await expect(page.locator('#damage')).toBeHidden();
  expect(await page.evaluate(() => {
    const g = window.spaceRunner as any;
    return { armedHazard: g.model.field.slots[0].active, hitSerial: g.model.hitSerial };
  })).toEqual({ armedHazard: true, hitSerial: 0 });
  await screenshot(page, 'flight-specter-phase-en');
  await page.locator('#pause').click();
  const remaining = () => page.evaluate(() => (window.spaceRunner as any).model.phaseCooldown);
  const before = await remaining();
  await page.keyboard.press('KeyF');
  await advance(page, { ticks: 60 });
  expect(await remaining()).toBe(before);
  await page.locator('#resume').click();
  await advance(page, { ticks: 184 });
  await expect(page.locator('#phase-drive')).toHaveAttribute('data-phase', 'cooldown');
  const charge = await page.locator('#phase-drive').evaluate(node => Number(getComputedStyle(node).getPropertyValue('--charge')));
  expect(charge).toBeGreaterThan(0);
  expect(charge).toBeLessThan(1);
  await collide(page);
  await expect(page.locator('#hull')).toHaveAttribute('aria-valuenow', '1');
  await screenshot(page, 'flight-specter-cooldown-en');
  await page.locator('#pause').click();
  await page.locator('#restart-pause').click();
  await expect(page.locator('#phase-drive')).toHaveAttribute('data-phase', 'ready');
  await expect(page.locator('#hull')).toHaveAttribute('aria-valuenow', '2');
});

test.describe('touch phase', () => {
  test.use({ isMobile: true, hasTouch: true, viewport: { width: 390, height: 844 }, locale: 'ru-RU' });
  test('Russian touch button activates phase while the steering zone stays playable', async ({ page }) => {
    await boot(page, { equipped: 'specter', tutorial: true });
    await expect(page.locator('#preview-ship')).toHaveText('Спектр');
    await expect(page.locator('#preview-status')).toHaveText('Выбран');
    await page.locator('#launch').tap();
    await expect(page.locator('#phase-drive-label')).toHaveText('Фазовый привод');
    await page.locator('#phase-drive').tap();
    await expect(page.locator('#phase-drive')).toHaveAttribute('data-phase', 'active');
    const cdp = await page.context().newCDPSession(page);
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: 130, y: 420 }] });
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: 200, y: 420 }] });
    expect((await advance(page, { ticks: 12 })).vx).toBeGreaterThan(0);
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    await draw(page);
    await screenshot(page, 'flight-specter-portrait-ru');
    await page.setViewportSize({ width: 932, height: 430 });
    await draw(page);
    await expect(page.locator('#phase-drive')).toBeInViewport({ ratio: 1 });
    await screenshot(page, 'flight-specter-landscape-ru');
  });
});

for (const locale of ['en-US', 'ru-RU']) {
  for (const mobileMode of [false, true]) {
    test.describe(`${locale} ${mobileMode ? 'touch' : 'desktop'} layout`, () => {
      test.use({ locale, isMobile: mobileMode, hasTouch: mobileMode, reducedMotion: 'reduce' });
      test('menu, hangar and preview controls fit the required viewport matrix', async ({ page }) => {
        await boot(page, { reserve: 15 });
        for (const [width, height] of mobileMode ? mobile : desktop) {
          await page.setViewportSize({ width, height });
          await draw(page);
          await expect(page.locator('#launch')).toBeInViewport({ ratio: 1 });
          for (const id of ['preview-prev', 'preview-next', 'open-hangar']) await expect(page.locator(`#${id}`)).toBeInViewport({ ratio: 1 });
          const clips = await page.evaluate(() => {
            const rect = (id: string) => document.getElementById(id)!.getBoundingClientRect();
            const a = rect('menu-fleet'), b = rect('launch');
            return a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top;
          });
          expect(clips, `menu overlap at ${width}×${height}`).toBe(false);
          await screenshot(page, `menu-${width}x${height}-${locale.slice(0, 2)}`);
          await page.locator('#open-hangar').click();
          await inspectShip(page, 'specter');
          await expect(page.locator('#hangar-action')).toBeEnabled();
          const bounds = await page.locator('#hangar').evaluate(dialog => {
            const rect = dialog.getBoundingClientRect();
            return { within: rect.left >= 0 && rect.right <= innerWidth + 1 && rect.top >= 0 && rect.bottom <= innerHeight + 1,
              overflowX: dialog.scrollWidth > dialog.clientWidth };
          });
          expect(bounds).toEqual({ within: true, overflowX: false });
          await expect(page.locator('#hangar-action')).toBeInViewport({ ratio: 1 });
          await screenshot(page, `hangar-${width}x${height}-${locale.slice(0, 2)}`);
          await page.locator('#hangar-close').click();
          await expect(page.locator('#preview-status')).toHaveText(locale === 'ru-RU' ? 'Выбран' : 'Equipped');
        }
      });
    });
  }
}
