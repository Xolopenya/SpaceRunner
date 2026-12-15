import { test as rawTest, type Page } from '@playwright/test';
import { mkdir, writeFile } from 'node:fs/promises';
import { test, expect } from './helpers';

const viewports = {
  desktop: [[1920, 1080], [1366, 768], [1280, 720], [1024, 600], [800, 450], [667, 320]],
  touch: [[390, 844], [360, 800], [932, 430], [768, 1024]],
} as const;

async function boot(page: Page, { tutorial = 0, best, denied = false }: { tutorial?: number; best?: number; denied?: boolean } = {}) {
  await page.addInitScript(({ best, denied }) => {
    window.requestAnimationFrame = () => 0;
    window.cancelAnimationFrame = () => {};
    if (best !== undefined) localStorage.setItem('space-runner.best.v1', String(best));
    if (denied) Object.defineProperty(window, 'localStorage', { get() { throw new DOMException('Blocked', 'SecurityError'); } });
  }, { best, denied });
  await page.goto(`/?debug=integrated&seed=42&tutorial=${tutorial}`);
  await expect(page.locator('#menu')).toBeVisible({ timeout: 20_000 });
  await page.waitForFunction(() => !!window.spaceRunner, null, { polling: 50 });
  await advance(page, 0);
}

async function shot(page: Page, name: string, locale: string) {
  const directory = process.env.ALPHA_SCREENSHOTS;
  if (!directory) return;
  await mkdir(directory, { recursive: true });
  await page.evaluate(async () => { await document.fonts.ready; });
  await page.screenshot({ path: `${directory}/${name}-${locale}.png`, animations: 'disabled' });
}

/** Advance the original loop at matched simulation ticks, drawing the real scene at the capture point. */
async function advance(page: Page, target: number | 'damage' | 'critical' | 'end', ticks = 0) {
  return page.evaluate(({ target, ticks }) => {
    const game = window.spaceRunner as any;
    const model = game.model;
    const render = game.world.renderer.render;
    const reached = (tick: number) => {
      if (ticks) return tick >= ticks;
      if (target === 'damage') return model.hull < 3;
      if (target === 'critical') return model.hull < 2;
      if (target === 'end') return model.state === 'GAME_OVER';
      return model.distance >= target;
    };
    game.world.renderer.render = () => {};
    try {
      for (let tick = 0; tick < 12000 && !reached(tick) && model.state === 'PLAYING'; tick += 2) {
        game.loop.update(1 / 120);
        game.loop.update(1 / 120);
        game.loop.render(1 / 60);
      }
      if (!ticks && !reached(0)) throw new Error(`Route did not reach ${target}`);
    } finally {
      game.world.renderer.render = render;
      game.loop.render(0);
    }
    return { distance: model.distance, hull: model.hull, score: model.score, energy: model.fragments.count };
  }, { target, ticks });
}

async function verifyLayout(page: Page, scope: string) {
  const issues = await page.locator(scope).evaluate(root => {
    const visible = (el: Element) => el.getClientRects().length > 0;
    const issues: string[] = [];
    const frame = document.getElementById('game')!.getBoundingClientRect();
    const bounds = root instanceof HTMLDialogElement ? root.getBoundingClientRect() : frame;
    const outside = (rect: DOMRect) => rect.left < bounds.left - 1 || rect.right > bounds.right + 1
      || rect.top < bounds.top - 1 || rect.bottom > bounds.bottom + 1;
    for (const target of root.querySelectorAll('button, input')) {
      if (!visible(target)) continue;
      const rect = target.getBoundingClientRect();
      if (rect.width < 44 || rect.height < 44 || outside(rect)) issues.push(`control ${target.id || target.textContent}: ${JSON.stringify(rect.toJSON())}`);
    }
    const text = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    while (text.nextNode()) {
      const node = text.currentNode;
      if (!node.textContent?.trim() || !node.parentElement || !visible(node.parentElement)) continue;
      const range = document.createRange();
      range.selectNodeContents(node);
      if ([...range.getClientRects()].some(outside)) issues.push(`text ${node.textContent}`);
    }
    return issues;
  });
  expect(issues, `${scope} at ${JSON.stringify(page.viewportSize())}`).toEqual([]);
}

