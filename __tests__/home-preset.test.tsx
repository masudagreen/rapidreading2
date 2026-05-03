/**
 * ホーム画面の Sprint 4 追加要素（プリセットセクション + チャンク導線）の
 * 表示・操作テスト。
 *
 * - 「3 分お試し」プリセットカードが表示される
 * - 「詳細」ボタンで Sheet が開く
 * - 「チャンク読み訓練を開始」ボタンが表示される
 */

import { fireEvent, render, screen } from '@testing-library/react-native';
import React from 'react';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { ThemeProvider } from '@/theme';

import HomeTab from '../app/(tabs)/index';

const insets = { top: 0, left: 0, right: 0, bottom: 0 };
const metrics = { frame: { x: 0, y: 0, width: 375, height: 800 }, insets };

function renderHome(): void {
  render(
    <SafeAreaProvider initialMetrics={metrics}>
      <ThemeProvider initialPreference="dark" systemColorScheme="dark">
        <HomeTab />
      </ThemeProvider>
    </SafeAreaProvider>,
  );
}

describe('HomeTab — Sprint 4 プリセット導線', () => {
  test('「3 分お試し」プリセットカードと開始ボタンが表示される', () => {
    renderHome();
    expect(screen.getByTestId('home-preset-card-try-3min')).toBeTruthy();
    expect(screen.getByTestId('home-preset-start-try-3min')).toBeTruthy();
    expect(screen.getByTestId('home-preset-detail-try-3min')).toBeTruthy();
    expect(screen.getByText('おすすめプリセット')).toBeTruthy();
    expect(screen.getByText('3 分お試し')).toBeTruthy();
  });

  test('「詳細」ボタンで Sheet が開きステップ一覧が見える', () => {
    renderHome();
    // 初期状態で Sheet 内のステップは見えない
    expect(screen.queryByTestId('home-preset-sheet-step-0')).toBeNull();

    fireEvent.press(screen.getByTestId('home-preset-detail-try-3min'));

    expect(screen.getByTestId('home-preset-sheet')).toBeTruthy();
    expect(screen.getByTestId('home-preset-sheet-step-0')).toBeTruthy();
    expect(screen.getByTestId('home-preset-sheet-step-1')).toBeTruthy();
    expect(screen.getByTestId('home-preset-sheet-start')).toBeTruthy();
    expect(screen.getByTestId('home-preset-sheet-cancel')).toBeTruthy();
  });

  test('Sheet のキャンセルで Sheet が閉じる', () => {
    renderHome();
    fireEvent.press(screen.getByTestId('home-preset-detail-try-3min'));
    expect(screen.getByTestId('home-preset-sheet-step-0')).toBeTruthy();
    fireEvent.press(screen.getByTestId('home-preset-sheet-cancel'));
    expect(screen.queryByTestId('home-preset-sheet-step-0')).toBeNull();
  });

  test('「チャンク読み訓練を開始」ボタンが表示される（Sprint 7：個別訓練グループを展開）', () => {
    renderHome();
    fireEvent.press(screen.getByTestId('home-individual-toggle'));
    expect(screen.getByTestId('home-start-chunk')).toBeTruthy();
    expect(screen.getByText('チャンク読み訓練を試す')).toBeTruthy();
  });

  test('既存の RSVP / Hello World 表示は維持される（リグレッションなし）', () => {
    renderHome();
    fireEvent.press(screen.getByTestId('home-individual-toggle'));
    expect(screen.getByTestId('home-start-rsvp')).toBeTruthy();
    expect(screen.getByTestId('hello-world')).toBeTruthy();
  });
});
