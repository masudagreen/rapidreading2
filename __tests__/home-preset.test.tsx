/**
 * ホーム画面のプリセット導線テスト（v1.3）。
 *
 * - 「3 分お試し」プリセットカードが表示・タップで開始される
 * - カードはラベル + 所要時間のみ表示（詳細文章なし）
 * - 「チャンク読み」ボタンが個別訓練リストに表示される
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

describe('HomeTab — プリセット導線（v1.3）', () => {
  test('「3 分お試し」プリセットカードがラベル + 所要時間のみで表示される', () => {
    renderHome();
    expect(screen.getByTestId('home-preset-card-try-3min')).toBeTruthy();
    expect(screen.getByTestId('home-preset-duration-try-3min')).toBeTruthy();
    expect(screen.getByText('プリセット')).toBeTruthy();
    expect(screen.getByText('3 分お試し')).toBeTruthy();
  });

  test('プリセット開始ボタンが routing を呼ぶ', () => {
    const { router } = jest.requireMock('expo-router') as {
      router: { push: jest.Mock };
    };
    router.push.mockClear();
    renderHome();
    fireEvent.press(screen.getByTestId('home-preset-start-try-3min'));
    expect(router.push).toHaveBeenCalledWith('/training/preset/try-3min');
  });

  test('「チャンク読み」ボタンが個別訓練リストに表示される（折りたたみ展開後）', () => {
    renderHome();
    fireEvent.press(screen.getByTestId('home-individual-toggle'));
    expect(screen.getByTestId('home-start-chunk')).toBeTruthy();
    expect(screen.getByText('チャンク読み訓練')).toBeTruthy();
  });

  test('RSVP 個別訓練ボタンも表示される（リグレッションなし）', () => {
    renderHome();
    fireEvent.press(screen.getByTestId('home-individual-toggle'));
    expect(screen.getByTestId('home-start-rsvp')).toBeTruthy();
  });
});