async function drawResized(page: Page, width: number, height: number) {
  await page.setViewportSize({ width, height });
  await page.waitForFunction(() => {
    const canvas = document.getElementById('flight')!.getBoundingClientRect();
    return Math.abs(window.spaceRunner!.world.camera.aspect - canvas.width / canvas.height) < 1e-6;
  }, null, { polling: 50 });
  await advance(page, 0);
}

test('a menu selection updates immediately, retains focus and persists without an English startup flash', async ({ page }) => {
  await page.addInitScript(() => {
    // Keep this reload fixture silent. The separate Audio scenario exercises the live graph.
    localStorage.setItem('space-runner.audio.v1', JSON.stringify({ master: .65, music: .35, sfx: .75, muted: true }));
    const headings: string[] = [];
    (window as any).loadingHeadings = headings;
    new MutationObserver(() => {
      const heading = document.getElementById('loading-title')?.textContent;
      if (heading && headings.at(-1) !== heading) headings.push(heading);
    }).observe(document, { subtree: true, childList: true });
  });
  await page.addInitScript(() => localStorage.setItem('space-runner.statistics.v1', 'decline'));
  await boot(page);
  await expect(page.locator('#launch')).toHaveText(/Launch run/);
  const currentDocument = await page.evaluate(() => performance.timeOrigin);
  const russian = page.locator('#menu [data-language=ru]');
  await russian.focus();
  await page.keyboard.press('Enter');
  await expect(russian).toBeFocused();
  await expect(russian).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('#launch')).toHaveText(/Начать забег/);
  await expect(page.locator('html')).toHaveAttribute('lang', 'ru');
  expect(await page.evaluate(() => performance.timeOrigin)).toBe(currentDocument);
  await page.reload();
  await expect(page.locator('#launch')).toHaveText(/Начать забег/);
  expect(await page.evaluate(() => (window as any).loadingHeadings)).toEqual(['Готовимся к полёту.']);
  await page.locator('#menu [data-language=en]').click();
  await expect(page.locator('#launch')).toHaveText(/Launch run/);
  await page.reload();
  await expect(page.locator('#launch')).toHaveText(/Launch run/);
});

test('blocked storage still supports live switching', async ({ page }) => {
  await boot(page, { denied: true });
  await page.locator('#menu [data-language=ru]').click();
  await expect(page.locator('#launch')).toHaveText(/Начать забег/);
  await page.locator('#menu [data-language=en]').click();
  await expect(page.locator('#launch')).toHaveText(/Launch run/);
});

test('paused Audio switch preserves focus, audio values, input and active tutorial state', async ({ page }) => {
  await boot(page, { tutorial: 1 });
  await page.locator('#launch').click();
  await advance(page, 30);
  await page.locator('#pause').click();
  const opener = page.locator('#paused [data-sound-open]');
  await opener.click();
  await page.locator('#sound-music').fill('27');
  const fingerprint = () => page.evaluate(() => {
    const game = window.spaceRunner as any;
    const timing = new Set(['ms', 'maxMs', 'preparationMs', 'schedulerMs', 'maxChunkMs']);
    return {
      model: JSON.stringify(game.model, (key, value) => timing.has(key) ? undefined : value),
      audio: game.audio.settings,
      move: { ...game.input.axis },
      dom: document.getElementsByTagName('*').length,
      listeners: game.model.events.subscriberCount,
      pickup: game.ui.pickupAt,
      phaseAt: game.ui.phaseAt,
    };
  });
  const before = await fingerprint();
  const russian = page.locator('dialog [data-language=ru]');
  await russian.focus();
  await page.keyboard.press('Space');
  await expect(russian).toBeFocused();
  await expect(page.locator('#sound-title')).toHaveText('Звук');
  await expect(page.locator('#onboarding .lesson-dodge .desktop-control')).toContainText('УКЛОНЯЙТЕСЬ');
  await expect(page.locator('#sound-music')).toHaveValue('27');
  await page.keyboard.press('KeyP');
  await page.keyboard.press('KeyW');
  expect(await fingerprint()).toEqual(before);
  await page.keyboard.press('Escape');
  await expect(opener).toBeFocused();
  await expect(page.locator('#game')).toHaveAttribute('data-state', 'PAUSED');
  await page.locator('#resume').click();
  await advance(page, 31);
  await expect(page.locator('#onboarding')).toHaveAttribute('data-step', 'dodge');
  await expect(page.locator('.lesson-dodge .desktop-control')).toHaveText(/УКЛОНЯЙТЕСЬ/);
});

