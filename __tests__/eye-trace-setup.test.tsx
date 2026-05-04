/**
 * 視点追従訓練 開始前画面（EyeTraceSetupView）のレンダリングテスト。
 */

import { fireEvent, render, screen } from '@testing-library/react-native';
import React from 'react';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { EyeTraceSetupView } from '@/modules/reading/eye-trace';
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

describe('EyeTraceSetupView', () => {
  test('主要要素が表示される', () => {
    renderWith(
      <EyeTraceSetupView
        totalLaps={1}
        onChangeTotalLaps={() => {}}
        vocabKind="any"
        onChangeVocabKind={() => {}}
        reviewOnAbort={true}
        onChangeReviewOnAbort={() => {}}
        speedScale={2}
        onChangeSpeedScale={() => {}}
        settings={DEFAULT_READING_SETTINGS}
        onChangeSettings={() => {}}
        onStart={() => {}}
        onBack={() => {}}
      />,
    );
    expect(screen.getByTestId('trace-setup-root')).toBeTruthy();
    expect(screen.getByTestId('trace-laps-segmented')).toBeTruthy();
    expect(screen.getByTestId('trace-vocab-kind')).toBeTruthy();
    expect(screen.getByTestId('trace-vocab-kind-any')).toBeTruthy();
    expect(screen.getByTestId('trace-vocab-kind-word')).toBeTruthy();
    expect(screen.getByTestId('trace-vocab-kind-idiom')).toBeTruthy();
    expect(screen.getByTestId('trace-metronome-toggle')).toBeTruthy();
    expect(screen.getByTestId('trace-review-on-abort-toggle')).toBeTruthy();
    expect(screen.getByTestId('trace-patterns-disclosure')).toBeTruthy();
    expect(screen.getByTestId('trace-start-button')).toBeTruthy();
  });

  test('周回数を切り替えると onChangeTotalLaps(2) が呼ばれる', () => {
    const onChange = jest.fn();
    renderWith(
      <EyeTraceSetupView
        totalLaps={1}
        onChangeTotalLaps={onChange}
        vocabKind="any"
        onChangeVocabKind={() => {}}
        reviewOnAbort={true}
        onChangeReviewOnAbort={() => {}}
        speedScale={2}
        onChangeSpeedScale={() => {}}
        settings={DEFAULT_READING_SETTINGS}
        onChangeSettings={() => {}}
        onStart={() => {}}
        onBack={() => {}}
      />,
    );
    // SegmentedControl の各セグメントは options.value で識別可能
    const seg = screen.getByTestId('trace-laps-segmented');
    expect(seg).toBeTruthy();
    // onChange は SegmentedControl 内の Pressable から発火、2 つ目を押す
    // testID が個別に振られていないため、accessibilityLabel 経由でアクセス
    const tab2 = screen.getByLabelText('2 周、約 4 分');
    fireEvent.press(tab2);
    expect(onChange).toHaveBeenCalledWith(2);
  });

  test('VocabKindSelector で word を選ぶと onChangeVocabKind("word")', () => {
    const onChange = jest.fn();
    renderWith(
      <EyeTraceSetupView
        totalLaps={1}
        onChangeTotalLaps={() => {}}
        vocabKind="any"
        onChangeVocabKind={onChange}
        reviewOnAbort={true}
        onChangeReviewOnAbort={() => {}}
        speedScale={2}
        onChangeSpeedScale={() => {}}
        settings={DEFAULT_READING_SETTINGS}
        onChangeSettings={() => {}}
        onStart={() => {}}
        onBack={() => {}}
      />,
    );
    fireEvent.press(screen.getByTestId('trace-vocab-kind-word'));
    expect(onChange).toHaveBeenCalledWith('word');
  });

  test('開始ボタンで onStart が呼ばれる', () => {
    const onStart = jest.fn();
    renderWith(
      <EyeTraceSetupView
        totalLaps={1}
        onChangeTotalLaps={() => {}}
        vocabKind="any"
        onChangeVocabKind={() => {}}
        reviewOnAbort={true}
        onChangeReviewOnAbort={() => {}}
        speedScale={2}
        onChangeSpeedScale={() => {}}
        settings={DEFAULT_READING_SETTINGS}
        onChangeSettings={() => {}}
        onStart={onStart}
        onBack={() => {}}
      />,
    );
    fireEvent.press(screen.getByTestId('trace-start-button'));
    expect(onStart).toHaveBeenCalled();
  });

  test('reviewOnAbort トグルで onChangeReviewOnAbort(false)', () => {
    const onChange = jest.fn();
    renderWith(
      <EyeTraceSetupView
        totalLaps={1}
        onChangeTotalLaps={() => {}}
        vocabKind="any"
        onChangeVocabKind={() => {}}
        reviewOnAbort={true}
        onChangeReviewOnAbort={onChange}
        speedScale={2}
        onChangeSpeedScale={() => {}}
        settings={DEFAULT_READING_SETTINGS}
        onChangeSettings={() => {}}
        onStart={() => {}}
        onBack={() => {}}
      />,
    );
    fireEvent.press(screen.getByTestId('trace-review-on-abort-toggle'));
    expect(onChange).toHaveBeenCalledWith(false);
  });

  test('速度セレクタで 6× を選ぶと onChangeSpeedScale(6)', () => {
    const onChange = jest.fn();
    renderWith(
      <EyeTraceSetupView
        totalLaps={1}
        onChangeTotalLaps={() => {}}
        vocabKind="any"
        onChangeVocabKind={() => {}}
        reviewOnAbort={true}
        onChangeReviewOnAbort={() => {}}
        speedScale={2}
        onChangeSpeedScale={onChange}
        settings={DEFAULT_READING_SETTINGS}
        onChangeSettings={() => {}}
        onStart={() => {}}
        onBack={() => {}}
      />,
    );
    expect(screen.getByTestId('trace-speed-segmented')).toBeTruthy();
    fireEvent.press(screen.getByLabelText('6 倍速、最速'));
    expect(onChange).toHaveBeenCalledWith(6);
  });

  test('パターン Disclosure を開くと 7 パターン名が表示される', () => {
    renderWith(
      <EyeTraceSetupView
        totalLaps={1}
        onChangeTotalLaps={() => {}}
        vocabKind="any"
        onChangeVocabKind={() => {}}
        reviewOnAbort={true}
        onChangeReviewOnAbort={() => {}}
        speedScale={2}
        onChangeSpeedScale={() => {}}
        settings={DEFAULT_READING_SETTINGS}
        onChangeSettings={() => {}}
        onStart={() => {}}
        onBack={() => {}}
      />,
    );
    // 初期は閉じている
    expect(screen.queryByTestId('trace-patterns-list')).toBeNull();
    fireEvent.press(screen.getByTestId('trace-patterns-disclosure'));
    expect(screen.getByTestId('trace-patterns-list')).toBeTruthy();
    expect(screen.getByTestId('trace-pattern-item-vertical')).toBeTruthy();
    expect(screen.getByTestId('trace-pattern-item-bounce')).toBeTruthy();
  });

  test('TOEIC レベル ラベルが渡されると表示される', () => {
    renderWith(
      <EyeTraceSetupView
        totalLaps={1}
        onChangeTotalLaps={() => {}}
        vocabKind="any"
        onChangeVocabKind={() => {}}
        reviewOnAbort={true}
        onChangeReviewOnAbort={() => {}}
        speedScale={2}
        onChangeSpeedScale={() => {}}
        settings={DEFAULT_READING_SETTINGS}
        onChangeSettings={() => {}}
        toeicLevelLabel="TOEIC 500〜700（中級）"
        onStart={() => {}}
        onBack={() => {}}
      />,
    );
    expect(screen.getByTestId('trace-toeic-level-label')).toBeTruthy();
  });
});
