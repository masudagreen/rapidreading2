/**
 * RSVP 訓練画面（RsvpRunnerView）のレンダリングテスト。
 *
 * - 訓練文（最初のチャンク）が画面に表示される
 * - × ボタンで onAbort が呼ばれる
 * - 中央タップで一時停止（ボタンが現れる）→ 再開
 */

import { fireEvent, render, screen } from '@testing-library/react-native';
import React from 'react';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { RsvpRunnerView } from '@/modules/reading/rsvp/RsvpRunnerView';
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

describe('RsvpRunnerView', () => {
  // テスト環境では requestAnimationFrame の polyfill が即座にループを進めてしまい、
  // ステートが瞬時に finished に達する。ここでは rAF を no-op にして「マウント直後」の
  // ステートを観察する。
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

  test('最初のチャンクがレンダリングされる', () => {
    renderWith(
      <RsvpRunnerView
        chunks={['主人は', '時々']}
        cpm={300}
        fontSize="M"
        metronome={DEFAULT_METRONOME}
        onAbort={() => {}}
        onCompleted={() => {}}
      />,
    );
    // word の wrapping View（accessibility 非表示の Text を内部に含む）
    const wordWrap = screen.getByTestId('rsvp-runner-word');
    expect(wordWrap).toBeTruthy();
    // 進捗インジケータも表示されている
    expect(screen.getByTestId('rsvp-runner-progress')).toBeTruthy();
  });

  test('× ボタンで onAbort が呼ばれる', () => {
    const onAbort = jest.fn();
    renderWith(
      <RsvpRunnerView
        chunks={['主人は', '時々']}
        cpm={300}
        fontSize="M"
        metronome={DEFAULT_METRONOME}
        onAbort={onAbort}
        onCompleted={() => {}}
      />,
    );
    fireEvent.press(screen.getByTestId('rsvp-runner-close'));
    expect(onAbort).toHaveBeenCalledTimes(1);
  });

  test('中央タップで一時停止オーバーレイが現れる', () => {
    renderWith(
      <RsvpRunnerView
        chunks={['主人は', '時々']}
        cpm={300}
        fontSize="M"
        metronome={DEFAULT_METRONOME}
        onAbort={() => {}}
        onCompleted={() => {}}
      />,
    );

    // 初期は overlay 無し
    expect(screen.queryByTestId('rsvp-runner-paused-overlay')).toBeNull();

    // 中央タップで pause
    fireEvent.press(screen.getByTestId('rsvp-runner-center'));

    expect(screen.getByTestId('rsvp-runner-paused-overlay')).toBeTruthy();
    expect(screen.getByTestId('rsvp-runner-resume')).toBeTruthy();
  });

  test('メトロノームトグルが切り替わる', () => {
    const onMetronomeChange = jest.fn();
    renderWith(
      <RsvpRunnerView
        chunks={['主人は', '時々']}
        cpm={300}
        fontSize="M"
        metronome={{ ...DEFAULT_METRONOME, enabled: false }}
        onMetronomeChange={onMetronomeChange}
        onAbort={() => {}}
        onCompleted={() => {}}
      />,
    );
    fireEvent.press(screen.getByTestId('rsvp-runner-metronome-toggle'));
    expect(onMetronomeChange).toHaveBeenCalledTimes(1);
    const arg = onMetronomeChange.mock.calls[0]?.[0];
    expect(arg?.enabled).toBe(true);
  });
});
