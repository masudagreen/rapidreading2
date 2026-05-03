/**
 * RSVP 訓練中画面（screens.md 3.3 / モックアップ rsvp-running.html）
 *
 * 訓練画面のミニマル原則：
 * - 背景：color.training.bg（純黒 / 純白）
 * - 文字：color.training.fg
 * - × ボタン（44×44）
 * - 進捗バー 2px
 * - 速度・残時間（micro 11sp）
 * - メトロノーム ON/OFF アイコン
 *
 * タップで一時停止・再開。一時停止中は半透明オーバーレイ + 再開/終了 ボタン。
 */

import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import { Button, IconButton, SafeAreaContainer } from '@/components';
import {
  currentChunk,
  progressRatio,
  remainingMs,
  type RsvpEngineState,
} from '@/modules/reading/rsvp/engine';
import { useRsvp } from '@/modules/reading/rsvp/useRsvp';
import { useMetronome } from '@/modules/training/metronome/useMetronome';
import {
  toggleEnabled,
  type MetronomeSettings,
} from '@/modules/training/metronome/engine';
import type { FontSize } from '@/modules/reading/settings';
import {
  chunkText,
  liftJapaneseChunks,
  type Chunk,
} from '@/modules/reading/types';
import { trainingFontSize, useTheme } from '@/theme';

export interface RsvpRunnerViewProps {
  /**
   * 訓練対象チャンク列。
   * - `string[]` 互換：従来どおり日本語の文節列
   * - `Chunk[]`：Sprint 5 の英単語ハイライト統合（`{ kind: "vocab", word }` を含む）
   *
   * v1.1 では機能 1 から呼ばれる際は `string[]`（ハイライトなし）が渡される。
   * Sprint 5 互換のため `Chunk[]` 入力も引き続きサポート（プリセット等から使われる可能性）。
   */
  chunks: readonly string[] | readonly Chunk[];
  cpm: number;
  fontSize: FontSize;
  metronome: MetronomeSettings;
  /** メトロノームを訓練中にトグルしたら通知（永続化したい場合）。 */
  onMetronomeChange?: (next: MetronomeSettings) => void;
  /**
   * v1.1: 現在表示中のチャンク index（0..chunks.length-1）を通知する。
   * 親側で `Settings.readingPositions[textId]` 更新に使う（デバウンスは親側で実施）。
   */
  onProgressChunkIndex?: (chunkIndex: number) => void;
  onAbort: () => void;
  onCompleted: (summary: { avgCpm: number; durationMs: number }) => void;
}

