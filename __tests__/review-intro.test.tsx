/**
 * ReviewIntroView テスト（screens.md 5.2 + 機能 11 受け入れ基準）。
 *
 * - 「はじめる」「あとで」「× 閉じる」のコールバック
 * - autoDismiss=true の場合、タイマーで onSkip が呼ばれる
 * - 単語数 n の表示
 */

import { act, fireEvent, render, screen } from '@testing-library/react-native';
import React from 'react';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { ReviewIntroView } from '@/modules/reading/review';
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

describe('ReviewIntroView', () => {
  test('単語数が表示される', () => {
    renderWith(
      <ReviewIntroView wordCount={8} onStart={() => {}} onSkip={() => {}} />,
    );
    // 数値「8」を含む Text 要素を探す
    expect(screen.queryByText('8 個')).toBeTruthy();
  });

  test('「はじめる」ボタンで onStart', () => {
    const onStart = jest.fn();
    renderWith(
      <ReviewIntroView wordCount={3} onStart={onStart} onSkip={() => {}} />,
    );
    fireEvent.press(screen.getByTestId('review-intro-start'));
    expect(onStart).toHaveBeenCalledTimes(1);
  });

  test('「あとで」ボタンで onSkip', () => {
    const onSkip = jest.fn();
    renderWith(
      <ReviewIntroView wordCount={3} onStart={() => {}} onSkip={onSkip} />,
    );
    fireEvent.press(screen.getByTestId('review-intro-skip'));
    expect(onSkip).toHaveBeenCalledTimes(1);
  });

  test('×（close）ボタンで onSkip', () => {
    const onSkip = jest.fn();
    renderWith(
      <ReviewIntroView wordCount={3} onStart={() => {}} onSkip={onSkip} />,
    );
    fireEvent.press(screen.getByTestId('review-intro-close'));
    expect(onSkip).toHaveBeenCalledTimes(1);
  });

  test('autoDismiss=true なら自動消去カウントダウンが表示される', () => {
    renderWith(
      <ReviewIntroView
        wordCount={3}
        onStart={() => {}}
        onSkip={() => {}}
        autoDismiss
        autoDismissSeconds={10}
      />,
    );
    expect(screen.getByTestId('review-intro-autodismiss')).toBeTruthy();
    // 「10 秒後に...」表示
    expect(screen.queryByText(/10 秒後に自動的にスキップ/)).toBeTruthy();
  });

  test('autoDismiss=false なら自動消去テキストが出ない', () => {
    renderWith(
      <ReviewIntroView wordCount={3} onStart={() => {}} onSkip={() => {}} />,
    );
    expect(screen.queryByTestId('review-intro-autodismiss')).toBeNull();
  });

  test('autoDismiss=true でタイマー経過で onSkip が呼ばれる', () => {
    jest.useFakeTimers();
    const onSkip = jest.fn();
    renderWith(
      <ReviewIntroView
        wordCount={3}
        onStart={() => {}}
        onSkip={onSkip}
        autoDismiss
        autoDismissSeconds={2}
      />,
    );
    // 2 秒進める（React 19 では state updater を flush するため act() が必要）
    act(() => {
      jest.advanceTimersByTime(2100);
    });
    expect(onSkip).toHaveBeenCalledTimes(1);
    jest.useRealTimers();
  });
});
