/**
 * ホーム画面 Sprint 6 追加カード（眼筋 / タキストスコープ / メタガイディング /
 * 視幅拡大 / Z 字読み）の表示と既存導線維持を確認。
 *
 * Sprint 7：個別訓練を折りたたみグループ化。デフォルトは閉じているので
 * トグルを開いてから検証。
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

describe('HomeTab — Sprint 6 訓練カード（折りたたみ展開後）', () => {
  test('5 つの新規訓練ボタンが表示される（個別訓練グループを展開してから）', () => {
    renderHome();
    fireEvent.press(screen.getByTestId('home-individual-toggle'));
    expect(screen.getByTestId('home-start-eye')).toBeTruthy();
    expect(screen.getByTestId('home-start-tachist')).toBeTruthy();
    expect(screen.getByTestId('home-start-meta')).toBeTruthy();
    expect(screen.getByTestId('home-start-peripheral')).toBeTruthy();
    expect(screen.getByTestId('home-start-z-reading')).toBeTruthy();
  });

  test('既存の RSVP / チャンク導線・プリセットセクションは維持される（リグレッションなし）', () => {
    renderHome();
    fireEvent.press(screen.getByTestId('home-individual-toggle'));
    expect(screen.getByTestId('home-start-rsvp')).toBeTruthy();
    expect(screen.getByTestId('home-start-chunk')).toBeTruthy();
    expect(screen.getByTestId('home-preset-card-try-3min')).toBeTruthy();
    expect(screen.getByTestId('hello-world')).toBeTruthy();
  });

  test('Sprint 7：4 種プリセットがすべて表示される', () => {
    renderHome();
    expect(screen.getByTestId('home-preset-card-try-3min')).toBeTruthy();
    expect(screen.getByTestId('home-preset-card-standard-5min')).toBeTruthy();
    expect(screen.getByTestId('home-preset-card-deep-10min')).toBeTruthy();
    expect(screen.getByTestId('home-preset-card-word-focus')).toBeTruthy();
  });

  test('Sprint 7：自由組み立て導線', () => {
    renderHome();
    expect(screen.getByTestId('home-session-builder-card')).toBeTruthy();
  });

  test('個別訓練グループ：デフォルト閉、トグルで開閉', () => {
    renderHome();
    expect(screen.queryByTestId('home-individual-list')).toBeNull();
    fireEvent.press(screen.getByTestId('home-individual-toggle'));
    expect(screen.getByTestId('home-individual-list')).toBeTruthy();
    fireEvent.press(screen.getByTestId('home-individual-toggle'));
    expect(screen.queryByTestId('home-individual-list')).toBeNull();
  });
});
