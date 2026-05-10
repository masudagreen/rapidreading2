/**
 * タキストスコープ Runner（TachistoscopeRunnerView）の最小レンダリングテスト。
 */

import { fireEvent, render, screen } from '@testing-library/react-native';
import React from 'react';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { TachistoscopeRunnerView } from '@/modules/reading/tachistoscope/TachistoscopeRunnerView';
import { DEFAULT_METRONOME } from '@/modules/training/metronome/engine';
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

describe('TachistoscopeRunnerView', () => {
  let rafSpy: jest.SpyInstance;
  let cafSpy: jest.SpyInstance;
  beforeEach(() => {
    rafSpy = jest
      .spyOn(globalThis, 'requestAnimationFrame')
      .mockImplementation(() => 0);
    cafSpy = jest
      .spyOn(globalThis, 'cancelAnimationFrame')
      .mockImplementation(() => undefined);
  });
  afterEach(() => {
    rafSpy.mockRestore();
    cafSpy.mockRestore();
  });

  test('レンダー直後に root / center / progress / meta が描画される', () => {
    renderWith(
      <TachistoscopeRunnerView
        items={['cat', 'dog']}
        flashMs={200}
        metronome={DEFAULT_METRONOME}
        onAbort={() => {}}
        onCompleted={() => {}}
      />,
    );
    expect(screen.getByTestId('tachist-runner-root')).toBeTruthy();
    expect(screen.getByTestId('tachist-runner-center')).toBeTruthy();
    expect(screen.getByTestId('tachist-runner-footer')).toBeTruthy();
    expect(screen.getByTestId('tachist-runner-footer-remaining')).toBeTruthy();
  });

  test('× で onAbort', () => {
    const onAbort = jest.fn();
    renderWith(
      <TachistoscopeRunnerView
        items={['cat']}
        flashMs={200}
        metronome={DEFAULT_METRONOME}
        onAbort={onAbort}
        onCompleted={() => {}}
      />,
    );
    fireEvent.press(screen.getByTestId('tachist-runner-close'));
    expect(onAbort).toHaveBeenCalled();
  });

  test('進捗バーが描画される', () => {
    renderWith(
      <TachistoscopeRunnerView
        items={['cat', 'dog']}
        flashMs={200}
        metronome={DEFAULT_METRONOME}
        onAbort={() => {}}
        onCompleted={() => {}}
      />,
    );
    expect(screen.getByTestId('tachist-runner-footer')).toBeTruthy();
    expect(screen.getByTestId('tachist-runner-footer-remaining')).toBeTruthy();
  });
});
