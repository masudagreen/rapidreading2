/**
 * 眼筋トレーニング 開始前画面（EyeWarmupSetupView）のレンダリングテスト。
 */

import { fireEvent, render, screen } from '@testing-library/react-native';
import React from 'react';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { EyeWarmupSetupView } from '@/modules/reading/eye-warmup/EyeWarmupSetupView';
import { DEFAULT_READING_SETTINGS } from '@/modules/reading/settings';
import { ThemeProvider } from '@/theme';

const insets = { top: 0, left: 0, right: 0, bottom: 0 };
const metrics = { frame: { x: 0, y: 0, width: 375, height: 800 }, insets };

function renderWith(node: React.ReactElement): void {
  render(
    <SafeAreaProvider initialMetrics={metrics}>
      <ThemeProvider initialPreference="dark" systemColorScheme="dark">
        {node}
      </ThemeProvider>
    </SafeAreaProvider>,
  );
}

describe('EyeWarmupSetupView', () => {
  test('主要要素が表示される', () => {
    renderWith(
      <EyeWarmupSetupView
        pattern="vertical"
        onChangePattern={() => {}}
        totalSets={3}
        onChangeTotalSets={() => {}}
        settings={DEFAULT_READING_SETTINGS}
        onChangeSettings={() => {}}
        onStart={() => {}}
        onBack={() => {}}
      />,
    );
    expect(screen.getByTestId('eye-setup-root')).toBeTruthy();
    expect(screen.getByTestId('eye-pattern-vertical')).toBeTruthy();
    expect(screen.getByTestId('eye-pattern-horizontal')).toBeTruthy();
    expect(screen.getByTestId('eye-pattern-diagonal')).toBeTruthy();
    expect(screen.getByTestId('eye-pattern-circular')).toBeTruthy();
    expect(screen.getByTestId('eye-sets-stepper')).toBeTruthy();
    expect(screen.getByTestId('eye-start-button')).toBeTruthy();
  });

  test('パターン選択で onChangePattern が呼ばれる', () => {
    const onChangePattern = jest.fn();
    renderWith(
      <EyeWarmupSetupView
        pattern="vertical"
        onChangePattern={onChangePattern}
        totalSets={3}
        onChangeTotalSets={() => {}}
        settings={DEFAULT_READING_SETTINGS}
        onChangeSettings={() => {}}
        onStart={() => {}}
        onBack={() => {}}
      />,
    );
    fireEvent.press(screen.getByTestId('eye-pattern-circular'));
    expect(onChangePattern).toHaveBeenCalledWith('circular');
  });

  test('開始ボタンで onStart が呼ばれる', () => {
    const onStart = jest.fn();
    renderWith(
      <EyeWarmupSetupView
        pattern="vertical"
        onChangePattern={() => {}}
        totalSets={3}
        onChangeTotalSets={() => {}}
        settings={DEFAULT_READING_SETTINGS}
        onChangeSettings={() => {}}
        onStart={onStart}
        onBack={() => {}}
      />,
    );
    fireEvent.press(screen.getByTestId('eye-start-button'));
    expect(onStart).toHaveBeenCalled();
  });

  test('メトロノーム ON で詳細が展開される', () => {
    renderWith(
      <EyeWarmupSetupView
        pattern="vertical"
        onChangePattern={() => {}}
        totalSets={3}
        onChangeTotalSets={() => {}}
        settings={{
          ...DEFAULT_READING_SETTINGS,
          metronome: { ...DEFAULT_READING_SETTINGS.metronome, enabled: true },
        }}
        onChangeSettings={() => {}}
        onStart={() => {}}
        onBack={() => {}}
      />,
    );
    expect(screen.getByTestId('eye-metronome-details')).toBeTruthy();
    expect(screen.getByTestId('eye-bpm-stepper')).toBeTruthy();
  });
});
