import { defineConfig, devices } from '@playwright/test';

/**
 * Playwright 設定（Web ビルド向け、Evaluator 用）。
 *
 * - 開発時：`npx expo start --web`（http://localhost:8081）に対して回す
 * - CI/本番検証：`npx expo export -p web` で生成した `dist/` を
 *   `npx serve dist -l 4173` 等で配信し、`baseURL` を切り替える
 *
 * 既定では `http://localhost:8081` を見る。`PLAYWRIGHT_BASE_URL` で上書き可。
 */

const PORT = Number(process.env.PLAYWRIGHT_PORT ?? 8081);
const BASE_URL = process.env.PLAYWRIGHT_BASE_URL ?? `http://localhost:${PORT}`;

export default defineConfig({
  testDir: './e2e',
  timeout: 30_000,
  expect: { timeout: 5_000 },
  fullyParallel: true,
  retries: 0,
  reporter: 'list',
  use: {
    baseURL: BASE_URL,
    trace: 'on-first-retry',
    headless: true,
  },
  projects: [
    {
      name: 'chromium',
      use: { ...devices['Desktop Chrome'] },
    },
    {
      // モバイル想定はネイティブ実機での Detox / Maestro を v2 で計画しているため、
      // ここでは WebKit 依存を避け Chromium ベースの Pixel 5 で 375/360 のレスポンシブ確認のみを行う。
      // （iPhone 13 デバイスプロファイルは WebKit を要求しブラウザインストールが必須となる）
      name: 'mobile-pixel',
      use: { ...devices['Pixel 5'] },
    },
  ],
});
