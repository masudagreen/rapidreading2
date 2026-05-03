/**
 * メタガイディング 開始前画面（MetaGuidingSetupView）のレンダリングテスト。
 */

import { fireEvent, render, screen } from '@testing-library/react-native';
import React from 'react';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { MetaGuidingSetupView } from '@/modules/reading/meta-guiding/MetaGuidingSetupView';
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

describe('MetaGuidingSetupView', () => {
  test('主要要素が表示される', () => {
    renderWith(
      <MetaGuidingSetupView
        selectedSampleId="botchan"
        onChangeSample={() => {}}
        widthLines={2}
        onChangeWidthLines={() => {}}
        settings={DEFAULT_READING_SETTINGS}
        onChangeSettings={() => {}}
        onStart={() => {}}
        onBack={() => {}}
      />,
    );
    expect(screen.getByTestId('meta-setup-root')).toBeTruthy();
    expect(screen.getByTestId('meta-sample-card')).toBeTruthy();
    expect(screen.getByTestId('meta-cpm-stepper')).toBeTruthy();
    expect(screen.getByTestId('meta-width-segmented')).toBeTruthy();
    expect(screen.getByTestId('meta-start-button')).toBeTruthy();
  });

  test('開始ボタンで onStart が呼ばれる', () => {
    const onStart = jest.fn();
    renderWith(
      <MetaGuidingSetupView
        selectedSampleId="botchan"
        onChangeSample={() => {}}
        widthLines={2}
        onChangeWidthLines={() => {}}
        settings={DEFAULT_READING_SETTINGS}
        onChangeSettings={() => {}}
        onStart={onStart}
        onBack={() => {}}
      />,
    );
    fireEvent.press(screen.getByTestId('meta-start-button'));
    expect(onStart).toHaveBeenCalled();
  });

  test('出典が表示される', () => {
    renderWith(
      <MetaGuidingSetupView
        selectedSampleId="botchan"
        onChangeSample={() => {}}
        widthLines={2}
        onChangeWidthLines={() => {}}
        settings={DEFAULT_READING_SETTINGS}
        onChangeSettings={() => {}}
        onStart={() => {}}
        onBack={() => {}}
      />,
    );
    const source = screen.getByTestId('meta-source-line');
    expect(source.children.join('')).toContain('夏目漱石');
  });
});
