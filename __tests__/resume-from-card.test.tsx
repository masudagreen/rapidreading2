/**
 * ResumeFromCard — components.md セクション 26（v1.1 新規）。
 *
 * - currentPosition <= 0 では何も描画しない
 * - 続き / 最初から ボタンが表示され、コールバックが呼ばれる
 * - パーセント表示が正しい
 * - a11y label に作品名と位置が含まれる
 */

import { fireEvent, render, screen } from '@testing-library/react-native';
import React from 'react';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { ResumeFromCard } from '@/components';
import { ThemeProvider } from '@/theme';

const insets = { top: 0, left: 0, right: 0, bottom: 0 };
const metrics = { frame: { x: 0, y: 0, width: 375, height: 800 }, insets };

function renderWith(node: React.ReactElement): React.ReactElement | null {
  const r = render(
    <SafeAreaProvider initialMetrics={metrics}>
      <ThemeProvider initialPreference="dark" systemColorScheme="dark">
        {node}
      </ThemeProvider>
    </SafeAreaProvider>,
  );
  return r as unknown as React.ReactElement | null;
}

describe('ResumeFromCard', () => {
  test('currentPosition <= 0 では描画しない', () => {
    renderWith(
      <ResumeFromCard
        textTitle="坊っちゃん"
        currentPosition={0}
        totalLength={10000}
        onResume={() => {}}
        onRestart={() => {}}
        testID="rfc"
      />,
    );
    expect(screen.queryByTestId('rfc')).toBeNull();
    expect(screen.queryByTestId('rfc-resume')).toBeNull();
  });

  test('totalLength が 0 でも描画しない', () => {
    renderWith(
      <ResumeFromCard
        textTitle="坊っちゃん"
        currentPosition={500}
        totalLength={0}
        onResume={() => {}}
        onRestart={() => {}}
        testID="rfc"
      />,
    );
    expect(screen.queryByTestId('rfc')).toBeNull();
  });

  test('continue / restart ボタンとコールバック', () => {
    const onResume = jest.fn();
    const onRestart = jest.fn();
    renderWith(
      <ResumeFromCard
        textTitle="走れメロス"
        currentPosition={1234}
        totalLength={10000}
        onResume={onResume}
        onRestart={onRestart}
        testID="rfc"
      />,
    );
    fireEvent.press(screen.getByTestId('rfc-resume'));
    expect(onResume).toHaveBeenCalledTimes(1);
    fireEvent.press(screen.getByTestId('rfc-restart'));
    expect(onRestart).toHaveBeenCalledTimes(1);
  });

  test('位置情報がヘッダーに含まれる', () => {
    renderWith(
      <ResumeFromCard
        textTitle="坊っちゃん"
        currentPosition={1234}
        totalLength={10000}
        onResume={() => {}}
        onRestart={() => {}}
        testID="rfc"
      />,
    );
    expect(screen.getByTestId('rfc-header')).toBeTruthy();
    // "1,234" のフォーマット
    expect(screen.getByText(/1,234/)).toBeTruthy();
    // パーセント表示は MiniProgressBar 内に（hidden だが testID で参照可能）
    const percent = screen.getByTestId('rfc-progress-percent', {
      includeHiddenElements: true,
    });
    expect(percent).toBeTruthy();
  });

  test('カード a11y label に作品名と位置が含まれる', () => {
    renderWith(
      <ResumeFromCard
        textTitle="走れメロス"
        currentPosition={5000}
        totalLength={10000}
        onResume={() => {}}
        onRestart={() => {}}
        testID="rfc"
      />,
    );
    const card = screen.getByTestId('rfc');
    expect(card.props.accessibilityLabel).toContain('走れメロス');
    expect(card.props.accessibilityLabel).toContain('50');
  });

  test('続きから ボタンの a11y label に作品名が含まれる', () => {
    renderWith(
      <ResumeFromCard
        textTitle="羅生門"
        currentPosition={2000}
        totalLength={10000}
        onResume={() => {}}
        onRestart={() => {}}
        testID="rfc"
      />,
    );
    const resumeBtn = screen.getByTestId('rfc-resume');
    expect(resumeBtn.props.accessibilityLabel).toContain('羅生門');
    expect(resumeBtn.props.accessibilityLabel).toContain('2,000');
  });
});
