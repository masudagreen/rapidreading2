import { expect, test } from '@playwright/test';

/**
 * Sprint 4: チャンク読み訓練の主要動線。
 *
 * 前提：別シェルで `npm run web` または `npx serve dist -l 4173` が起動していること。
 */

test('ホームから「チャンク読み訓練を開始」ボタンで設定画面に遷移できる', async ({ page }) => {
  await page.goto('/');
  const startBtn = page.getByTestId('home-start-chunk');
  await expect(startBtn).toBeVisible({ timeout: 15_000 });
  await startBtn.click();

  await expect(page.getByTestId('chunk-setup-root')).toBeVisible();
  await expect(page.getByTestId('chunk-size-segmented')).toBeVisible();
  await expect(page.getByTestId('chunk-cpm-stepper')).toBeVisible();
  await expect(page.getByTestId('chunk-fontsize-segmented')).toBeVisible();
  await expect(page.getByTestId('chunk-metronome-toggle')).toBeVisible();
  await expect(page.getByTestId('chunk-start-button')).toBeVisible();
  await expect(page.getByTestId('chunk-preview')).toBeVisible();
});

test('チャンクサイズ SegmentedControl で 4 文節に切り替えられる', async ({ page }) => {
  await page.goto('/training/chunk');
  await page.getByTestId('chunk-size-segmented-4').click();
  // プレビューが更新される（4 文節 ≒ より長いテキスト）
  await expect(page.getByTestId('chunk-preview-text')).toBeVisible();
});

test('開始ボタン → カウントダウン → 訓練画面 → 終了 → サマリー画面（機能 14）', async ({ page }) => {
  // Sprint 5 で訓練終了 → 中断時はレビューを飛ばしサマリー直行に変更。
  await page.goto('/training/chunk');
  await page.getByTestId('chunk-start-button').click();
  await expect(page.getByTestId('rsvp-countdown-root')).toBeVisible();
  await page.getByTestId('rsvp-countdown-skip').click();
  await expect(page.getByTestId('chunk-runner-root')).toBeVisible({ timeout: 5_000 });
  await page.getByTestId('chunk-runner-close').click();
  await expect(page.getByTestId('summary-root')).toBeVisible({ timeout: 5_000 });
  await expect(page.getByTestId('summary-source')).toContainText('坊っちゃん');
});
