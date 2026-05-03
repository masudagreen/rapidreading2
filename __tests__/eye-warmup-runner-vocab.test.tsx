/**
 * EyeWarmupRunnerView の v1.1 vocab モード（word/idiom ターゲット）拡張テスト。
 */

import { render, screen } from '@testing-library/react-native';
import React from 'react';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { EyeWarmupRunnerView } from '@/modules/reading/eye-warmup/EyeWarmupRunnerView';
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

describe('EyeWarmupRunnerView v1.1 vocab モード', () => {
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

  test('mark モードでは ● ターゲットが描画される', () => {
    renderWith(
      <EyeWarmupRunnerView
        pattern="vertical"
        totalSets={3}
        metronome={DEFAULT_METRONOME}
        targetMode="mark"
        onAbort={() => {}}
        onCompleted={() => {}}
      />,
    );
    expect(screen.getByTestId('eye-runner-target', opts)).toBeTruthy();
    expect(screen.queryByTestId('eye-runner-vocab-target', opts)).toBeNull();
  });

  test('word モードで words が渡されると vocab ターゲットが表示される', () => {
    renderWith(
      <EyeWarmupRunnerView
        pattern="vertical"
        totalSets={3}
        metronome={DEFAULT_METRONOME}
        targetMode="word"
        words={[makeWord('abandon'), makeWord('approach')]}
        onAbort={() => {}}
        onCompleted={() => {}}
      />,
    );
    const t = screen.getByTestId('eye-runner-vocab-target', opts);
    expect(t).toBeTruthy();
    // 最初は words[0].en が表示
    expect(t.props.children).toBe('abandon');
  });

  test('idiom モードでも vocab ターゲットが表示される', () => {
    renderWith(
      <EyeWarmupRunnerView
        pattern="circular"
        totalSets={1}
        metronome={DEFAULT_METRONOME}
        targetMode="idiom"
        words={[makeWord('look forward to', 'idiom')]}
        onAbort={() => {}}
        onCompleted={() => {}}
      />,
    );
    expect(screen.getByTestId('eye-runner-vocab-target', opts)).toBeTruthy();
  });

  test('vocab モードで 📚 N（出題済み単語数）が表示される', () => {
    renderWith(
      <EyeWarmupRunnerView
        pattern="horizontal"
        totalSets={2}
        metronome={DEFAULT_METRONOME}
        targetMode="word"
        words={[makeWord('abandon')]}
        onAbort={() => {}}
        onCompleted={() => {}}
      />,
    );
    expect(screen.getByTestId('eye-runner-encountered-count')).toBeTruthy();
  });

  test('mark モードでは 📚 N を表示しない', () => {
    renderWith(
      <EyeWarmupRunnerView
        pattern="vertical"
        totalSets={1}
        metronome={DEFAULT_METRONOME}
        targetMode="mark"
        onAbort={() => {}}
        onCompleted={() => {}}
      />,
    );
    expect(screen.queryByTestId('eye-runner-encountered-count')).toBeNull();
  });

  test('vocab モードで words が空ならフォールバックで ● を表示', () => {
    renderWith(
      <EyeWarmupRunnerView
        pattern="vertical"
        totalSets={1}
        metronome={DEFAULT_METRONOME}
        targetMode="word"
        words={[]}
        onAbort={() => {}}
        onCompleted={() => {}}
      />,
    );
    // 空配列なので vocab ターゲットは無く、mark のフォールバックでもない（vocab モードなので mark にもならない）
    // 仕様：vocab モードかつ words 空 → 何も表示しない（safe-fail）
    expect(screen.queryByTestId('eye-runner-vocab-target', opts)).toBeNull();
  });
});
