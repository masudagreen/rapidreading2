/**
 * ホーム画面：Sprint 10（v1.1-B）視点追従英単語訓練カードの導線確認。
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

describe('HomeTab — Sprint 10 視点追従英単語訓練カード', () => {
  test('個別訓練グループを開くと「視点追従英単語訓練」カードが表示される', () => {
    renderHome();
    fireEvent.press(screen.getByTestId('home-individual-toggle'));
    expect(screen.getByTestId('home-start-eye-trace')).toBeTruthy();
  });

  test('既存の Sprint 6 個別訓練カードと共存（リグレッションなし）', () => {
    renderHome();
    fireEvent.press(screen.getByTestId('home-individual-toggle'));
    // Sprint 10 で追加した eye-trace と既存の eye / z-reading が併存
    expect(screen.getByTestId('home-start-eye')).toBeTruthy();
    expect(screen.getByTestId('home-start-z-reading')).toBeTruthy();
    expect(screen.getByTestId('home-start-eye-trace')).toBeTruthy();
  });
});
