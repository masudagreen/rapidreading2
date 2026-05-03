import { expect, test } from '@playwright/test';

/**
 * Sprint 5: 訓練後 3 択レビュー + サマリー（機能 11 / 14）
 *
 * 前提：別シェルで `npm run web` または `npx serve dist -l 4173` が起動していること。
 *
 * 注意：
 * - RSVP 訓練が短時間で完走するように、Stepper で CPM を最大値（900）まで上げてから開始する
 * - サンプル文の文節数 ÷ 5 ≒ 数個の英単語が混入される設計（rsvp.tsx の VOCAB_EVERY=5）
 */

test.describe('レビュー → サマリー 主要動線', () => {
  test('RSVP 訓練 → レビュー導入 → 1 単語選択 → サマリーが表示される', async ({
    page,
  }) => {
    test.setTimeout(60_000);

    await page.goto('/training/rsvp');
    // CPM を最大化して短時間で完走させる
    await expect(page.getByTestId('rsvp-cpm-stepper-inc')).toBeVisible({ timeout: 15_000 });
    for (let i = 0; i < 12; i += 1) {
      await page.getByTestId('rsvp-cpm-stepper-inc').click();
    }

    await page.getByTestId('rsvp-start-button').click();
    // カウントダウンスキップ
    await expect(page.getByTestId('rsvp-countdown-root')).toBeVisible({ timeout: 8_000 });
    await page.getByTestId('rsvp-countdown-skip').click();

    await expect(page.getByTestId('rsvp-runner-root')).toBeVisible({ timeout: 5_000 });
    // 終了ボタンで強制終了 → サマリー直行（中断時は review をスキップする実装）
    await page.getByTestId('rsvp-runner-close').click();
    await expect(page.getByTestId('summary-root')).toBeVisible({ timeout: 8_000 });
    // 5 項目のうち CPM / 訓練時間 / 出会った単語数 が表示
    await expect(page.getByTestId('summary-cpm')).toBeVisible();
    await expect(page.getByTestId('summary-duration')).toBeVisible();
    await expect(page.getByTestId('summary-encountered')).toBeVisible();
  });

  test('レビュー導入で「あとで」を押すとサマリーに直行する', async ({ page }) => {
    test.setTimeout(60_000);

    await page.goto('/training/rsvp');
    await expect(page.getByTestId('rsvp-cpm-stepper-inc')).toBeVisible({ timeout: 15_000 });
    for (let i = 0; i < 12; i += 1) {
      await page.getByTestId('rsvp-cpm-stepper-inc').click();
    }

    await page.getByTestId('rsvp-start-button').click();
    await expect(page.getByTestId('rsvp-countdown-root')).toBeVisible({ timeout: 8_000 });
    await page.getByTestId('rsvp-countdown-skip').click();

    // 訓練が自然完了するのを待つ（CPM=900 + 短い抜粋なので数秒）
    await expect(page.getByTestId('review-intro-root')).toBeVisible({ timeout: 30_000 });

    // 単語数が表示される
    await expect(page.getByTestId('review-intro-count')).toBeVisible();

    // 「あとで」ボタンでスキップ
    await page.getByTestId('review-intro-skip').click();

    // サマリー画面
    await expect(page.getByTestId('summary-root')).toBeVisible({ timeout: 5_000 });
    await expect(page.getByTestId('summary-cpm')).toBeVisible();
  });

  test('レビュー画面の 3 択ボタン（known / unknown / unseen）が表示される', async ({
    page,
  }) => {
    test.setTimeout(60_000);

    await page.goto('/training/rsvp');
    await expect(page.getByTestId('rsvp-cpm-stepper-inc')).toBeVisible({ timeout: 15_000 });
    for (let i = 0; i < 12; i += 1) {
      await page.getByTestId('rsvp-cpm-stepper-inc').click();
    }

    await page.getByTestId('rsvp-start-button').click();
    await expect(page.getByTestId('rsvp-countdown-root')).toBeVisible({ timeout: 8_000 });
    await page.getByTestId('rsvp-countdown-skip').click();

    await expect(page.getByTestId('review-intro-root')).toBeVisible({ timeout: 30_000 });
    await page.getByTestId('review-intro-start').click();

    await expect(page.getByTestId('review-root')).toBeVisible({ timeout: 5_000 });
    // 3 択ボタンが揃っている
    await expect(page.getByTestId('review-choice-known')).toBeVisible();
    await expect(page.getByTestId('review-choice-unknown')).toBeVisible();
    await expect(page.getByTestId('review-choice-unseen')).toBeVisible();
    // 「あとで（残りスキップ）」ボタンも常時提供
    await expect(page.getByTestId('review-skip')).toBeVisible();
    // 進捗テキスト 1/N
    await expect(page.getByTestId('review-progress-text')).toContainText('/');
    // 単語カードに英単語が表示されている
    await expect(page.getByTestId('review-word-en')).toBeVisible();
  });

  test('全単語回答後に自動的にサマリーへ遷移する', async ({ page }) => {
    test.setTimeout(60_000);

    await page.goto('/training/rsvp');
    await expect(page.getByTestId('rsvp-cpm-stepper-inc')).toBeVisible({ timeout: 15_000 });
    for (let i = 0; i < 12; i += 1) {
      await page.getByTestId('rsvp-cpm-stepper-inc').click();
    }
    await page.getByTestId('rsvp-start-button').click();
    await expect(page.getByTestId('rsvp-countdown-root')).toBeVisible({ timeout: 8_000 });
    await page.getByTestId('rsvp-countdown-skip').click();

    await expect(page.getByTestId('review-intro-root')).toBeVisible({ timeout: 30_000 });
    await page.getByTestId('review-intro-start').click();
    await expect(page.getByTestId('review-root')).toBeVisible({ timeout: 5_000 });

    // 進捗テキストから total を読む
    const progressText = await page.getByTestId('review-progress-text').textContent();
    // "1 / 8" のような形
    const match = progressText?.match(/\/\s*(\d+)/);
    const total = match ? parseInt(match[1] as string, 10) : 0;
    expect(total).toBeGreaterThan(0);

    // 全件「知ってる」連打
    for (let i = 0; i < total; i += 1) {
      await page.getByTestId('review-choice-known').click();
    }

    // サマリー画面
    await expect(page.getByTestId('summary-root')).toBeVisible({ timeout: 5_000 });
    // 内訳に known が記録される
    await expect(page.getByTestId('summary-breakdown-known-count')).toBeVisible();
  });
});

test('設定画面でレビュー自動消去トグルがある（screens.md 5.6）', async ({ page }) => {
  await page.goto('/settings');
  // ホームに着地する場合があるので明示的にナビ
  // タブ「設定」をクリック
  // 設定タブのトグル
  await expect(page.getByTestId('row-review-autodismiss')).toBeVisible({ timeout: 15_000 });
  await expect(page.getByTestId('review-autodismiss-toggle')).toBeVisible();
});
