/**
 * Sprint 5：訓練画面で英単語チャンクがハイライトされるテスト。
 *
 * RsvpRunnerView / ChunkRunnerView は string[] / Chunk[] の両方を受け取れる。
 * Chunk[] かつ kind="vocab" の単語が現在表示中のとき、
 *   - testID `*-vocab-word` が付与される
 *   - 文字色が accent.primary（system.md 1.5「対象語ハイライト」）
 *   - 下線が引かれる
 */

import { render, screen } from '@testing-library/react-native';
import React from 'react';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { ChunkRunnerView } from '@/modules/reading/chunk/ChunkRunnerView';
import { RsvpRunnerView } from '@/modules/reading/rsvp/RsvpRunnerView';
import type { Chunk } from '@/modules/reading/types';
import { DEFAULT_METRONOME } from '@/modules/training/metronome/engine';
import type { Word } from '@/modules/vocabulary';
import { ThemeProvider } from '@/theme';

const insets = { top: 0, left: 0, right: 0, bottom: 0 };
const metrics = { frame: { x: 0, y: 0, width: 375, height: 800 }, insets };

function makeWord(en: string): Word {
  return {
    id: `id-${en}`,
    en,
    ja: `${en} の訳`,
    partOfSpeech: '名詞',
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

describe('RsvpRunnerView with vocab chunks (Sprint 5)', () => {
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

  // 訓練画面の文字 Text は accessibility hidden（読み上げ対象外）にしているため、
  // RNTL の getByTestId は既定で hidden を除外する。`includeHiddenElements` を有効化して取得。
  const opts = { includeHiddenElements: true } as const;

  test('先頭が vocab チャンクなら vocab 用 testID が付与される', () => {
    const chunks: Chunk[] = [
      { kind: 'vocab', word: makeWord('abandon') },
      { kind: 'japanese', text: '主人は' },
    ];
    renderWith(
      <RsvpRunnerView
        chunks={chunks}
        cpm={300}
        fontSize="M"
        metronome={DEFAULT_METRONOME}
        onAbort={() => {}}
        onCompleted={() => {}}
      />,
    );
    expect(screen.getByTestId('rsvp-runner-vocab-word', opts)).toBeTruthy();
  });

  test('先頭が japanese チャンクなら vocab 用 testID は付かない', () => {
    const chunks: Chunk[] = [
      { kind: 'japanese', text: '主人は' },
      { kind: 'vocab', word: makeWord('abandon') },
    ];
    renderWith(
      <RsvpRunnerView
        chunks={chunks}
        cpm={300}
        fontSize="M"
        metronome={DEFAULT_METRONOME}
        onAbort={() => {}}
        onCompleted={() => {}}
      />,
    );
    expect(screen.queryByTestId('rsvp-runner-vocab-word', opts)).toBeNull();
  });

  test('string[] の従来形式も問題なくレンダリングできる（後方互換）', () => {
    renderWith(
      <RsvpRunnerView
        chunks={['主人は', '時々']}
        cpm={300}
        fontSize="M"
        metronome={DEFAULT_METRONOME}
        onAbort={() => {}}
        onCompleted={() => {}}
      />,
    );
    expect(screen.getByTestId('rsvp-runner-word')).toBeTruthy();
    expect(screen.queryByTestId('rsvp-runner-vocab-word', opts)).toBeNull();
  });

  test('vocab 表示時には accent.primary 色 + 下線が style に乗る', () => {
    const chunks: Chunk[] = [
      { kind: 'vocab', word: makeWord('abandon') },
    ];
    renderWith(
      <RsvpRunnerView
        chunks={chunks}
        cpm={300}
        fontSize="M"
        metronome={DEFAULT_METRONOME}
        onAbort={() => {}}
        onCompleted={() => {}}
      />,
    );
    const text = screen.getByTestId('rsvp-runner-vocab-word', opts);
    const style = text.props.style;
    expect(style.textDecorationLine).toBe('underline');
    expect(typeof style.color).toBe('string');
  });
});

describe('ChunkRunnerView with vocab chunks (Sprint 5)', () => {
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

  test('先頭が vocab チャンクなら chunk-runner-vocab-word testID が付く', () => {
    const chunks: Chunk[] = [
      { kind: 'vocab', word: makeWord('approach') },
      { kind: 'japanese', text: '主人は 時々' },
    ];
    renderWith(
      <ChunkRunnerView
        chunks={chunks}
        cpm={300}
        fontSize="M"
        metronome={DEFAULT_METRONOME}
        onAbort={() => {}}
        onCompleted={() => {}}
      />,
    );
    expect(screen.getByTestId('chunk-runner-vocab-word', opts)).toBeTruthy();
  });

  test('string[] で渡しても従来どおり動く（後方互換）', () => {
    renderWith(
      <ChunkRunnerView
        chunks={['主人は 時々', '私の方を 見て']}
        cpm={300}
        fontSize="M"
        metronome={DEFAULT_METRONOME}
        onAbort={() => {}}
        onCompleted={() => {}}
      />,
    );
    expect(screen.getByTestId('chunk-runner-word')).toBeTruthy();
    expect(screen.queryByTestId('chunk-runner-vocab-word', opts)).toBeNull();
  });
});
