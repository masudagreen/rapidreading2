/**
 * チャンク読み 開始前設定画面（ChunkSetupView）のレンダリング・操作テスト。
 *
 * - 主要 UI 要素が表示される
 * - チャンクサイズ SegmentedControl で onChangeChunkSize が呼ばれる
 * - 開始ボタンで onStart が呼ばれる
 * - CPM Stepper の +/- が ReadingSettings に反映される
 * - メトロノーム ON で詳細が展開される
 * - チャンクサイズ変更でプレビューが変わる
 */

import { fireEvent, render, screen } from '@testing-library/react-native';
import React from 'react';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { ChunkSetupView } from '@/modules/reading/chunk/ChunkSetupView';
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

describe('ChunkSetupView', () => {
  test('主要要素が表示される', () => {
    renderWith(
      <ChunkSetupView
        settings={DEFAULT_READING_SETTINGS}
        onChangeSettings={() => {}}
        selectedSampleId="botchan"
        onChangeSample={() => {}}
        chunkSize={3}
        onChangeChunkSize={() => {}}
        onStart={() => {}}
        onBack={() => {}}
      />,
    );
    expect(screen.getByTestId('chunk-setup-root')).toBeTruthy();
    expect(screen.getByTestId('chunk-sample-card')).toBeTruthy();
    expect(screen.getByTestId('chunk-size-segmented')).toBeTruthy();
    expect(screen.getByTestId('chunk-cpm-stepper')).toBeTruthy();
    expect(screen.getByTestId('chunk-fontsize-segmented')).toBeTruthy();
    expect(screen.getByTestId('chunk-metronome-toggle')).toBeTruthy();
    expect(screen.getByTestId('chunk-start-button')).toBeTruthy();
    expect(screen.getByTestId('chunk-preview')).toBeTruthy();
  });

  test('開始ボタンで onStart が呼ばれる', () => {
    const onStart = jest.fn();
    renderWith(
      <ChunkSetupView
        settings={DEFAULT_READING_SETTINGS}
        onChangeSettings={() => {}}
        selectedSampleId="botchan"
        onChangeSample={() => {}}
        chunkSize={3}
        onChangeChunkSize={() => {}}
        onStart={onStart}
        onBack={() => {}}
      />,
    );
    fireEvent.press(screen.getByTestId('chunk-start-button'));
    expect(onStart).toHaveBeenCalledTimes(1);
  });

  test('チャンクサイズ SegmentedControl の各セグメントで onChangeChunkSize が呼ばれる', () => {
    const onChangeChunkSize = jest.fn();
    renderWith(
      <ChunkSetupView
        settings={DEFAULT_READING_SETTINGS}
        onChangeSettings={() => {}}
        selectedSampleId="botchan"
        onChangeSample={() => {}}
        chunkSize={3}
        onChangeChunkSize={onChangeChunkSize}
        onStart={() => {}}
        onBack={() => {}}
      />,
    );
    fireEvent.press(screen.getByTestId('chunk-size-segmented-2'));
    expect(onChangeChunkSize).toHaveBeenLastCalledWith(2);
    fireEvent.press(screen.getByTestId('chunk-size-segmented-5'));
    expect(onChangeChunkSize).toHaveBeenLastCalledWith(5);
    fireEvent.press(screen.getByTestId('chunk-size-segmented-4'));
    expect(onChangeChunkSize).toHaveBeenLastCalledWith(4);
    expect(onChangeChunkSize).toHaveBeenCalledTimes(3);
  });

  test('CPM Stepper の + で 50 増える', () => {
    const onChange = jest.fn();
    renderWith(
      <ChunkSetupView
        settings={DEFAULT_READING_SETTINGS}
        onChangeSettings={onChange}
        selectedSampleId="botchan"
        onChangeSample={() => {}}
        chunkSize={3}
        onChangeChunkSize={() => {}}
        onStart={() => {}}
        onBack={() => {}}
      />,
    );
    fireEvent.press(screen.getByTestId('chunk-cpm-stepper-inc'));
    expect(onChange).toHaveBeenCalledTimes(1);
    const arg = onChange.mock.calls[0]?.[0];
    expect(arg?.cpm).toBe(DEFAULT_READING_SETTINGS.cpm + 50);
  });

  test('メトロノーム ON で詳細が展開される', () => {
    renderWith(
      <ChunkSetupView
        settings={{
          ...DEFAULT_READING_SETTINGS,
          metronome: { ...DEFAULT_READING_SETTINGS.metronome, enabled: true },
        }}
        onChangeSettings={() => {}}
        selectedSampleId="botchan"
        onChangeSample={() => {}}
        chunkSize={3}
        onChangeChunkSize={() => {}}
        onStart={() => {}}
        onBack={() => {}}
      />,
    );
    expect(screen.getByTestId('chunk-metronome-details')).toBeTruthy();
    expect(screen.getByTestId('chunk-bpm-stepper')).toBeTruthy();
    expect(screen.getByTestId('chunk-volume-segmented')).toBeTruthy();
  });

  test('チャンクサイズによってプレビュー文字列が変わる（小さいほど短い）', () => {
    const { rerender } = render(
      <SafeAreaProvider initialMetrics={metrics}>
        <ThemeProvider initialPreference="dark" systemColorScheme="dark">
          <ChunkSetupView
            settings={DEFAULT_READING_SETTINGS}
            onChangeSettings={() => {}}
            selectedSampleId="botchan"
            onChangeSample={() => {}}
            chunkSize={2}
            onChangeChunkSize={() => {}}
            onStart={() => {}}
            onBack={() => {}}
          />
        </ThemeProvider>
      </SafeAreaProvider>,
    );
    const small = screen.getByTestId('chunk-preview-text').props.children;

    rerender(
      <SafeAreaProvider initialMetrics={metrics}>
        <ThemeProvider initialPreference="dark" systemColorScheme="dark">
          <ChunkSetupView
            settings={DEFAULT_READING_SETTINGS}
            onChangeSettings={() => {}}
            selectedSampleId="botchan"
            onChangeSample={() => {}}
            chunkSize={5}
            onChangeChunkSize={() => {}}
            onStart={() => {}}
            onBack={() => {}}
          />
        </ThemeProvider>
      </SafeAreaProvider>,
    );
    const big = screen.getByTestId('chunk-preview-text').props.children;
    // children は配列（"「" + preview + "」"）
    const stringify = (c: unknown): string =>
      Array.isArray(c) ? c.map(String).join('') : String(c);
    expect(stringify(big).length).toBeGreaterThan(stringify(small).length);
  });
});
