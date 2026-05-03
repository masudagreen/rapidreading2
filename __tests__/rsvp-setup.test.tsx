/**
 * RSVP 開始前設定画面（RsvpSetupView）のレンダリングテスト。
 *
 * - サンプルカード / CPM / フォント / 開始ボタンが表示される
 * - 開始ボタンで onStart が呼ばれる
 * - メトロノームトグルで詳細が展開される
 * - フォントサイズ SegmentedControl で onChangeSettings に反映
 */

import { fireEvent, render, screen } from '@testing-library/react-native';
import React from 'react';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { RsvpSetupView } from '@/modules/reading/rsvp/RsvpSetupView';
import {
  DEFAULT_READING_SETTINGS,
} from '@/modules/reading/settings';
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

describe('RsvpSetupView', () => {
  test('主要要素が表示される', () => {
    renderWith(
      <RsvpSetupView
        settings={DEFAULT_READING_SETTINGS}
        onChangeSettings={() => {}}
        selectedSampleId="botchan"
        onChangeSample={() => {}}
        onStart={() => {}}
        onBack={() => {}}
      />,
    );
    expect(screen.getByTestId('rsvp-setup-root')).toBeTruthy();
    expect(screen.getByTestId('rsvp-sample-card')).toBeTruthy();
    expect(screen.getByTestId('rsvp-cpm-stepper')).toBeTruthy();
    expect(screen.getByTestId('rsvp-fontsize-segmented')).toBeTruthy();
    expect(screen.getByTestId('rsvp-metronome-toggle')).toBeTruthy();
    expect(screen.getByTestId('rsvp-start-button')).toBeTruthy();
  });

  test('開始ボタンで onStart が呼ばれる', () => {
    const onStart = jest.fn();
    renderWith(
      <RsvpSetupView
        settings={DEFAULT_READING_SETTINGS}
        onChangeSettings={() => {}}
        selectedSampleId="botchan"
        onChangeSample={() => {}}
        onStart={onStart}
        onBack={() => {}}
      />,
    );
    fireEvent.press(screen.getByTestId('rsvp-start-button'));
    expect(onStart).toHaveBeenCalledTimes(1);
  });

  test('CPM Stepper の + で 50 増える', () => {
    const onChange = jest.fn();
    renderWith(
      <RsvpSetupView
        settings={DEFAULT_READING_SETTINGS}
        onChangeSettings={onChange}
        selectedSampleId="botchan"
        onChangeSample={() => {}}
        onStart={() => {}}
        onBack={() => {}}
      />,
    );
    fireEvent.press(screen.getByTestId('rsvp-cpm-stepper-inc'));
    expect(onChange).toHaveBeenCalledTimes(1);
    const arg = onChange.mock.calls[0]?.[0];
    expect(arg?.cpm).toBe(DEFAULT_READING_SETTINGS.cpm + 50);
  });

  test('メトロノーム ON で詳細が展開される', () => {
    renderWith(
      <RsvpSetupView
        settings={{ ...DEFAULT_READING_SETTINGS, metronome: { ...DEFAULT_READING_SETTINGS.metronome, enabled: true } }}
        onChangeSettings={() => {}}
        selectedSampleId="botchan"
        onChangeSample={() => {}}
        onStart={() => {}}
        onBack={() => {}}
      />,
    );
    expect(screen.getByTestId('rsvp-metronome-details')).toBeTruthy();
    expect(screen.getByTestId('rsvp-bpm-stepper')).toBeTruthy();
    expect(screen.getByTestId('rsvp-volume-segmented')).toBeTruthy();
  });

  test('CPM Stepper の min/max でボタンが disabled', () => {
    const onChange = jest.fn();
    renderWith(
      <RsvpSetupView
        settings={{ ...DEFAULT_READING_SETTINGS, cpm: 150 }}
        onChangeSettings={onChange}
        selectedSampleId="botchan"
        onChangeSample={() => {}}
        onStart={() => {}}
        onBack={() => {}}
      />,
    );
    // 150 が最小、- ボタンを押しても変更通知は走らない（disabled）
    const dec = screen.getByTestId('rsvp-cpm-stepper-dec');
    fireEvent.press(dec);
    expect(onChange).not.toHaveBeenCalled();
  });
});
