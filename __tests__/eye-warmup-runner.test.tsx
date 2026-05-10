/**
 * 眼筋トレーニング Runner（EyeWarmupRunnerView）のレンダリングテスト。
 *
 * - rAF を抑止しつつ、初期表示の主要要素を確認
 * - × ボタンで onAbort
 * - メトロノームトグル
 */

import { fireEvent, render, screen } from '@testing-library/react-native';
import React from 'react';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { EyeWarmupRunnerView } from '@/modules/reading/eye-warmup/EyeWarmupRunnerView';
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

describe('EyeWarmupRunnerView', () => {
  // テスト環境では rAF が即座にループを進めて状態が瞬時に finished に達する。
  // ここでは rAF を no-op にして「マウント直後」の状態を観察する（rsvp-runner-test と同方針）。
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

  test('初期表示でフッターが表示される', () => {
    renderWith(
      <EyeWarmupRunnerView
        pattern="vertical"
        totalSets={3}
        metronome={DEFAULT_METRONOME}
        onAbort={() => {}}
        onCompleted={() => {}}
      />,
    );
    expect(screen.getByTestId('eye-runner-root')).toBeTruthy();
    expect(screen.getByTestId('eye-runner-field')).toBeTruthy();
    expect(screen.getByTestId('eye-runner-footer')).toBeTruthy();
    expect(screen.getByTestId('eye-runner-footer-remaining')).toBeTruthy();
  });

  test('× ボタンで onAbort', () => {
    const onAbort = jest.fn();
    renderWith(
      <EyeWarmupRunnerView
        pattern="vertical"
        totalSets={3}
        metronome={DEFAULT_METRONOME}
        onAbort={onAbort}
        onCompleted={() => {}}
      />,
    );
    fireEvent.press(screen.getByTestId('eye-runner-close'));
    expect(onAbort).toHaveBeenCalled();
  });

  test('メトロノームトグルが反映される', () => {
    const onChange = jest.fn();
    renderWith(
      <EyeWarmupRunnerView
        pattern="circular"
        totalSets={1}
        metronome={DEFAULT_METRONOME}
        onMetronomeChange={onChange}
        onAbort={() => {}}
        onCompleted={() => {}}
      />,
    );
    fireEvent.press(screen.getByTestId('eye-runner-footer-sound-toggle'));
    expect(onChange).toHaveBeenCalled();
    expect(onChange.mock.calls[0]?.[0].enabled).toBe(true);
  });
});
