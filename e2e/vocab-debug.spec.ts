import { expect, test } from '@playwright/test';

/**
 * Vocab Debug 画面の E2E（screens.md 2.3 / 機能 9）。
 *
 * 開発用画面に直接アクセスし、以下を検証：
 * - 辞書メタ（バージョン・総語数）が表示される
 * - getNextWord ボタンで単語が表示される
 * - record で進捗が更新される
 * - exportProgress / importProgress が往復する
 */

test('vocab-debug shows dictionary metadata and exercises Public API', async ({ page, context }) => {
  await context.clearCookies();

  await page.goto('/dev/vocab-debug');
  await page.evaluate(() => {
    try {
      window.localStorage.clear();
    } catch {
      /* ignore */
    }
  });
  await expect(page.getByTestId('vocab-debug-root')).toBeVisible({ timeout: 15_000 });

  // メタが表示されている
  await expect(page.getByText('辞書メタ').first()).toBeVisible();
  // 総語数 > 1500
  const availableText = await page.getByTestId('debug-available').textContent();
  expect(availableText).not.toBeNull();
  // 数字に整形済みなので number 化
  const available = Number(availableText);
  expect(available).toBeGreaterThan(1500);

  // 次の単語ボタン
  await page.getByTestId('debug-next-word').click();
  await expect(page.getByTestId('debug-word-en')).toBeVisible({ timeout: 5_000 });
  const wordEn = await page.getByTestId('debug-word-en').textContent();
  expect(wordEn?.length ?? 0).toBeGreaterThan(0);

  // known を記録
  await page.getByTestId('debug-record-known').click();

  // export
  await page.getByTestId('debug-export').click();
  await expect(page.getByTestId('debug-exported-json')).toBeVisible();

  // import で OK ステータス
  await page.getByTestId('debug-import').click();
  await expect(page.getByTestId('debug-import-status')).toContainText('import OK');
});
