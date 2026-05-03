import { expect, test } from '@playwright/test';

/**
 * 機能 10：TOEIC レベル選択の E2E（Web ビルド向け）。
 *
 * 設定タブ → 「TOEIC レベル」行をタップ → 選択画面で「500〜700（中級）」を選んで保存
 * → 設定画面に戻り、副題が更新されていることを確認。
 * リロード後も値が保持されていることを確認（永続化）。
 */

test('user can pick a TOEIC level and have it persist', async ({ page, context }) => {
  await context.clearCookies();

  // 最初のページロードでだけ localStorage をクリアする
  await page.goto('/settings');
  await page.evaluate(() => {
    try {
      window.localStorage.clear();
    } catch {
      /* ignore */
    }
  });
  await page.reload();
  await expect(page.getByTestId('settings-root')).toBeVisible({ timeout: 15_000 });

  // TOEIC 行を tap
  await page.getByTestId('row-toeic').click();

  // 選択画面が出る
  await expect(page.getByTestId('toeic-level-root')).toBeVisible({ timeout: 10_000 });

  // 「500〜700（中級）」を選択
  await page.getByTestId('toeic-option-500-700').click();
  await page.getByTestId('toeic-save').click();

  // 設定画面に戻り、副題が更新されている
  await expect(page.getByTestId('settings-root')).toBeVisible({ timeout: 10_000 });
  await expect(page.getByText('500〜700（中級）')).toBeVisible({ timeout: 10_000 });

  // localStorage に永続化されている
  const stored = await page.evaluate(() =>
    window.localStorage.getItem('rapidreading2:vocabulary:settings:v1'),
  );
  expect(stored).toContain('500-700');

  // リロードしても保持
  await page.reload();
  await expect(page.getByTestId('settings-root')).toBeVisible({ timeout: 15_000 });
  // 行のサブタイトル（ListItem の subtitle）に表示されるはず
  const toeicRow = page.getByTestId('row-toeic');
  await expect(toeicRow).toBeVisible({ timeout: 10_000 });
  await expect(toeicRow).toContainText('500〜700（中級）', { timeout: 10_000 });
});
