/**
 * v1.1 Sprint 9 V1：機能 1（RSVP）/ 機能 2（チャンク読み）の単語ハイライト無効化を検証。
 *
 * 旧 Sprint 5 では string[] で渡された場合も内部で interleaveVocabulary を経由していたが、
 * v1.1 では機能 1 / 2 経由では一切 vocab チャンクが渡らなくなる。本テストは
 * Runner View に「ハイライト用 testID が現れない」ことを確認する（呼び出し元の責任を担保）。
 *
 * Runner 側のレベルでは、`string[]` 入力なら vocab 用 testID は付かない（後方互換テスト
 * `runner-vocab-highlight.test.tsx` でも検証済み）が、ここでは「app/training から
 * 呼び出される際は string[] で渡す」契約をスナップショット風に確認する。
 */

import { render, screen } from '@testing-library/react-native';
import React from 'react';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { ChunkRunnerView } from '@/modules/reading/chunk/ChunkRunnerView';
import { RsvpRunnerView } from '@/modules/reading/rsvp/RsvpRunnerView';
import { DEFAULT_METRONOME } from '@/modules/training/metronome/engine';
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

describe('v1.1 V1：機能 1 / 2 のハイライト無効化', () => {
  const opts = { includeHiddenElements: true } as const;

  test('RSVP Runner に string[] を渡すと vocab testID は付かない', () => {
    renderWith(
      <RsvpRunnerView
        chunks={['吾輩は', '猫である', '名前は', 'まだ', '無い']}
        cpm={300}
        fontSize="M"
        metronome={DEFAULT_METRONOME}
        onAbort={() => {}}
        onCompleted={() => {}}
      />,
    );
    expect(screen.queryByTestId('rsvp-runner-vocab-word', opts)).toBeNull();
    // 通常の単語は表示される
    expect(screen.getByTestId('rsvp-runner-word')).toBeTruthy();
  });

  test('Chunk Runner に string[] を渡すと vocab testID は付かない', () => {
    renderWith(
      <ChunkRunnerView
        chunks={['吾輩は 猫である', '名前は まだ 無い']}
        cpm={300}
        fontSize="M"
        metronome={DEFAULT_METRONOME}
        onAbort={() => {}}
        onCompleted={() => {}}
      />,
    );
    expect(screen.queryByTestId('chunk-runner-vocab-word', opts)).toBeNull();
    expect(screen.getByTestId('chunk-runner-word')).toBeTruthy();
  });

  test('Runner View には onProgressChunkIndex prop が用意されている', () => {
    // 型レベルの存在確認（TypeScript チェック相当）
    const onProgress = jest.fn();
    renderWith(
      <RsvpRunnerView
        chunks={['吾輩は']}
        cpm={300}
        fontSize="M"
        metronome={DEFAULT_METRONOME}
        onProgressChunkIndex={onProgress}
        onAbort={() => {}}
        onCompleted={() => {}}
      />,
    );
    // 初期マウント時に index=0 で呼ばれる（useEffect 経由）
    expect(onProgress).toHaveBeenCalledWith(0);
  });
});