for (const language of ['en', 'ru'] as const) {
  const ru = language === 'ru';
  const locale = ru ? 'ru-RU' : 'en-GB';
  const modes = { locale, viewport: { width: 1280, height: 720 }, reducedMotion: 'reduce' as const };
  test.describe(language, () => {
    test.use(modes);

    test('first launch, settings, HUD, damage, phase and record navigation', async ({ page }) => {
      await boot(page, { best: 400 });
      await expect(page.locator('html')).toHaveAttribute('lang', language);
      await expect(page.locator('#menu-title')).toHaveAccessibleName('Space Runner');
      await expect(page.locator('#menu-title > span').first()).toHaveText('SPACE');
      await expect(page.locator('#menu-title > span').last()).toHaveText('RUNNER');
      await expect(page).toHaveTitle('Space Runner');
      await shot(page, 'menu', language);
      await page.keyboard.press('Tab');
      await expect(page.locator('#menu [data-sound-open]')).toBeFocused();
      await shot(page, 'settings-entry', language);
      await page.keyboard.press('Enter');
      await expect(page.locator('#sound-title')).toHaveText(ru ? 'Звук' : 'Audio');
      await expect(page.locator(`dialog [data-language=${language}]`)).toHaveAttribute('aria-pressed', 'true');
      await shot(page, 'audio-settings', language);
      await page.keyboard.press('Escape');
      await page.locator('#launch').click();
      await advance(page, 75);
      await expect(page.locator('#phase-label')).toHaveAttribute('data-flight-phase', '1');
      await expect(page.locator('#phase-label')).toHaveText(ru ? 'Начальный сектор' : 'Early Sector');
      await expect(page.locator('#telemetry')).toHaveText(ru ? /\d+ м\/с/ : /\d+ m\/s/);
      await shot(page, 'hud', language);
      await advance(page, 501);
      await expect(page.locator('#phase-label')).toHaveAttribute('data-flight-phase', '2');
      await expect(page.locator('#phase-label')).toHaveText(ru ? 'Начальный сектор' : 'Early Sector');
      await expect(page.locator('#phase-notice')).toHaveText(ru ? 'Впереди ускорение' : 'Faster flight ahead');
      await expect(page.locator('#phase-notice')).toBeVisible();
      await shot(page, 'phase', language);
      expect((await advance(page, 'damage')).hull).toBe(2);
      await expect(page.locator('#damage')).toBeVisible();
      await expect(page.locator('#damage-title')).toHaveText(ru ? 'Повреждение корпуса' : 'Hull hit');
      await shot(page, 'damage', language);
      expect((await advance(page, 'critical')).hull).toBe(1);
      await expect(page.locator('#damage-title')).toHaveText(ru ? 'Критический урон' : 'Critical hull damage');
      await shot(page, 'critical', language);
      await page.locator('#pause').click();
      await expect(page.locator('#pause-reason')).toHaveText(ru ? 'Полёт на паузе.' : 'Your flight is paused.');
      await shot(page, 'pause', language);
      await page.locator('#paused [data-sound-open]').click();
      await shot(page, 'paused-settings', language);
      await page.keyboard.press('Escape');
      await page.locator('#resume').click();
      expect((await advance(page, 'end')).score).toBe(868);
      await expect(page.locator('#skip-destruction')).toContainText(ru ? 'К результатам' : 'Skip to results');
      await page.locator('#skip-destruction').click();
      await expect(page.locator('#new-record')).toHaveText(ru ? 'НОВЫЙ РЕКОРД' : 'NEW PERSONAL BEST');
      await expect(page.locator('#record-comparison')).toHaveText(ru ? 'Прежний рекорд · 400 м' : 'Previous best · 400 m');
      await expect(page.locator('#seed')).toHaveText(ru ? 'Маршрут 42' : 'Route 42');
      await shot(page, 'new-record', language);
      await page.locator('#replay').click();
      expect((await advance(page, 'end')).score).toBe(868);
      await page.locator('#skip-destruction').click();
      await expect(page.locator('#new-record')).toBeHidden();
      await expect(page.locator('#over-title')).toHaveText(ru ? 'Полёт окончен.' : 'End of flight.');
      await shot(page, 'normal-results', language);
      await page.locator('#back-menu').click();
      await expect(page.locator('#launch')).toBeFocused();
      await expect(page.locator('#menu-best')).toHaveText('868');
    });

    test('onboarding copy matches the active language, including the real energy pickup', async ({ page }) => {
      await boot(page, { tutorial: 1 });
      await page.locator('#launch').click();
      await page.keyboard.down('KeyD');
      await advance(page, 0, 32);
      await page.keyboard.up('KeyD');
      await advance(page, 75);
      await expect(page.locator('#lesson-step')).toHaveText('01 / 02');
      await expect(page.locator('.lesson-dodge .desktop-control')).toHaveText(ru ? /УКЛОНЯЙТЕСЬ/ : /DODGE THE DEBRIS/);
      await shot(page, 'tutorial-dodge', language);
      expect((await advance(page, 145)).hull).toBe(3);
      await expect(page.locator('#lesson-step')).toHaveText('02 / 02');
      await expect(page.locator('.lesson-collect strong')).toHaveText(ru ? 'СОБИРАЙТЕ ЭНЕРГООСКОЛКИ' : 'COLLECT ENERGY SHARDS');
      await shot(page, 'tutorial-collect', language);
      expect((await advance(page, 168)).energy).toBe(1);
      await expect(page.locator('#energy-block')).toHaveAttribute('data-pulse', 'true');
      await expect(page.locator('#energy-plus')).toHaveText('+1');
      await shot(page, 'energy-pickup', language);
      expect((await advance(page, 250)).energy).toBe(3);
      await expect(page.locator('#onboarding')).toBeHidden();
      expect(await page.evaluate(() => localStorage.getItem('space-runner.onboarding.v1'))).toBe('1');
    });

    for (const mode of ['desktop', 'touch'] as const) {
      test.describe(mode, () => {
        test.use({ isMobile: mode === 'touch', hasTouch: mode === 'touch' });
        test('translated controls and text fit through the viewport matrix', async ({ page }) => {
          await boot(page, { best: 123456789, tutorial: 1 });
          const matrix = viewports[mode];
          const check = async (scope: string, label: string, longDistance?: number) => {
            for (const [width, height] of matrix) {
              await drawResized(page, width, height);
              if (longDistance) {
                // Exercise a long readout using the actual HUD, then give the model its original distance back.
                await page.evaluate(distance => {
                  const game = window.spaceRunner as any;
                  const original = game.model.distance;
                  game.model.distance = distance;
                  try { game.ui.update(game.model); }
                  finally { game.model.distance = original; }
                }, longDistance);
                await expect(page.locator('#distance')).toHaveText(longDistance.toLocaleString(ru ? 'ru-RU' : 'en-US'));
              }
              await verifyLayout(page, scope);
              await shot(page, `matrix-${width}x${height}-${label}`, language);
            }
          };
          await check('#menu', 'menu');
          await expect(page.locator('#menu .steer .' + (mode === 'touch' ? 'touch-control' : 'desktop-control'))).toBeVisible();
          await page.locator('#menu [data-sound-open]').click();
          await check('#sound-settings', 'audio');
          await page.keyboard.press('Escape');
          if (mode === 'touch') await page.locator('#launch').tap();
          else await page.locator('#launch').click();
          await advance(page, 75);
          await check('#onboarding', 'onboarding');
          await check('#hud', 'hud');
          await check('#hud', 'long-distance', 1_234_567_890);
          await advance(page, 0);
          await page.locator('#pause').click();
          await check('#paused', 'pause');
          await page.locator('#paused [data-sound-open]').click();
          await verifyLayout(page, '#sound-settings');
          await page.keyboard.press('Escape');
          await page.locator('#resume').click();
          await advance(page, 'end');
          await page.locator('#skip-destruction').click();
          await check('#game-over', 'results');
        });
      });
    }
  });
}