export function RsvpRunnerView(props: RsvpRunnerViewProps): React.ReactElement {
  const {
    chunks: rawChunks,
    cpm,
    fontSize,
    metronome,
    onMetronomeChange,
    onProgressChunkIndex,
    onAbort,
    onCompleted,
  } = props;
  const { theme } = useTheme();

  // string[] / Chunk[] のどちらが来ても扱えるよう normalize する。
  const normalizedChunks: Chunk[] = useMemo(() => {
    if (rawChunks.length === 0) return [];
    const first = rawChunks[0];
    if (typeof first === 'string') {
      return liftJapaneseChunks(rawChunks as readonly string[]);
    }
    return Array.from(rawChunks as readonly Chunk[]);
  }, [rawChunks]);

  // engine 用の文字列列。Chunk → 表示テキスト（vocab は word.en）に降ろす。
  const stringChunks: string[] = useMemo(
    () => normalizedChunks.map((c) => chunkText(c)),
    [normalizedChunks],
  );

  const startedAtRef = useRef<number>(performance?.now?.() ?? Date.now());
  const completedRef = useRef(false);
  const [, forceTick] = useState(0);
  const [localMetronome, setLocalMetronome] = useState<MetronomeSettings>(metronome);

  // 親 metronome 変更（ON 設定変更等）に追随
  useEffect(() => {
    setLocalMetronome(metronome);
  }, [metronome]);

  const { state, togglePause, abort } = useRsvp({
    chunks: stringChunks,
    cpm,
    enabled: true,
    onFinished: () => {
      if (completedRef.current) return;
      completedRef.current = true;
      const now = performance?.now?.() ?? Date.now();
      const durationMs = now - startedAtRef.current;
      const totalChars = stringChunks.reduce((s, c) => s + c.length, 0);
      const avgCpm = durationMs > 0 ? Math.round((totalChars / durationMs) * 60000) : cpm;
      onCompleted({ avgCpm, durationMs });
    },
  });

  // 残時間 / 進捗バー表示用に 200ms 毎に再描画
  useEffect(() => {
    const id = setInterval(() => forceTick((t) => t + 1), 200);
    return () => clearInterval(id);
  }, []);

  // v1.1: 表示中のチャンク index 変化を親に通知（読了位置保存用）
  useEffect(() => {
    if (state.finished || state.paused) return;
    onProgressChunkIndex?.(state.index);
  }, [state.index, state.finished, state.paused, onProgressChunkIndex]);

  // メトロノーム駆動
  useMetronome({ settings: localMetronome, active: !state.paused && !state.finished });

  const handleTapCenter = (): void => {
    togglePause();
  };

  const handleAbort = (): void => {
    abort();
    onAbort();
  };

  const handleToggleMetronome = (): void => {
    const next = toggleEnabled(localMetronome);
    setLocalMetronome(next);
    onMetronomeChange?.(next);
  };

  const word = currentChunk(state) ?? '';
  // 現在表示中の Chunk（kind を知るため）。state.index は engine 側で進む。
  const currentChunkObj: Chunk | undefined = normalizedChunks[state.index];
  const isVocab = currentChunkObj?.kind === 'vocab';
  const now = performance?.now?.() ?? Date.now();
  const ratio = progressRatio(state, now);
  const remainSec = Math.max(0, Math.round(remainingMs(state, now) / 1000));
  const mm = Math.floor(remainSec / 60);
  const ss = remainSec % 60;

  const wordFontSize = trainingFontSize.rsvp[fontSize];

  return (
    <SafeAreaContainer
      edges={['top', 'bottom', 'left', 'right']}
      background={theme.colors.training.bg}
      testID="rsvp-runner-root"
    >
      {/* × 終了 */}
      <View style={styles.topBar} pointerEvents="box-none">
        <View style={{ flex: 1 }} />
        <IconButton
          accessibilityLabel="訓練を終了"
          onPress={handleAbort}
          testID="rsvp-runner-close"
        >
          <Text
            aria-hidden
            style={{
              color: theme.colors.training.fgDim,
              fontSize: 28,
              lineHeight: 28,
              fontWeight: '300',
            }}
          >
            ✕
          </Text>
        </IconButton>
      </View>

      {/* 中央：文節（タップで pause / resume） */}
      <Pressable
        testID="rsvp-runner-center"
        accessibilityLabel={state.paused ? '再開する' : '一時停止する'}
        accessibilityHint="画面中央のタップで一時停止と再開を切り替えます"
        onPress={handleTapCenter}
        style={styles.centerPress}
      >
        <View style={styles.centerInner} testID="rsvp-runner-word">
          {state.paused ? null : (
            <Text
              testID={isVocab ? 'rsvp-runner-vocab-word' : undefined}
              importantForAccessibility="no-hide-descendants"
              accessibilityElementsHidden
              aria-hidden
              style={{
                color: isVocab ? theme.colors.accent.primary : theme.colors.training.fg,
                fontSize: wordFontSize,
                lineHeight: Math.round(wordFontSize * 1.4),
                fontWeight: '700',
                textAlign: 'center',
                textDecorationLine: isVocab ? 'underline' : 'none',
                textDecorationColor: isVocab ? theme.colors.accent.primary : undefined,
              }}
            >
              {word}
            </Text>
          )}
        </View>
      </Pressable>

      {/* フッター：進捗バー + メタ + メトロノームトグル */}
      <View style={[styles.footer, { paddingHorizontal: theme.spacing.xl }]}>
        <View
          accessibilityRole="progressbar"
          accessibilityValue={{ now: Math.round(ratio * 100), min: 0, max: 100 }}
          style={[styles.progressTrack, { backgroundColor: theme.colors.border.subtle }]}
          testID="rsvp-runner-progress"
        >
          <View
            style={[
              styles.progressBar,
              {
                width: `${Math.round(ratio * 100)}%`,
                backgroundColor: theme.colors.accent.primary,
              },
            ]}
          />
        </View>

        <Text
          testID="rsvp-runner-meta"
          accessibilityLabel={`${state.cpm} CPM、残り ${mm} 分 ${ss} 秒`}
          style={{
            color: theme.colors.training.fgDim,
            fontSize: theme.typography.micro.size,
            lineHeight: theme.typography.micro.lineHeight,
            fontWeight: theme.typography.micro.weight,
            textAlign: 'center',
            marginTop: theme.spacing.md,
            letterSpacing: 0.5,
          }}
        >
          {state.cpm} CPM ・ 残り {String(mm).padStart(1, '0')}:{String(ss).padStart(2, '0')}
        </Text>

        {/* メトロノームトグル（ヒットエリア 44×44） */}
        <View style={styles.metronomeRow}>
          <Pressable
            accessibilityRole="switch"
            accessibilityLabel={`メトロノーム、現在 ${localMetronome.enabled ? 'ON' : 'OFF'}`}
            accessibilityState={{ checked: localMetronome.enabled }}
            accessibilityHint="タップで切替"
            onPress={handleToggleMetronome}
            testID="rsvp-runner-metronome-toggle"
            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
            style={styles.metronomePress}
          >
            <Text
              style={{
                color: theme.colors.training.fgDim,
                fontSize: theme.typography.micro.size,
                lineHeight: theme.typography.micro.lineHeight,
                fontWeight: theme.typography.micro.weight,
              }}
            >
              {localMetronome.enabled ? `♪ ${localMetronome.bpm} BPM` : '♪ OFF'}
            </Text>
          </Pressable>
        </View>
      </View>

      {/* 一時停止オーバーレイ（screens.md 3.4） */}
      {state.paused ? (
        <View
          style={[styles.overlay, { backgroundColor: theme.colors.overlay }]}
          testID="rsvp-runner-paused-overlay"
        >
          <View style={styles.overlayBox}>
            <Text
              accessibilityRole="header"
              accessibilityLiveRegion="polite"
              style={{
                color: theme.colors.fg.primary,
                fontSize: theme.typography.h2.size,
                lineHeight: theme.typography.h2.lineHeight,
                fontWeight: theme.typography.h2.weight,
                textAlign: 'center',
                marginBottom: theme.spacing.xl,
              }}
            >
              一時停止中
            </Text>
            <Button
              testID="rsvp-runner-resume"
              label="再開する"
              variant="primary"
              size="lg"
              fullWidth
              onPress={togglePause}
            />
            <View style={{ height: 12 }} />
            <Button
              testID="rsvp-runner-stop"
              label="終了する"
              variant="ghost"
              size="lg"
              fullWidth
              onPress={handleAbort}
            />
          </View>
        </View>
      ) : null}
    </SafeAreaContainer>
  );
}

const styles = StyleSheet.create({
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
    paddingHorizontal: 14,
    paddingTop: 14,
  },
  centerPress: {
    flex: 1,
  },
  centerInner: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 24,
  },
  footer: {
    paddingBottom: 24,
  },
  progressTrack: {
    height: 2,
    width: '100%',
    borderRadius: 1,
    overflow: 'hidden',
  },
  progressBar: {
    height: 2,
  },
  metronomeRow: {
    alignItems: 'center',
    marginTop: 6,
    minHeight: 44,
    justifyContent: 'center',
  },
  metronomePress: {
    minHeight: 44,
    minWidth: 44,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 8,
  },
  overlay: {
    ...StyleSheet.absoluteFillObject,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 32,
  },
  overlayBox: {
    width: '100%',
    maxWidth: 320,
  },
});

// avoid lint warning for unused parameter via export
export type { RsvpEngineState };
