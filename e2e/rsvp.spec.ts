import { expect, test } from '@playwright/test';

/**
 * Sprint 3: RSVP 訓練の主要動線。
 *
 * 前提：別シェルで `npm run web` または `npx serve dist -l 4173` が起動していること。
 */

test('RSVP 訓練画面に遷移できる（ホームの「RSVP 訓練を開始」ボタン）', async ({ page }) => {
  await page.goto('/');
  // ホームの開始ボタン
  const startBtn = page.getByTestId('home-start-rsvp');
  await expect(startBtn).toBeVisible({ timeout: 15_000 });
  await startBtn.click();

  // 開始前設定画面の主要要素
  await expect(page.getByTestId('rsvp-setup-root')).toBeVisible();
  await expect(page.getByTestId('rsvp-cpm-stepper')).toBeVisible();
  await expect(page.getByTestId('rsvp-fontsize-segmented')).toBeVisible();
  await expect(page.getByTestId('rsvp-metronome-toggle')).toBeVisible();
  await expect(page.getByTestId('rsvp-start-button')).toBeVisible();
});

test('CPM Stepper の +/- で値が変わる', async ({ page }) => {
  await page.goto('/training/rsvp');
  // 初期値 300
  await expect(page.getByTestId('rsvp-cpm-stepper-value')).toHaveText('300 CPM');
  await page.getByTestId('rsvp-cpm-stepper-inc').click();
  await expect(page.getByTestId('rsvp-cpm-stepper-value')).toHaveText('350 CPM');
  await page.getByTestId('rsvp-cpm-stepper-dec').click();
  await expect(page.getByTestId('rsvp-cpm-stepper-value')).toHaveText('300 CPM');
});

test('開始ボタンを押すとカウントダウン → 訓練画面へ進める', async ({ page }) => {
  await page.goto('/training/rsvp');
  await page.getByTestId('rsvp-start-button').click();
  // カウントダウン
  await expect(page.getByTestId('rsvp-countdown-root')).toBeVisible();
  // 4 秒待ってから訓練画面（3 → 2 → 1 → スタート 0.4 秒）
  await expect(page.getByTestId('rsvp-runner-root')).toBeVisible({ timeout: 8_000 });
  // 進捗バー
  await expect(page.getByTestId('rsvp-runner-progress')).toBeVisible();
  // メタ表示（300 CPM）
  await expect(page.getByTestId('rsvp-runner-meta')).toContainText('CPM');
});

test('カウントダウンはタップでスキップ可能 → 即座に訓練画面', async ({ page }) => {
  await page.goto('/training/rsvp');
  await page.getByTestId('rsvp-start-button').click();
  // カウントダウンをスキップ
  await expect(page.getByTestId('rsvp-countdown-root')).toBeVisible();
  await page.getByTestId('rsvp-countdown-skip').click();
  // 訓練画面に到達
  await expect(page.getByTestId('rsvp-runner-root')).toBeVisible({ timeout: 5_000 });
});

test('訓練画面で × ボタンを押すとサマリー画面（機能 14）へ', async ({ page }) => {
  // Sprint 5 で訓練終了 → 中断時はレビューを飛ばしサマリー直行に変更。
  await page.goto('/training/rsvp');
  await page.getByTestId('rsvp-start-button').click();
  await page.getByTestId('rsvp-countdown-skip').click();
  await expect(page.getByTestId('rsvp-runner-root')).toBeVisible({ timeout: 5_000 });
  await page.getByTestId('rsvp-runner-close').click();
  await expect(page.getByTestId('summary-root')).toBeVisible({ timeout: 5_000 });
  // サマリーの 5 項目が表示
  await expect(page.getByTestId('summary-cpm')).toBeVisible();
  await expect(page.getByTestId('summary-source')).toContainText('坊っちゃん');
});

test('メトロノーム ON にすると BPM Stepper が展開される', async ({ page }) => {
  await page.goto('/training/rsvp');
  // 初期状態で詳細は隠れている
  await expect(page.getByTestId('rsvp-metronome-details')).toBeHidden();
  await page.getByTestId('rsvp-metronome-toggle').click();
  await expect(page.getByTestId('rsvp-metronome-details')).toBeVisible();
  await expect(page.getByTestId('rsvp-bpm-stepper')).toBeVisible();
  await expect(page.getByTestId('rsvp-volume-segmented')).toBeVisible();
});
