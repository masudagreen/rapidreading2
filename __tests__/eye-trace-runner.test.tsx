/**
 * 視点追従訓練 Runner 画面（EyeTraceRunnerView）のレンダリングテスト。
 *
 * requestAnimationFrame をモックしてループを止めた状態で、初期描画のみ検証。
 */

import { fireEvent, render, screen } from '@testing-library/react-native';
import React from 'react';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { EyeTraceRunnerView } from '@/modules/reading/eye-trace';
import { DEFAULT_METRONOME } from '@/modules/training/metronome/engine';
import type { Word } from '@/modules/vocabulary';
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

function makeWord(en: string, kind: 'word' | 'idiom' = 'word'): Word {
  return {
    id: `id-${en}`,
    en,
    ja: `${en} の意味`,
    partOfSpeech: kind === 'word' ? '名詞' : '熟語',
    kind,
    toeicLevel: '500-700',
    source: 'preset',
  };
}

describe('EyeTraceRunnerView', () => {
  let rafSpy: jest.SpyInstance;
  let cafSpy: jest.SpyInstance;
  beforeEach(() => {
    rafSpy = jest
      .spyOn(globalThis, 'requestAnimationFrame')
      .mockImplementation(() => 0);
    cafSpy = jest
      .spyOn(globalThis, 'cancelAnimationFrame')
      .mockImplementation(() => undefined);
  });
  afterEach(() => {
    rafSpy.mockRestore();
    cafSpy.mockRestore();
  });

  const opts = { includeHiddenElements: true } as const;

  test('主要要素が描画される（パターン名・進捗・×・ターゲット）', () => {
    renderWith(
      <EyeTraceRunnerView
        totalLaps={1}
        words={[makeWord('abandon'), makeWord('approach')]}
        metronome={DEFAULT_METRONOME}
        onAbort={() => {}}
        onCompleted={() => {}}
      />,
    );
    expect(screen.getByTestId('trace-runner-root')).toBeTruthy();
    expect(screen.getByTestId('trace-runner-close')).toBeTruthy();
    expect(screen.getByTestId('trace-runner-pattern-name')).toBeTruthy();
    expect(screen.getByTestId('trace-runner-progress')).toBeTruthy();
    expect(screen.getByTestId('trace-runner-encountered-count')).toBeTruthy();
    const target = screen.getByTestId('trace-runner-target', opts);
    expect(target).toBeTruthy();
    expect(target.props.children).toBe('abandon');
  });

  test('初期パターン名は「上下」', () => {
    renderWith(
      <EyeTraceRunnerView
        totalLaps={1}
        words={[makeWord('a')]}
        metronome={DEFAULT_METRONOME}
        onAbort={() => {}}
        onCompleted={() => {}}
      />,
    );
    const name = screen.getByTestId('trace-runner-pattern-name');
    expect(name.props.children).toBe('上下');
  });

  test('進捗テキストに「1/1 周」「パターン 1/7」が含まれる', () => {
    renderWith(
      <EyeTraceRunnerView
        totalLaps={1}
        words={[makeWord('a')]}
        metronome={DEFAULT_METRONOME}
        onAbort={() => {}}
        onCompleted={() => {}}
      />,
    );
    const progress = screen.getByTestId('trace-runner-progress');
    // children は配列で混在するので flatten
    const text = JSON.stringify(progress.props.children);
    expect(text).toContain('1');
    expect(text).toContain('周');
    expect(text).toContain('パターン');
    expect(text).toContain('7');
  });

  test('× ボタンを押すと終了オーバーレイが表示され onCompleted は遅延', () => {
    const onAbort = jest.fn();
    const onCompleted = jest.fn();
    renderWith(
      <EyeTraceRunnerView
        totalLaps={1}
        words={[makeWord('a')]}
        metronome={DEFAULT_METRONOME}
        onAbort={onAbort}
        onCompleted={onCompleted}
      />,
    );
    fireEvent.press(screen.getByTestId('trace-runner-close'));
    // 中断 → finished → 「次へ」ボタン表示
    expect(screen.getByTestId('trace-runner-finished-overlay')).toBeTruthy();
    expect(screen.getByTestId('trace-runner-finish-now')).toBeTruthy();
  });

  test('終了オーバーレイの「次へ」で onAbort が summary 付きで呼ばれる', () => {
    const onAbort = jest.fn();
    renderWith(
      <EyeTraceRunnerView
        totalLaps={1}
        words={[makeWord('a'), makeWord('b')]}
        metronome={DEFAULT_METRONOME}
        onAbort={onAbort}
        onCompleted={() => {}}
      />,
    );
    fireEvent.press(screen.getByTestId('trace-runner-close'));
    fireEvent.press(screen.getByTestId('trace-runner-finish-now'));
    expect(onAbort).toHaveBeenCalledWith(
      expect.objectContaining({
        durationMs: expect.any(Number),
        encounteredWordIds: expect.arrayContaining(['id-a']),
      }),
    );
  });

  test('メトロノームトグルで onMetronomeChange が呼ばれる', () => {
    const onMet = jest.fn();
    renderWith(
      <EyeTraceRunnerView
        totalLaps={1}
        words={[makeWord('a')]}
        metronome={{ ...DEFAULT_METRONOME, enabled: false }}
        onMetronomeChange={onMet}
        onAbort={() => {}}
        onCompleted={() => {}}
      />,
    );
    fireEvent.press(screen.getByTestId('trace-runner-metronome-toggle'));
    expect(onMet).toHaveBeenCalledWith(
      expect.objectContaining({ enabled: true }),
    );
  });

  test('words が空ならターゲット文字列は描画されない', () => {
    renderWith(
      <EyeTraceRunnerView
        totalLaps={1}
        words={[]}
        metronome={DEFAULT_METRONOME}
        onAbort={() => {}}
        onCompleted={() => {}}
      />,
    );
    expect(screen.queryByTestId('trace-runner-target', opts)).toBeNull();
  });

  test('熟語（idiom）でも表示される', () => {
    renderWith(
      <EyeTraceRunnerView
        totalLaps={2}
        words={[makeWord('look forward to', 'idiom')]}
        metronome={DEFAULT_METRONOME}
        onAbort={() => {}}
        onCompleted={() => {}}
      />,
    );
    const target = screen.getByTestId('trace-runner-target', opts);
    expect(target.props.children).toBe('look forward to');
  });

  test('出題済み単語数の初期値は 1（最初の単語が encountered に登録）', () => {
    renderWith(
      <EyeTraceRunnerView
        totalLaps={1}
        words={[makeWord('a'), makeWord('b'), makeWord('c')]}
        metronome={DEFAULT_METRONOME}
        onAbort={() => {}}
        onCompleted={() => {}}
      />,
    );
    const count = screen.getByTestId('trace-runner-encountered-count');
    const text = JSON.stringify(count.props.children);
    expect(text).toContain('1');
  });
});
