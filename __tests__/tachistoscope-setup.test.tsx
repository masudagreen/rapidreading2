/**
 * タキストスコープ 開始前画面（TachistoscopeSetupView）のレンダリングテスト。
 */

import { fireEvent, render, screen } from '@testing-library/react-native';
import React from 'react';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { DEFAULT_READING_SETTINGS } from '@/modules/reading/settings';
import { TachistoscopeSetupView } from '@/modules/reading/tachistoscope/TachistoscopeSetupView';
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

describe('TachistoscopeSetupView', () => {
  test('主要要素が表示される', () => {
    renderWith(
      <TachistoscopeSetupView
        mode="en"
        onChangeMode={() => {}}
        flashMs={200}
        onChangeFlashMs={() => {}}
        rounds={10}
        onChangeRounds={() => {}}
        toeicLevel="500-700"
        settings={DEFAULT_READING_SETTINGS}
        onChangeSettings={() => {}}
        onStart={() => {}}
        onBack={() => {}}
      />,
    );
    expect(screen.getByTestId('tachist-setup-root')).toBeTruthy();
    expect(screen.getByTestId('tachist-mode-segmented')).toBeTruthy();
    expect(screen.getByTestId('tachist-flash-segmented')).toBeTruthy();
    expect(screen.getByTestId('tachist-rounds-segmented')).toBeTruthy();
    expect(screen.getByTestId('tachist-start-button')).toBeTruthy();
  });

  test('英単語モード時のみ TOEIC レベルセクションが表示される', () => {
    const { rerender } = render(
      <SafeAreaProvider initialMetrics={metrics}>
        <ThemeProvider initialPreference="dark" systemColorScheme="dark">
          <TachistoscopeSetupView
            mode="en"
            onChangeMode={() => {}}
            flashMs={200}
            onChangeFlashMs={() => {}}
            rounds={10}
            onChangeRounds={() => {}}
            toeicLevel="500-700"
            settings={DEFAULT_READING_SETTINGS}
            onChangeSettings={() => {}}
            onStart={() => {}}
            onBack={() => {}}
          />
        </ThemeProvider>
      </SafeAreaProvider>,
    );
    expect(screen.queryByTestId('tachist-toeic-section')).toBeTruthy();

    rerender(
      <SafeAreaProvider initialMetrics={metrics}>
        <ThemeProvider initialPreference="dark" systemColorScheme="dark">
          <TachistoscopeSetupView
            mode="ja"
            onChangeMode={() => {}}
            flashMs={200}
            onChangeFlashMs={() => {}}
            rounds={10}
            onChangeRounds={() => {}}
            toeicLevel="500-700"
            settings={DEFAULT_READING_SETTINGS}
            onChangeSettings={() => {}}
            onStart={() => {}}
            onBack={() => {}}
          />
        </ThemeProvider>
      </SafeAreaProvider>,
    );
    expect(screen.queryByTestId('tachist-toeic-section')).toBeNull();
  });

  test('開始ボタンで onStart が呼ばれる', () => {
    const onStart = jest.fn();
    renderWith(
      <TachistoscopeSetupView
        mode="en"
        onChangeMode={() => {}}
        flashMs={200}
        onChangeFlashMs={() => {}}
        rounds={10}
        onChangeRounds={() => {}}
        toeicLevel="500-700"
        settings={DEFAULT_READING_SETTINGS}
        onChangeSettings={() => {}}
        onStart={onStart}
        onBack={() => {}}
      />,
    );
    fireEvent.press(screen.getByTestId('tachist-start-button'));
    expect(onStart).toHaveBeenCalled();
  });

  test('TOEIC レベルが表示される（英単語モード時）', () => {
    renderWith(
      <TachistoscopeSetupView
        mode="en"
        onChangeMode={() => {}}
        flashMs={200}
        onChangeFlashMs={() => {}}
        rounds={10}
        onChangeRounds={() => {}}
        toeicLevel="500-700"
        settings={DEFAULT_READING_SETTINGS}
        onChangeSettings={() => {}}
        onStart={() => {}}
        onBack={() => {}}
      />,
    );
    const label = screen.getByTestId('tachist-toeic-label');
    expect(label.children.join('')).toContain('500');
  });
});
