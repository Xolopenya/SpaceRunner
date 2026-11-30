import { defineConfig } from '@playwright/test';

const devPort = Number(process.env.PLAYWRIGHT_DEV_PORT ?? 5173);
if (!Number.isInteger(devPort) || devPort < 1 || devPort > 65535) throw new RangeError('Invalid Playwright dev-server port');
const devURL = `http://127.0.0.1:${devPort}`;

export default defineConfig({
  testDir: './tests/browser',
  timeout: 30_000,
  workers: 1,
  fullyParallel: false,
  reporter: process.env.REVIEW_RESULT_DIR ? [['list'], ['json', { outputFile: `${process.env.REVIEW_RESULT_DIR}/browser-results.json` }]] : 'list',
  use: {
    channel: process.env.PLAYWRIGHT_CHANNEL || 'chrome',
    headless: true,
    baseURL: devURL,
    viewport: { width: 1280, height: 800 },
    screenshot: 'only-on-failure',
    trace: 'retain-on-failure',
  },
  projects: [
    { name: 'telemetry', testMatch: 'telemetry.spec.ts', timeout: 120_000 },
    { name: 'progression', testMatch: 'progression.spec.ts', timeout: 120_000 },
    { name: 'fleet', testMatch: 'fleet.spec.ts', timeout: 120_000 },
    { name: 'localization', testMatch: 'localization.spec.ts', timeout: 120_000 },
    { name: 'boundary', testMatch: 'boundary.spec.ts', timeout: 120_000 },
    { name: 'onboarding', testMatch: 'onboarding.spec.ts', timeout: 90_000 },
    { name: 'results', testMatch: 'results.spec.ts', timeout: 90_000 },
    { name: 'shard-trails', testMatch: 'shard-trails.spec.ts', timeout:90_000 },
    { name: 'sample-guidance', testMatch: 'sample-guidance.spec.ts', timeout:90_000 },
    { name: 'damage', testMatch: 'damage.spec.ts', timeout: 90_000 },
    { name: 'feedback', testMatch: 'feedback.spec.ts', timeout: 90_000 },
    { name: 'visuals', testMatch: 'visuals.spec.ts', timeout: 120_000 },
    { name: 'integrated', testMatch: 'integrated.spec.ts', timeout: 120_000 },
    { name: 'camera', testMatch: 'camera.spec.ts', timeout: 90_000 },
    { name: 'ship-compound', testMatch: 'ship-compound.spec.ts', timeout: 90_000 },
    { name: 'collectibles', testMatch: 'collectibles.spec.ts', timeout: 90_000 },
    { name: 'adaptive-homing', testMatch: 'adaptive-homing.spec.ts', timeout: 120_000 },
    { name: 'target-lock', testMatch: 'target-lock.spec.ts', timeout: 120_000 },
    { name: 'mine-motion', testMatch: 'mine-motion.spec.ts', timeout: 120_000 },
    { name: 'moving-mine', testMatch: 'moving-mine.spec.ts', timeout: 120_000 },
    { name: 'mixed-flow', testMatch: 'mixed-flow.spec.ts', timeout: 120_000 },
    { name: 'structure-variants', testMatch: 'structure-variants.spec.ts', timeout: 90_000 },
    { name: 'large-structure', testMatch: 'large-structure.spec.ts', timeout: 90_000 },
    { name: 'pressure', testMatch: 'pressure.spec.ts', timeout: 90_000 },
    { name: 'runtime', testMatch: 'runtime.spec.ts', timeout: 90_000 },
    { name: 'desktop', testMatch: 'desktop.spec.ts' },
    { name: 'readability', testMatch: 'readability.spec.ts' },
    { name: 'vfx', testMatch: 'vfx.spec.ts' },
    { name: 'audio', testMatch: 'audio.spec.ts' },
    { name: 'touch', testMatch: 'touch.spec.ts', use: { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 } },
    { name: 'production', testMatch: 'production.spec.ts', use: { baseURL: 'http://127.0.0.1:4173' } },
    { name: 'ui', testMatch: 'ui.spec.ts', use: { viewport: { width: 1440, height: 900 } } },
  ],
  webServer: [
    { command: `npm run dev -- --port ${devPort} --strictPort`, url: devURL, reuseExistingServer: true },
    { command: 'npm run preview -- --port 4173 --strictPort', url: 'http://127.0.0.1:4173', reuseExistingServer: true },
  ],
});
