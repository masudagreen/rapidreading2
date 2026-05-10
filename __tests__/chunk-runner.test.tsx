/**
 * ChunkRunnerView のレンダリング・操作テスト。
 *
 * - 最初のグループ（複数文節をスペース連結）が画面に出る
 * - × ボタンで onAbort
 * - 中央タップで一時停止オーバーレイ
 * - メトロノームトグル切替
 *
 * RsvpRunnerView と構造が近いため、rAF を no-op にして「マウント直後」を観察する戦略を採る。
 */

import { fireEvent, render, screen } from '@testing-library/react-native';
import React from 'react';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { ChunkRunnerView } from '@/modules/reading/chunk/ChunkRunnerView';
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

describe('ChunkRunnerView', () => {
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

  test('最初のチャンクグループがレンダリングされる', () => {
    renderWith(
      <ChunkRunnerView
        chunks={['主人は 時々', '酒を 飲む。']}
        cpm={300}
        fontSize="M"
        metronome={DEFAULT_METRONOME}
        onAbort={() => {}}
        onCompleted={() => {}}
      />,
    );
    expect(screen.getByTestId('chunk-runner-root')).toBeTruthy();
    expect(screen.getByTestId('chunk-runner-word')).toBeTruthy();
    expect(screen.getByTestId('chunk-runner-footer')).toBeTruthy();
    expect(screen.getByTestId('chunk-runner-footer-remaining')).toBeTruthy();
  });

  test('× ボタンで onAbort が呼ばれる', () => {
    const onAbort = jest.fn();
    renderWith(
      <ChunkRunnerView
        chunks={['主人は 時々', '酒を 飲む。']}
        cpm={300}
        fontSize="M"
        metronome={DEFAULT_METRONOME}
        onAbort={onAbort}
        onCompleted={() => {}}
      />,
    );
    fireEvent.press(screen.getByTestId('chunk-runner-close'));
    expect(onAbort).toHaveBeenCalledTimes(1);
  });

  test('中央タップで一時停止オーバーレイが現れる', () => {
    renderWith(
      <ChunkRunnerView
        chunks={['主人は 時々', '酒を 飲む。']}
        cpm={300}
        fontSize="M"
        metronome={DEFAULT_METRONOME}
        onAbort={() => {}}
        onCompleted={() => {}}
      />,
    );
    expect(screen.queryByTestId('chunk-runner-paused-overlay')).toBeNull();
    fireEvent.press(screen.getByTestId('chunk-runner-center'));
    expect(screen.getByTestId('chunk-runner-paused-overlay')).toBeTruthy();
    expect(screen.getByTestId('chunk-runner-resume')).toBeTruthy();
  });

  test('メトロノームトグルが切り替わる', () => {
    const onMetronomeChange = jest.fn();
    renderWith(
      <ChunkRunnerView
        chunks={['主人は 時々']}
        cpm={300}
        fontSize="M"
        metronome={{ ...DEFAULT_METRONOME, enabled: false }}
        onMetronomeChange={onMetronomeChange}
        onAbort={() => {}}
        onCompleted={() => {}}
      />,
    );
    fireEvent.press(screen.getByTestId('chunk-runner-footer-sound-toggle'));
    expect(onMetronomeChange).toHaveBeenCalledTimes(1);
    const arg = onMetronomeChange.mock.calls[0]?.[0];
    expect(arg?.enabled).toBe(true);
  });

  test('v1.3：フッターに残り秒数（数字のみ）が表示される', () => {
    renderWith(
      <ChunkRunnerView
        chunks={['主人は 時々']}
        cpm={450}
        fontSize="M"
        metronome={DEFAULT_METRONOME}
        onAbort={() => {}}
        onCompleted={() => {}}
      />,
    );
    const remaining = screen.getByTestId('chunk-runner-footer-remaining');
    expect(String(remaining.props.children)).toMatch(/^\d+$/);
  });
});
