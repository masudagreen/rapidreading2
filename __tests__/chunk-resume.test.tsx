/**
 * v1.1 Sprint 9：ChunkSetupView の ResumeFromCard 統合テスト。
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

describe('ChunkSetupView v1.1 ResumeFromCard 統合', () => {
  test('currentPosition=0 では ResumeFromCard を表示しない', () => {
    renderWith(
      <ChunkSetupView
        settings={DEFAULT_READING_SETTINGS}
        onChangeSettings={() => {}}
        selectedSampleId="botchan"
        onChangeSample={() => {}}
        chunkSize={3}
        onChangeChunkSize={() => {}}
        currentPosition={0}
        onStart={() => {}}
        onBack={() => {}}
      />,
    );
    expect(screen.queryByTestId('chunk-resume-card')).toBeNull();
    expect(screen.getByTestId('chunk-start-button')).toBeTruthy();
  });

  test('currentPosition>0 で ResumeFromCard を表示し、開始するボタンを隠す', () => {
    renderWith(
      <ChunkSetupView
        settings={DEFAULT_READING_SETTINGS}
        onChangeSettings={() => {}}
        selectedSampleId="botchan"
        onChangeSample={() => {}}
        chunkSize={3}
        onChangeChunkSize={() => {}}
        currentPosition={50}
        onStart={() => {}}
        onResume={() => {}}
        onRestart={() => {}}
        onBack={() => {}}
      />,
    );
    expect(screen.getByTestId('chunk-resume-card')).toBeTruthy();
    expect(screen.queryByTestId('chunk-start-button')).toBeNull();
  });

  test('続きから / 最初から で適切なコールバックが呼ばれる', () => {
    const onResume = jest.fn();
    const onRestart = jest.fn();
    renderWith(
      <ChunkSetupView
        settings={DEFAULT_READING_SETTINGS}
        onChangeSettings={() => {}}
        selectedSampleId="merosu"
        onChangeSample={() => {}}
        chunkSize={3}
        onChangeChunkSize={() => {}}
        currentPosition={50}
        onStart={() => {}}
        onResume={onResume}
        onRestart={onRestart}
        onBack={() => {}}
      />,
    );
    fireEvent.press(screen.getByTestId('chunk-resume-card-resume'));
    expect(onResume).toHaveBeenCalledTimes(1);
    fireEvent.press(screen.getByTestId('chunk-resume-card-restart'));
    expect(onRestart).toHaveBeenCalledTimes(1);
  });

  test('サンプルカードに scope と文字数が表示される（v1.1）', () => {
    renderWith(
      <ChunkSetupView
        settings={DEFAULT_READING_SETTINGS}
        onChangeSettings={() => {}}
        selectedSampleId="rashomon"
        onChangeSample={() => {}}
        chunkSize={3}
        onChangeChunkSize={() => {}}
        currentPosition={0}
        onStart={() => {}}
        onBack={() => {}}
      />,
    );
    expect(screen.getByTestId('chunk-sample-scope')).toBeTruthy();
  });
});
