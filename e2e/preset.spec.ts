import { expect, test } from '@playwright/test';

/**
 * Sprint 4: 「3 分お試し」プリセットセッションの主要動線。
 *
 * 前提：別シェルで `npm run web` または `npx serve dist -l 4173` が起動していること。
 */

test('ホームに「3 分お試し」プリセットカードが表示される', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByTestId('home-preset-card-try-3min')).toBeVisible({
    timeout: 15_000,
  });
  await expect(page.getByTestId('home-preset-start-try-3min')).toBeVisible();
  await expect(page.getByTestId('home-preset-detail-try-3min')).toBeVisible();
});

test('「詳細」ボタンで Sheet が開きステップ一覧が見える', async ({ page }) => {
  await page.goto('/');
  await page.getByTestId('home-preset-detail-try-3min').click();
  await expect(page.getByTestId('home-preset-sheet')).toBeVisible();
  await expect(page.getByTestId('home-preset-sheet-step-0')).toBeVisible();
  await expect(page.getByTestId('home-preset-sheet-step-1')).toBeVisible();
  await expect(page.getByTestId('home-preset-sheet-start')).toBeVisible();
  // キャンセルで閉じる
  await page.getByTestId('home-preset-sheet-cancel').click();
  await expect(page.getByTestId('home-preset-sheet-step-0')).toBeHidden();
});

test('Sheet から「開始する」でも実行画面に遷移できる', async ({ page }) => {
  await page.goto('/');
  await page.getByTestId('home-preset-detail-try-3min').click();
  await page.getByTestId('home-preset-sheet-start').click();
  // Sprint 7：「3 分お試し」は眼筋から始まる
  await expect(page.getByTestId('rsvp-countdown-root')).toBeVisible({ timeout: 8_000 });
});
