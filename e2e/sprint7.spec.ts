import { expect, test } from '@playwright/test';

/**
 * Sprint 7：プリセット 4 種 / 自由組み立て / 進捗ダッシュボード / JSON データ管理。
 */

test('ホームに 4 種のプリセットが表示される', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByTestId('home-preset-card-try-3min')).toBeVisible({
    timeout: 15_000,
  });
  await expect(page.getByTestId('home-preset-card-standard-5min')).toBeVisible();
  await expect(page.getByTestId('home-preset-card-deep-10min')).toBeVisible();
  await expect(page.getByTestId('home-preset-card-word-focus')).toBeVisible();
});

test('「自由に組み立てる」カードから Builder へ遷移、訓練を追加して開始', async ({
  page,
}) => {
  await page.goto('/');
  await page.getByTestId('home-session-builder-card').click();
  await expect(page.getByTestId('builder-root')).toBeVisible({ timeout: 8_000 });
  // 開始ボタンは初期 disabled
  await expect(page.getByTestId('builder-start')).toBeDisabled();
  // 訓練を 2 つ追加
  await page.getByTestId('builder-add-rsvp').click();
  await page.getByTestId('builder-add-chunk').click();
  await expect(page.getByTestId('builder-added-0')).toBeVisible();
  await expect(page.getByTestId('builder-added-1')).toBeVisible();
  // 開始可能になる
  await expect(page.getByTestId('builder-start')).toBeEnabled();
});

test('進捗タブ（データなし）→ EmptyState', async ({ page }) => {
  await page.goto('/');
  // localStorage を初期化（前テストの影響を受けないように）
  await page.evaluate(() => {
    try {
      window.localStorage?.clear();
    } catch {
      // ignore
    }
  });
  await page.reload();
  // 進捗タブへ
  await page.getByText('進捗', { exact: true }).first().click();
  await expect(page.getByTestId('progress-empty')).toBeVisible({ timeout: 8_000 });
});

test('設定 → データ管理へ遷移、エクスポートボタンが表示される', async ({ page }) => {
  await page.goto('/');
  await page.getByText('設定', { exact: true }).first().click();
  await page.getByTestId('row-data').click();
  await expect(page.getByTestId('backup-export-btn')).toBeVisible({ timeout: 8_000 });
  await expect(page.getByTestId('backup-import-btn')).toBeVisible();
});
