import { expect, test } from '@playwright/test';

/**
 * 機能 17 のダーク/ライト切替の E2E。
 *
 * 設定タブに移動 → SegmentedControl で「ライト」を選択 → ホームに戻り、
 * テーマが切り替わって永続化されていることを確認する。
 */

test('user can switch theme to light from settings tab and persist on reload', async ({
  page,
  context,
}) => {
  // Web 版で localStorage を使うので毎回クリーンに
  await context.clearCookies();
  await page.goto('/');

  // ホームから設定タブへ。Expo Router の TabBar は accessibility role="tab" を持つ。
  await expect(page.getByText('Hello, World!')).toBeVisible({ timeout: 15_000 });

  // 設定タブへ直接遷移（Web では `/settings` ルートが生成されている）。
  // 仕様書 7 章 / screens.md 1.4 の設定画面（機能 17 のメイン）。
  await page.goto('/settings');

  // 設定画面のヘッダーが見える
  await expect(page.getByTestId('settings-root')).toBeVisible({ timeout: 10_000 });
  await expect(page.getByText('設定').first()).toBeVisible();

  // 既定はダーク表示
  await expect(page.getByTestId('theme-current-value')).toHaveText('ダーク');

  // ライトに切替
  await page.getByTestId('theme-segmented-light').click();
  await expect(page.getByTestId('theme-current-value')).toHaveText('ライト');

  // localStorage に永続化されている
  const stored = await page.evaluate(() =>
    window.localStorage.getItem('rapidreading2:theme:preference'),
  );
  expect(stored).toBe('light');

  // リロードしてもライトが保持される
  await page.reload();
  await expect(page.getByTestId('settings-root')).toBeVisible({ timeout: 10_000 });
  await expect(page.getByTestId('theme-current-value')).toHaveText('ライト');

  // 後始末：ダークに戻して localStorage を片付け
  await page.getByTestId('theme-segmented-dark').click();
});
