import { expect, test } from '@playwright/test';

/**
 * ホーム画面の最低限の動作確認（Sprint 1）。
 *
 * 前提：別シェルで以下のいずれかが起動していること。
 *   - 開発サーバー: `npx expo start --web`（http://localhost:8081）
 *   - 本番ビルド: `npm run build:web && npx serve dist -l 4173`
 * baseURL は playwright.config.ts または PLAYWRIGHT_BASE_URL で指定。
 */

test('home screen renders Hello, World!', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByText('Hello, World!')).toBeVisible({ timeout: 15_000 });
  // RapidReading2 はヘッダー（h1）と他に複数出る可能性があるため first()
  await expect(page.getByText('RapidReading2').first()).toBeVisible();
});

test('home screen shows sprint roadmap card', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByText('実装スプリント')).toBeVisible({ timeout: 15_000 });
  await expect(page.getByText('Sprint 3 で RSVP（高速逐次表示）')).toBeVisible();
});
