/**
 * SummaryView テスト（screens.md 5.5 + 機能 14）。
 *
 * 仕様書の 5 項目すべての表示と、もう 1 回 / ホームへ戻るのコールバックを検証。
 */

import { fireEvent, render, screen } from '@testing-library/react-native';
import React from 'react';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { SummaryView } from '@/modules/reading/summary';
import type { Word } from '@/modules/vocabulary';
import { ThemeProvider } from '@/theme';

const insets = { top: 0, left: 0, right: 0, bottom: 0 };
const metrics = { frame: { x: 0, y: 0, width: 375, height: 800 }, insets };

function makeWord(id: string, en: string, ja: string): Word {
  return {
    id,
    en,
    ja,
    partOfSpeech: '動詞',
    kind: 'word',
    toeicLevel: '500-700',
    source: 'preset',
  };
}

function renderWith(node: React.ReactElement): void {
  render(
    <SafeAreaProvider initialMetrics={metrics}>
      <ThemeProvider initialPreference="dark" systemColorScheme="dark">
        {node}
      </ThemeProvider>
    </SafeAreaProvider>,
  );
}

const baseProps = {
  avgCpm: 312,
  durationMs: 312000, // 5 分 12 秒
  encounteredWords: [
    makeWord('w1', 'abandon', '〜を捨てる'),
    makeWord('w2', 'achieve', '〜を達成する'),
    makeWord('w3', 'approach', '〜に近づく'),
  ],
  responses: [
    { wordId: 'w1', response: 'known' as const },
    { wordId: 'w2', response: 'unknown' as const },
    { wordId: 'w3', response: 'unseen' as const },
  ],
  onAgain: () => {},
  onHome: () => {},
};

describe('SummaryView', () => {
  test('5 項目（CPM/時間/単語/内訳/未習熟語）が表示される', () => {
    renderWith(<SummaryView {...baseProps} />);
    // 1. 平均 CPM
    expect(screen.getByTestId('summary-cpm-value').props.children).toBe('312');
    // 2. 訓練時間
    expect(screen.getByTestId('summary-duration-value').props.children).toBe('5 分 12 秒');
    // 3. 出会った単語
    expect(screen.getByTestId('summary-encountered-value').props.children).toBe('3 単語');
    // 4. 内訳
    expect(screen.getByTestId('summary-breakdown-card')).toBeTruthy();
    expect(screen.getByTestId('summary-breakdown-known-count').props.children).toBe(1);
    expect(screen.getByTestId('summary-breakdown-unknown-count').props.children).toBe(1);
    expect(screen.getByTestId('summary-breakdown-unseen-count').props.children).toBe(1);
    // 5. 未習熟語リスト（unknown と unseen のみ、unseen 優先）
    expect(screen.getByTestId('summary-unmastered')).toBeTruthy();
    // 1 件目は unseen の w3
    expect(screen.getByTestId('summary-unmastered-0')).toBeTruthy();
    // 2 件目は unknown の w2
    expect(screen.getByTestId('summary-unmastered-1')).toBeTruthy();
  });

  test('参考 WPM がカード内に併記される（CPM/4 のおおよそ）', () => {
    renderWith(<SummaryView {...baseProps} />);
    // 参考 WPM ≈ 312/4 = 78
    expect(screen.queryByText('参考 WPM: 約 78')).toBeTruthy();
  });

  test('「もう 1 回」「ホームへ戻る」のコールバック', () => {
    const onAgain = jest.fn();
    const onHome = jest.fn();
    renderWith(<SummaryView {...baseProps} onAgain={onAgain} onHome={onHome} />);
    fireEvent.press(screen.getByTestId('summary-again'));
    expect(onAgain).toHaveBeenCalledTimes(1);
    fireEvent.press(screen.getByTestId('summary-home'));
    expect(onHome).toHaveBeenCalledTimes(1);
  });

  test('reviewSkipped=true のときは内訳が「スキップしました」表示', () => {
    renderWith(
      <SummaryView
        {...baseProps}
        responses={[]}
        reviewSkipped
      />,
    );
    expect(screen.getByTestId('summary-breakdown-skipped')).toBeTruthy();
  });

  test('encounteredWords が空のときは内訳/未習熟語セクションが出ない', () => {
    renderWith(
      <SummaryView
        {...baseProps}
        encounteredWords={[]}
        responses={[]}
      />,
    );
    expect(screen.queryByTestId('summary-breakdown-card')).toBeNull();
    expect(screen.queryByTestId('summary-unmastered')).toBeNull();
    // CPM / 時間 / 出会った単語数 (=0) は出る
    expect(screen.getByTestId('summary-cpm')).toBeTruthy();
    expect(screen.getByTestId('summary-encountered-value').props.children).toBe('0 単語');
  });

  test('未習熟語リストは unseen を unknown より先に並べる（独自仕様）', () => {
    renderWith(<SummaryView {...baseProps} />);
    // 1 件目に w3 (unseen) が来る
    const first = screen.getByTestId('summary-unmastered-0');
    // accessibilityLabel に「気づいてない」が入っていることで判定
    expect(first.props.accessibilityLabel).toContain('気づいてない');
    expect(first.props.accessibilityLabel).toContain('approach');
    // 2 件目は unknown の w2
    const second = screen.getByTestId('summary-unmastered-1');
    expect(second.props.accessibilityLabel).toContain('知らない');
    expect(second.props.accessibilityLabel).toContain('achieve');
  });

  test('未習熟語リストの各行に発音ボタンが付く', () => {
    renderWith(<SummaryView {...baseProps} />);
    expect(screen.getByTestId('summary-unmastered-0-pronounce')).toBeTruthy();
    expect(screen.getByTestId('summary-unmastered-1-pronounce')).toBeTruthy();
  });

  test('出典 sampleTitle / sampleAuthor が表示される', () => {
    renderWith(
      <SummaryView
        {...baseProps}
        sampleTitle="走れメロス"
        sampleAuthor="太宰治"
      />,
    );
    expect(screen.queryByText('出典: 走れメロス（太宰治）')).toBeTruthy();
  });

  test('subtitle（プリセット名や進行ステップ表示）が反映される', () => {
    renderWith(
      <SummaryView
        {...baseProps}
        title="3 分お試し"
        subtitle="2 / 2 ステップ完了"
      />,
    );
    expect(screen.getByTestId('summary-header')).toBeTruthy();
    expect(screen.getByTestId('summary-subtitle').props.children).toBe('2 / 2 ステップ完了');
  });
});
