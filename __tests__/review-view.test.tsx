/**
 * ReviewView 統合テスト（screens.md 5.3 + 機能 11）。
 *
 * - 1 単語ごとの送り
 * - 「あとで」スキップ
 * - 完了時に onCompleted が呼ばれる
 * - recordResponse が vocabulary に対して呼ばれる
 */

import { fireEvent, render, screen } from '@testing-library/react-native';
import React from 'react';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { ReviewView } from '@/modules/reading/review';
import * as vocabulary from '@/modules/vocabulary';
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

describe('ReviewView', () => {
  beforeEach(() => {
    vocabulary.__resetForTests();
  });

  test('1 単語目が表示される（en / pos / ja / 進捗）', () => {
    renderWith(
      <ReviewView
        words={[
          makeWord('w1', 'abandon', '〜を捨てる'),
          makeWord('w2', 'achieve', '〜を達成する'),
        ]}
        onCompleted={() => {}}
      />,
    );
    expect(screen.getByTestId('review-word-en').props.children).toBe('abandon');
    expect(screen.getByTestId('review-word-pos').props.children).toBe('動詞');
    expect(screen.getByTestId('review-word-ja').props.children).toBe('〜を捨てる');
    expect(screen.getByTestId('review-progress-text').props.children).toEqual([1, ' / ', 2]);
  });

  test('「知ってる」を押すと次の単語に進み recordResponse が呼ばれる', () => {
    const recordSpy = jest.spyOn(vocabulary, 'recordResponse');
    renderWith(
      <ReviewView
        words={[
          makeWord('w1', 'abandon', '〜を捨てる'),
          makeWord('w2', 'achieve', '〜を達成する'),
        ]}
        sessionId="test-sess"
        onCompleted={() => {}}
      />,
    );
    fireEvent.press(screen.getByTestId('review-choice-known'));
    expect(recordSpy).toHaveBeenCalledWith('w1', 'known', { sessionId: 'test-sess' });
    // 次の単語が表示されている
    expect(screen.getByTestId('review-word-en').props.children).toBe('achieve');
    recordSpy.mockRestore();
  });

  test('全件回答すると onCompleted が responses 付きで呼ばれる', () => {
    const onCompleted = jest.fn();
    renderWith(
      <ReviewView
        words={[makeWord('w1', 'abandon', '〜を捨てる')]}
        onCompleted={onCompleted}
      />,
    );
    fireEvent.press(screen.getByTestId('review-choice-known'));
    expect(onCompleted).toHaveBeenCalledTimes(1);
    const arg = onCompleted.mock.calls[0]?.[0];
    expect(arg.skipped).toBe(false);
    expect(arg.responses).toEqual([{ wordId: 'w1', response: 'known' }]);
  });

  test('「あとで」スキップで onCompleted({ skipped: true }) が呼ばれる', () => {
    const onCompleted = jest.fn();
    renderWith(
      <ReviewView
        words={[
          makeWord('w1', 'abandon', '〜を捨てる'),
          makeWord('w2', 'achieve', '〜を達成する'),
        ]}
        onCompleted={onCompleted}
      />,
    );
    fireEvent.press(screen.getByTestId('review-skip'));
    expect(onCompleted).toHaveBeenCalledTimes(1);
    expect(onCompleted.mock.calls[0]?.[0]?.skipped).toBe(true);
    expect(onCompleted.mock.calls[0]?.[0]?.responses).toEqual([]);
  });

  test('「気づいてない」を押すと vocab に unseen が記録される', () => {
    const recordSpy = jest.spyOn(vocabulary, 'recordResponse');
    const onCompleted = jest.fn();
    renderWith(
      <ReviewView
        words={[makeWord('w1', 'abandon', '〜を捨てる')]}
        onCompleted={onCompleted}
      />,
    );
    fireEvent.press(screen.getByTestId('review-choice-unseen'));
    expect(recordSpy).toHaveBeenCalledWith(
      'w1',
      'unseen',
      expect.objectContaining({}),
    );
    recordSpy.mockRestore();
  });

  test('部分的に回答してから「あとで」を押すと既回答だけが含まれる', () => {
    const onCompleted = jest.fn();
    renderWith(
      <ReviewView
        words={[
          makeWord('w1', 'a', '?'),
          makeWord('w2', 'b', '?'),
          makeWord('w3', 'c', '?'),
        ]}
        onCompleted={onCompleted}
      />,
    );
    fireEvent.press(screen.getByTestId('review-choice-known'));
    fireEvent.press(screen.getByTestId('review-skip'));
    expect(onCompleted).toHaveBeenCalledTimes(1);
    const r = onCompleted.mock.calls[0]?.[0];
    expect(r.skipped).toBe(true);
    expect(r.responses).toEqual([{ wordId: 'w1', response: 'known' }]);
  });

  test('進捗バーは n/total に応じて aria-value が更新される', () => {
    renderWith(
      <ReviewView
        words={[
          makeWord('w1', 'a', '?'),
          makeWord('w2', 'b', '?'),
        ]}
        onCompleted={() => {}}
      />,
    );
    // 初期：1 単語目で進捗 50%
    const bar = screen.getByTestId('review-progress-bar');
    expect(bar.props.accessibilityValue.now).toBe(50);
    fireEvent.press(screen.getByTestId('review-choice-known'));
    // 2 単語目になるので 100%
    expect(screen.getByTestId('review-progress-bar').props.accessibilityValue.now).toBe(100);
  });
});
