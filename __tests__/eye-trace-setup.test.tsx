/**
 * 視点追従訓練 開始前画面（EyeTraceSetupView）のレンダリングテスト。
 */

import { fireEvent, render, screen } from '@testing-library/react-native';
import React from 'react';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import type { TargetMode } from '@/components';
import { EyeTraceSetupView } from '@/modules/reading/eye-trace';
import type { EyeTraceSetupViewProps } from '@/modules/reading/eye-trace';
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

const baseProps = (overrides: Partial<EyeTraceSetupViewProps> = {}): EyeTraceSetupViewProps => ({
  totalLaps: 1,
  onChangeTotalLaps: () => {},
  targetMode: 'word' as TargetMode,
  onChangeTargetMode: () => {},
  reviewOnAbort: true,
  onChangeReviewOnAbort: () => {},
  speedScale: 2,
  onChangeSpeedScale: () => {},
  settings: DEFAULT_READING_SETTINGS,
  onChangeSettings: () => {},
  onStart: () => {},
  onBack: () => {},
  ...overrides,
});

describe('EyeTraceSetupView', () => {
  test('主要要素が表示される', () => {
    renderWith(<EyeTraceSetupView {...baseProps()} />);
    expect(screen.getByTestId('trace-setup-root')).toBeTruthy();
    expect(screen.getByTestId('trace-laps-segmented')).toBeTruthy();
    expect(screen.getByTestId('trace-target-mode')).toBeTruthy();
    expect(screen.getByTestId('trace-target-mode-mark')).toBeTruthy();
    expect(screen.getByTestId('trace-target-mode-word')).toBeTruthy();
    expect(screen.getByTestId('trace-target-mode-idiom')).toBeTruthy();
    expect(screen.getByTestId('trace-metronome-toggle')).toBeTruthy();
    expect(screen.getByTestId('trace-review-on-abort-toggle')).toBeTruthy();
    expect(screen.getByTestId('trace-patterns-disclosure')).toBeTruthy();
    expect(screen.getByTestId('trace-start-button')).toBeTruthy();
  });

  test('周回数を切り替えると onChangeTotalLaps(2) が呼ばれる', () => {
    const onChange = jest.fn();
    renderWith(<EyeTraceSetupView {...baseProps({ onChangeTotalLaps: onChange })} />);
    const tab2 = screen.getByLabelText('2 周、約 4 分');
    fireEvent.press(tab2);
    expect(onChange).toHaveBeenCalledWith(2);
  });

  test('TargetModeSelector で mark を選ぶと onChangeTargetMode("mark")', () => {
    const onChange = jest.fn();
    renderWith(<EyeTraceSetupView {...baseProps({ onChangeTargetMode: onChange })} />);
    fireEvent.press(screen.getByTestId('trace-target-mode-mark'));
    expect(onChange).toHaveBeenCalledWith('mark');
  });

  test('mark モードでは中断時レビュー設定と TOEIC レベルが非表示', () => {
    renderWith(
      <EyeTraceSetupView
        {...baseProps({ targetMode: 'mark', toeicLevelLabel: 'TOEIC 500〜700（中級）' })}
      />,
    );
    expect(screen.queryByTestId('trace-review-on-abort-toggle')).toBeNull();
    expect(screen.queryByTestId('trace-toeic-level-label')).toBeNull();
  });

  test('開始ボタンで onStart が呼ばれる', () => {
    const onStart = jest.fn();
    renderWith(<EyeTraceSetupView {...baseProps({ onStart })} />);
    fireEvent.press(screen.getByTestId('trace-start-button'));
    expect(onStart).toHaveBeenCalled();
  });

  test('reviewOnAbort トグルで onChangeReviewOnAbort(false)', () => {
    const onChange = jest.fn();
    renderWith(<EyeTraceSetupView {...baseProps({ onChangeReviewOnAbort: onChange })} />);
    fireEvent.press(screen.getByTestId('trace-review-on-abort-toggle'));
    expect(onChange).toHaveBeenCalledWith(false);
  });

  test('速度セレクタで 4× を選ぶと onChangeSpeedScale(4)', () => {
    const onChange = jest.fn();
    renderWith(<EyeTraceSetupView {...baseProps({ onChangeSpeedScale: onChange })} />);
    expect(screen.getByTestId('trace-speed-segmented')).toBeTruthy();
    fireEvent.press(screen.getByLabelText('4 倍速、最速'));
    expect(onChange).toHaveBeenCalledWith(4);
  });

  test('速度セレクタで 1.5× を選ぶと onChangeSpeedScale(1.5)', () => {
    const onChange = jest.fn();
    renderWith(<EyeTraceSetupView {...baseProps({ onChangeSpeedScale: onChange })} />);
    fireEvent.press(screen.getByLabelText('1.5 倍速'));
    expect(onChange).toHaveBeenCalledWith(1.5);
  });

  test('パターン Disclosure を開くと 7 パターン名が表示される', () => {
    renderWith(<EyeTraceSetupView {...baseProps()} />);
    expect(screen.queryByTestId('trace-patterns-list')).toBeNull();
    fireEvent.press(screen.getByTestId('trace-patterns-disclosure'));
    expect(screen.getByTestId('trace-patterns-list')).toBeTruthy();
    expect(screen.getByTestId('trace-pattern-item-vertical')).toBeTruthy();
    expect(screen.getByTestId('trace-pattern-item-bounce')).toBeTruthy();
  });

  test('TOEIC レベル ラベルが渡されると表示される（mark 以外）', () => {
    renderWith(
      <EyeTraceSetupView
        {...baseProps({ targetMode: 'word', toeicLevelLabel: 'TOEIC 500〜700（中級）' })}
      />,
    );
    expect(screen.getByTestId('trace-toeic-level-label')).toBeTruthy();
  });
});
