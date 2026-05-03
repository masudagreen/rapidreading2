/**
 * TargetModeSelector — components.md セクション 25（v1.1 新規）。
 *
 * - 3 択（mark / word / idiom）が表示される
 * - 選択中の値で onChange が呼ばれる
 * - disabledModes に含まれるセグメントは押下できない
 * - a11y label が SR 用に意味のあるテキストになっている
 */

import { fireEvent, render, screen } from '@testing-library/react-native';
import React from 'react';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { TargetModeSelector } from '@/components';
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

describe('TargetModeSelector', () => {
  test('3 択が並ぶ', () => {
    renderWith(
      <TargetModeSelector value="mark" onChange={() => {}} testID="tm" />,
    );
    expect(screen.getByTestId('tm-mark')).toBeTruthy();
    expect(screen.getByTestId('tm-word')).toBeTruthy();
    expect(screen.getByTestId('tm-idiom')).toBeTruthy();
    expect(screen.getByText('マーク')).toBeTruthy();
    expect(screen.getByText('英単語')).toBeTruthy();
    expect(screen.getByText('英熟語')).toBeTruthy();
  });

  test('未選択セグメントを押すと onChange が呼ばれる', () => {
    const onChange = jest.fn();
    renderWith(
      <TargetModeSelector value="mark" onChange={onChange} testID="tm" />,
    );
    fireEvent.press(screen.getByTestId('tm-word'));
    expect(onChange).toHaveBeenCalledWith('word');
  });

  test('選択中セグメントは accessibilityState.selected=true', () => {
    renderWith(
      <TargetModeSelector value="word" onChange={() => {}} testID="tm" />,
    );
    const wordSeg = screen.getByTestId('tm-word');
    expect(wordSeg.props.accessibilityState?.selected).toBe(true);
    const markSeg = screen.getByTestId('tm-mark');
    expect(markSeg.props.accessibilityState?.selected).toBe(false);
  });

  test('disabledModes=["mark"] でマークセグメントが disabled', () => {
    const onChange = jest.fn();
    renderWith(
      <TargetModeSelector
        value="word"
        onChange={onChange}
        disabledModes={['mark']}
        testID="tm"
      />,
    );
    const markSeg = screen.getByTestId('tm-mark');
    expect(markSeg.props.accessibilityState?.disabled).toBe(true);
    fireEvent.press(markSeg);
    expect(onChange).not.toHaveBeenCalled();
  });

  test('a11y label がスクリーンリーダー向けに用意されている', () => {
    renderWith(
      <TargetModeSelector value="mark" onChange={() => {}} testID="tm" />,
    );
    const wordSeg = screen.getByTestId('tm-word');
    expect(wordSeg.props.accessibilityLabel).toContain('英単語');
    const idiomSeg = screen.getByTestId('tm-idiom');
    expect(idiomSeg.props.accessibilityLabel).toContain('英熟語');
  });
});
