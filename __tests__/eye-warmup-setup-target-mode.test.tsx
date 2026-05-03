/**
 * EyeWarmupSetupView の v1.1 ターゲット種別（TargetModeSelector）拡張テスト。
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

describe('EyeWarmupSetupView v1.1 ターゲット種別', () => {
  test('TargetModeSelector が表示される', () => {
    renderWith(
      <EyeWarmupSetupView
        pattern="vertical"
        onChangePattern={() => {}}
        totalSets={3}
        onChangeTotalSets={() => {}}
        settings={DEFAULT_READING_SETTINGS}
        onChangeSettings={() => {}}
        targetMode="mark"
        onChangeTargetMode={() => {}}
        onStart={() => {}}
        onBack={() => {}}
      />,
    );
    expect(screen.getByTestId('eye-target-mode')).toBeTruthy();
    expect(screen.getByTestId('eye-target-mode-mark')).toBeTruthy();
    expect(screen.getByTestId('eye-target-mode-word')).toBeTruthy();
    expect(screen.getByTestId('eye-target-mode-idiom')).toBeTruthy();
  });

  test('mark モードでは補助テキストを表示しない', () => {
    renderWith(
      <EyeWarmupSetupView
        pattern="vertical"
        onChangePattern={() => {}}
        totalSets={3}
        onChangeTotalSets={() => {}}
        settings={DEFAULT_READING_SETTINGS}
        onChangeSettings={() => {}}
        targetMode="mark"
        onChangeTargetMode={() => {}}
        onStart={() => {}}
        onBack={() => {}}
      />,
    );
    expect(screen.queryByTestId('eye-target-mode-helper')).toBeNull();
  });

  test('word モードで「訓練後にレビュー」補助テキストを表示する', () => {
    renderWith(
      <EyeWarmupSetupView
        pattern="vertical"
        onChangePattern={() => {}}
        totalSets={3}
        onChangeTotalSets={() => {}}
        settings={DEFAULT_READING_SETTINGS}
        onChangeSettings={() => {}}
        targetMode="word"
        onChangeTargetMode={() => {}}
        onStart={() => {}}
        onBack={() => {}}
      />,
    );
    expect(screen.getByTestId('eye-target-mode-helper')).toBeTruthy();
    expect(screen.getByText(/レビュー画面/)).toBeTruthy();
  });

  test('idiom モードでも補助テキストを表示する', () => {
    renderWith(
      <EyeWarmupSetupView
        pattern="vertical"
        onChangePattern={() => {}}
        totalSets={3}
        onChangeTotalSets={() => {}}
        settings={DEFAULT_READING_SETTINGS}
        onChangeSettings={() => {}}
        targetMode="idiom"
        onChangeTargetMode={() => {}}
        onStart={() => {}}
        onBack={() => {}}
      />,
    );
    expect(screen.getByTestId('eye-target-mode-helper')).toBeTruthy();
  });

  test('TargetModeSelector を押すと onChangeTargetMode が呼ばれる', () => {
    const onChangeTargetMode = jest.fn();
    renderWith(
      <EyeWarmupSetupView
        pattern="vertical"
        onChangePattern={() => {}}
        totalSets={3}
        onChangeTotalSets={() => {}}
        settings={DEFAULT_READING_SETTINGS}
        onChangeSettings={() => {}}
        targetMode="mark"
        onChangeTargetMode={onChangeTargetMode}
        onStart={() => {}}
        onBack={() => {}}
      />,
    );
    fireEvent.press(screen.getByTestId('eye-target-mode-word'));
    expect(onChangeTargetMode).toHaveBeenCalledWith('word');
  });

  test('targetMode 未指定（デフォルト mark）でも動作する（後方互換）', () => {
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
    // mark セグメントが selected
    const markSeg = screen.getByTestId('eye-target-mode-mark');
    expect(markSeg.props.accessibilityState?.selected).toBe(true);
  });
});