rawTest('Russian asset failure has localized retry and retains ordinary recovery', async ({ browser }) => {
  const context = await browser.newContext({ locale: 'ru-RU' });
  try {
    const page = await context.newPage();
    await page.route('**/meteor_half.glb', route => route.fulfill({ status: 404, body: 'Missing model fixture' }));
    await page.goto('/?tutorial=0');
    await expect(page.locator('#loading-message')).toContainText('Не удалось загрузить модели');
    await expect(page.locator('#retry')).toHaveAccessibleName('Повторить загрузку');
    await page.unroute('**/meteor_half.glb');
    await page.locator('#retry').click();
    await expect(page.locator('#launch')).toHaveText(/Начать забег/);
  } finally {
    await context.close();
  }
});

test('repeated switching, settings, restart, result and return preserve lifecycle counters', async ({ page }) => {
  await boot(page);
  const cdp = await page.context().newCDPSession(page);
  const counts = async () => {
    // CDP counts unreachable automation and browser objects until collection.
    await cdp.send('HeapProfiler.collectGarbage');
    const { metrics } = await cdp.send('Performance.getMetrics');
    return {
      dom: await page.locator('*').count(),
      listeners: metrics.find(metric => metric.name === 'JSEventListeners')?.value,
      modelSubscribers: await page.evaluate(() => window.spaceRunner!.model.events.subscriberCount),
    };
  };
  await cdp.send('Performance.enable');
  const receipts = [];
  for (let i = 0; i < 5; i++) {
    await page.locator('#menu [data-language=ru]').click();
    await page.locator('#launch').click();
    await page.locator('#pause').click();
    await page.locator('#paused [data-sound-open]').click();
    await page.locator('dialog [data-language=en]').click();
    await page.keyboard.press('Escape');
    await page.locator('#restart-pause').click();
    expect((await advance(page, 'end')).score).toBe(868);
    await page.locator('#skip-destruction').click();
    await page.locator('#back-menu').click();
    receipts.push(await counts());
  }
  // The first cycle initializes audio and browser resources. Subsequent cycles must be flat.
  expect(receipts.slice(1)).toEqual(Array(4).fill(receipts[0]));
  expect(receipts[0]?.listeners).toBeGreaterThan(0);
  if (process.env.ALPHA_SCREENSHOTS) {
    await mkdir(process.env.ALPHA_SCREENSHOTS, { recursive: true });
    await writeFile(`${process.env.ALPHA_SCREENSHOTS}/../lifecycle.json`, JSON.stringify(receipts, null, 2) + '\n');
  }
});
