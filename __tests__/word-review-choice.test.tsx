/**
 * WordReviewChoice コンポーネントテスト（components.md §19、screens.md 5.3）。
 *
 * - 3 択ボタンが全部表示される
 * - 各ボタン押下で onSelect(response) が呼ばれる
 * - unseen ボタンは補助テキスト「一段階深い未習得」を持ち、特別なスタイルが適用される
 */

import { fireEvent, render, screen } from '@testing-library/react-native';
import React from 'react';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { WordReviewChoice } from '@/modules/reading/review/WordReviewChoice';
import { ThemeProvider } from '@/theme';

const insets = { top: 0, left: 0, right: 0, bottom: 0 };
const metrics = { frame: { x: 0, y: 0, width: 375, height: 800 }, insets };

function renderWith(node: React.ReactElement, mode: 'dark' | 'light' = 'dark'): void {
  render(
    <SafeAreaProvider initialMetrics={metrics}>
      <ThemeProvider initialPreference={mode} systemColorScheme={mode}>
        {node}
      </ThemeProvider>
    </SafeAreaProvider>,
  );
}

describe('WordReviewChoice', () => {
  test('3 択ボタンが全部表示される（known / unknown / unseen）', () => {
    renderWith(<WordReviewChoice onSelect={() => {}} />);
    expect(screen.getByTestId('word-review-choice-known')).toBeTruthy();
    expect(screen.getByTestId('word-review-choice-unknown')).toBeTruthy();
    expect(screen.getByTestId('word-review-choice-unseen')).toBeTruthy();
  });

  test('「知ってる」ボタン押下で onSelect("known")', () => {
    const onSelect = jest.fn();
    renderWith(<WordReviewChoice onSelect={onSelect} />);
    fireEvent.press(screen.getByTestId('word-review-choice-known'));
    expect(onSelect).toHaveBeenCalledWith('known');
  });

  test('「知らない」ボタン押下で onSelect("unknown")', () => {
    const onSelect = jest.fn();
    renderWith(<WordReviewChoice onSelect={onSelect} />);
    fireEvent.press(screen.getByTestId('word-review-choice-unknown'));
    expect(onSelect).toHaveBeenCalledWith('unknown');
  });

  test('「気づいてない」ボタン押下で onSelect("unseen")', () => {
    const onSelect = jest.fn();
    renderWith(<WordReviewChoice onSelect={onSelect} />);
    fireEvent.press(screen.getByTestId('word-review-choice-unseen'));
    expect(onSelect).toHaveBeenCalledWith('unseen');
  });

  test('unseen ボタンは「一段階深い未習得」の補助テキストを持つ', () => {
    renderWith(<WordReviewChoice onSelect={() => {}} />);
    const sublabel = screen.getByTestId('word-review-choice-unseen-sublabel');
    expect(sublabel).toBeTruthy();
    expect(sublabel.props.children).toBe('一段階深い未習得');
  });

  test('disabled の時は onSelect が呼ばれない', () => {
    const onSelect = jest.fn();
    renderWith(<WordReviewChoice onSelect={onSelect} disabled />);
    fireEvent.press(screen.getByTestId('word-review-choice-known'));
    fireEvent.press(screen.getByTestId('word-review-choice-unknown'));
    fireEvent.press(screen.getByTestId('word-review-choice-unseen'));
    expect(onSelect).not.toHaveBeenCalled();
  });

  test('unseen ボタンの a11y ラベルに「気づいてない、一段階深い未習得」が含まれる', () => {
    renderWith(<WordReviewChoice onSelect={() => {}} />);
    const unseenBtn = screen.getByTestId('word-review-choice-unseen');
    expect(unseenBtn.props.accessibilityLabel).toBe('気づいてない、一段階深い未習得');
    // hint も付いている
    expect(unseenBtn.props.accessibilityHint).toContain('知らないより一段階深い未習得');
  });

  test('unseen ボタンは known/unknown より高い（面積軸の独自表現）', () => {
    renderWith(<WordReviewChoice onSelect={() => {}} />);
    const known = screen.getByTestId('word-review-choice-known');
    const unseen = screen.getByTestId('word-review-choice-unseen');
    // style は配列または single object。height を含むものを集める。
    const flatten = (s: unknown): Record<string, unknown> => {
      if (Array.isArray(s)) {
        let merged: Record<string, unknown> = {};
        for (const item of s) merged = { ...merged, ...flatten(item) };
        return merged;
      }
      if (s && typeof s === 'object') return s as Record<string, unknown>;
      return {};
    };
    const knownH = (flatten(known.props.style) as { height?: number }).height;
    const unseenH = (flatten(unseen.props.style) as { height?: number }).height;
    expect(typeof unseenH).toBe('number');
    expect(typeof knownH).toBe('number');
    expect((unseenH as number) > (knownH as number)).toBe(true);
  });

  test('ライトモードでも 3 択ボタンが表示される（テーマ対応）', () => {
    renderWith(<WordReviewChoice onSelect={() => {}} />, 'light');
    expect(screen.getByTestId('word-review-choice-known')).toBeTruthy();
    expect(screen.getByTestId('word-review-choice-unknown')).toBeTruthy();
    expect(screen.getByTestId('word-review-choice-unseen')).toBeTruthy();
  });
});
