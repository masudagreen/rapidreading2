/**
 * Sprint 6 で追加した 5 訓練手法（眼筋 / タキストスコープ / メタガイディング /
 * 視幅拡大 / Z 字読み）の E2E スモークテスト。
 *
 * Web ビルドで「ホームから訓練画面に遷移できる」「設定画面の主要要素が表示される」を確認。
 * 訓練の完走テストはタイマー絡みで時間がかかるため、setup 画面の表示まで。
 */

import { expect, test } from '@playwright/test';

test.describe('Sprint 6 訓練手法 — 設定画面遷移', () => {
  test('眼筋トレ：ホーム → setup 画面に遷移し、4 パターンと開始ボタンが見える', async ({ page }) => {
    await page.goto('/');
    await page.getByTestId('home-start-eye').click();
    await expect(page.getByTestId('eye-setup-root')).toBeVisible();
    await expect(page.getByTestId('eye-pattern-vertical')).toBeVisible();
    await expect(page.getByTestId('eye-pattern-horizontal')).toBeVisible();
    await expect(page.getByTestId('eye-pattern-diagonal')).toBeVisible();
    await expect(page.getByTestId('eye-pattern-circular')).toBeVisible();
    await expect(page.getByTestId('eye-sets-stepper')).toBeVisible();
    await expect(page.getByTestId('eye-start-button')).toBeVisible();
  });

  test('眼筋：開始ボタンを押すと runner 画面に進む', async ({ page }) => {
    await page.goto('/training/eye');
    await page.getByTestId('eye-start-button').click();
    await expect(page.getByTestId('eye-runner-root')).toBeVisible();
    await expect(page.getByTestId('eye-runner-meta')).toBeVisible();
  });

  test('タキストスコープ：ホーム → setup 画面に遷移し、モード/表示時間/出題数が見える', async ({
    page,
  }) => {
    await page.goto('/');
    await page.getByTestId('home-start-tachist').click();
    await expect(page.getByTestId('tachist-setup-root')).toBeVisible();
    await expect(page.getByTestId('tachist-mode-segmented')).toBeVisible();
    await expect(page.getByTestId('tachist-flash-segmented')).toBeVisible();
    await expect(page.getByTestId('tachist-rounds-segmented')).toBeVisible();
    await expect(page.getByTestId('tachist-start-button')).toBeVisible();
  });

  test('メタガイディング：ホーム → setup 画面に遷移し、サンプル/CPM/幅が見える', async ({
    page,
  }) => {
    await page.goto('/');
    await page.getByTestId('home-start-meta').click();
    await expect(page.getByTestId('meta-setup-root')).toBeVisible();
    await expect(page.getByTestId('meta-sample-card')).toBeVisible();
    await expect(page.getByTestId('meta-cpm-stepper')).toBeVisible();
    await expect(page.getByTestId('meta-width-segmented')).toBeVisible();
    await expect(page.getByTestId('meta-start-button')).toBeVisible();
  });

  test('視幅拡大：ホーム → setup 画面に遷移し、視幅 SegmentedControl が見える', async ({ page }) => {
    await page.goto('/');
    await page.getByTestId('home-start-peripheral').click();
    await expect(page.getByTestId('peri-setup-root')).toBeVisible();
    await expect(page.getByTestId('peri-width-segmented')).toBeVisible();
    await expect(page.getByTestId('peri-start-button')).toBeVisible();
  });

  test('Z 字読み：ホーム → setup 画面に遷移し、固定点 SegmentedControl が見える', async ({ page }) => {
    await page.goto('/');
    await page.getByTestId('home-start-z-reading').click();
    await expect(page.getByTestId('z-setup-root')).toBeVisible();
    await expect(page.getByTestId('z-fixation-segmented')).toBeVisible();
    await expect(page.getByTestId('z-start-button')).toBeVisible();
  });

  test('タキストスコープ runner：開始 → 中央領域が見える', async ({ page }) => {
    await page.goto('/training/tachist');
    await page.getByTestId('tachist-start-button').click();
    await expect(page.getByTestId('tachist-runner-root')).toBeVisible();
    await expect(page.getByTestId('tachist-runner-center')).toBeVisible();
    await expect(page.getByTestId('tachist-runner-progress')).toBeVisible();
  });

  test('メタガイディング runner：開始 → 文章が見える', async ({ page }) => {
    await page.goto('/training/meta');
    await page.getByTestId('meta-start-button').click();
    await expect(page.getByTestId('meta-runner-root')).toBeVisible();
    await expect(page.getByTestId('meta-runner-text-area')).toBeVisible();
  });

  test('視幅拡大 runner：開始 → 中央領域と固定点が見える', async ({ page }) => {
    await page.goto('/training/peripheral');
    await page.getByTestId('peri-start-button').click();
    await expect(page.getByTestId('peri-runner-root')).toBeVisible();
    await expect(page.getByTestId('peri-runner-field')).toBeVisible();
  });

  test('Z 字読み runner：開始 → 文章領域と行が見える', async ({ page }) => {
    await page.goto('/training/z-reading');
    await page.getByTestId('z-start-button').click();
    await expect(page.getByTestId('z-runner-root')).toBeVisible();
    await expect(page.getByTestId('z-runner-text-area')).toBeVisible();
  });

  test('眼筋 runner で × ボタンを押すと閉じてホームに戻る', async ({ page }) => {
    await page.goto('/training/eye');
    await page.getByTestId('eye-start-button').click();
    await expect(page.getByTestId('eye-runner-root')).toBeVisible();
    await page.getByTestId('eye-runner-close').click();
    // ホーム or setup どちらかに戻る
    await expect(page.getByTestId('home-root').or(page.getByTestId('eye-setup-root'))).toBeVisible({
      timeout: 5000,
    });
  });
});
