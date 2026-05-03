/**
 * 視幅拡大 開始前画面（PeripheralSetupView）のレンダリングテスト。
 */

import { fireEvent, render, screen } from '@testing-library/react-native';
import React from 'react';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { PeripheralSetupView } from '@/modules/reading/peripheral/PeripheralSetupView';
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

describe('PeripheralSetupView', () => {
  test('主要要素が表示される', () => {
    renderWith(
      <PeripheralSetupView
        selectedSampleId="botchan"
        onChangeSample={() => {}}
        width={2}
        onChangeWidth={() => {}}
        settings={DEFAULT_READING_SETTINGS}
        onChangeSettings={() => {}}
        onStart={() => {}}
        onBack={() => {}}
      />,
    );
    expect(screen.getByTestId('peri-setup-root')).toBeTruthy();
    expect(screen.getByTestId('peri-width-segmented')).toBeTruthy();
    expect(screen.getByTestId('peri-cpm-stepper')).toBeTruthy();
    expect(screen.getByTestId('peri-start-button')).toBeTruthy();
  });

  test('開始ボタンで onStart が呼ばれる', () => {
    const onStart = jest.fn();
    renderWith(
      <PeripheralSetupView
        selectedSampleId="botchan"
        onChangeSample={() => {}}
        width={3}
        onChangeWidth={() => {}}
        settings={DEFAULT_READING_SETTINGS}
        onChangeSettings={() => {}}
        onStart={onStart}
        onBack={() => {}}
      />,
    );
    fireEvent.press(screen.getByTestId('peri-start-button'));
    expect(onStart).toHaveBeenCalled();
  });
});

describe('ZReadingSetupView', () => {
  // ここに Z 字読みも同居させて 1 件節約

  test('主要要素が表示される', () => {
    const { ZReadingSetupView } = require('@/modules/reading/z-reading/ZReadingSetupView');
    renderWith(
      <ZReadingSetupView
        selectedSampleId="botchan"
        onChangeSample={() => {}}
        fixationsPerLine={2}
        onChangeFixationsPerLine={() => {}}
        settings={DEFAULT_READING_SETTINGS}
        onChangeSettings={() => {}}
        onStart={() => {}}
        onBack={() => {}}
      />,
    );
    expect(screen.getByTestId('z-setup-root')).toBeTruthy();
    expect(screen.getByTestId('z-fixation-segmented')).toBeTruthy();
    expect(screen.getByTestId('z-start-button')).toBeTruthy();
  });
});
