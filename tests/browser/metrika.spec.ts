import { expect, test } from '@playwright/test';

test('statistics choice and a short flight work with the Metrica tag blocked', async ({ page }, testInfo) => {
  const tagRequests: string[] = [];
  const diagnostics: string[] = [];
  const pageErrors: string[] = [];
  page.on('pageerror', error => pageErrors.push(error.message));
  page.on('console', message => {
    if (message.type() === 'debug' && message.text().startsWith('[Metrica ')) diagnostics.push(message.text());
  });
  const cdp = await page.context().newCDPSession(page);
  await cdp.send('Network.enable');
  await cdp.send('Network.setBlockedURLs', { urls: ['https://mc.yandex.ru/*'] });
  page.on('request', request => {
    if (new URL(request.url()).hostname === 'mc.yandex.ru') tagRequests.push(request.url());
  });
  await page.addInitScript(() => {
    // Drive only the few fixed steps needed for an actual pickup and fatal collision.
    window.requestAnimationFrame = () => 0;
  });
  await page.goto('/?debug=integrated&telemetry=1&seed=42&tutorial=0&metrika=1', { waitUntil: 'commit' });
  await expect(page.locator('#launch')).toBeVisible({ timeout: 25_000 });
  await expect(page.locator('#statistics-heading')).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(page.locator('#launch')).toBeFocused();
  await page.locator('#menu [data-language="ru"]').click();
  await page.locator('#statistics').click();
  await expect(page.locator('#statistics-heading')).toHaveText('Игровая статистика');
  await expect(page.locator('#statistics-allow')).toHaveText('Разрешить статистику');
  await page.keyboard.press('Escape');
  await expect(page.locator('#statistics')).toBeFocused();
  await page.locator('#menu [data-language="en"]').click();
  await page.locator('#statistics').click();
  await expect(page.locator('#statistics-allow')).toHaveText('Allow statistics');
  await page.evaluate(() => { (window.spaceRunner as any).loop.render(1 / 60); });
  await page.screenshot({ path: testInfo.outputPath('statistics-notice.png') });
  expect(tagRequests).toEqual([]);
  await page.locator('#statistics-decline').click();
  await page.reload({ waitUntil: 'commit' });
  await expect(page.locator('#launch')).toBeVisible({ timeout: 25_000 });
  await expect(page.locator('#statistics-allow')).toBeHidden();
  expect(await page.evaluate(() => localStorage.getItem('space-runner.statistics.v1'))).toBe('decline');
  expect(tagRequests).toEqual([]);
  await page.locator('#statistics').click();
  const failed = page.waitForEvent('requestfailed', request => request.url().includes('mc.yandex.ru/metrika/tag.js'));
  await page.locator('#statistics-allow').click();
  expect((await failed).failure()?.errorText).toMatch(/^(?:inspector|net::ERR_BLOCKED_BY_CLIENT)$/);
  expect(await page.evaluate(() => localStorage.getItem('space-runner.statistics.v1'))).toBe('allow');
  await page.locator('#launch').click();
  await expect(page.locator('#game')).toHaveAttribute('data-state', 'PLAYING');
  await page.evaluate(() => {
    const game = window.spaceRunner as any;
    const model = game.model;
    const field = model.field;
    field.update = () => {};
    for (const slot of field.slots) slot.active = false;
    Object.assign(model.fragments.slots[0], { state: 'active', proposal: { id: 'metrika-smoke', section: 0,
      anchor: 'controlled', situation: 'debris', x: model.ship.x, y: model.ship.y,
      passDistance: model.distance + model.speed / 240 } });
    game.loop.update(1 / 120);
    game.loop.render(1 / 60);
    if (model.fragments.count !== 1) throw Error('Shard was not collected');
    for (let hit = 0; hit < 3; hit++) {
      Object.assign(field.slots[0], { active: true, x: model.ship.x, y: model.ship.y,
        z: -.2, radius: 1, kind: 0, planned: undefined, spin: 0, phase: 0 });
      model.invulnerability = 0;
      game.loop.update(1 / 120);
      game.loop.render(1 / 60);
    }
  });
  await page.locator('#skip-destruction').click();
  await expect(page.locator('#final-energy')).toHaveText('01');
  await page.screenshot({ path: testInfo.outputPath('flight-results.png') });
  await page.locator('#replay').click();
  await expect(page.locator('#game')).toHaveAttribute('data-state', 'PLAYING');
  expect(diagnostics.map(message => message.match(/\] (\w+)/)?.[1]))
    .toEqual(['run_started', 'shard_collected', 'run_ended', 'run_restarted', 'run_started']);
  const local = await page.evaluate(() => window.spaceRunnerTelemetry!.snapshot());
  expect(local.runs.map(run => run.runId)).toEqual([`${local.session.sessionId}/1`, `${local.session.sessionId}/2`]);
  expect(local.events.filter(event => event.event === 'run_ended')).toHaveLength(1);
  expect(tagRequests).toEqual(['https://mc.yandex.ru/metrika/tag.js?id=114791796']);
  expect(pageErrors).toEqual([]);
});
