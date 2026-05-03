/**
 * チャンク読み訓練中画面（screens.md 4.2）
 *
 * RSVP との違いは「中央表示が 1 文節ではなく 2〜5 文節の塊」になること。
 * 表示時間はチャンクの文字数比例（engine.computeDurationMs）でそのまま動く。
 *
 * Sprint 3 の RsvpRunnerView をベースに最小コピーした構造。共通化は Sprint 6+
 * で他訓練手法が増えてから検討（YAGNI 原則）。
 */

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Button, IconButton, SafeAreaContainer } from '@/components';
import {
  currentChunk,
  progressRatio,
  remainingMs,
} from '@/modules/reading/rsvp/engine';
import { useRsvp } from '@/modules/reading/rsvp/useRsvp';
import {
  toggleEnabled,
  type MetronomeSettings,
} from '@/modules/training/metronome/engine';
import { useMetronome } from '@/modules/training/metronome/useMetronome';
import type { FontSize } from '@/modules/reading/settings';
import {
  chunkText,
  liftJapaneseChunks,
  type Chunk,
} from '@/modules/reading/types';
import { trainingFontSize, useTheme } from '@/theme';

export interface ChunkRunnerViewProps {
  /** N 文節をスペースで連結した「グループチャンク」配列、または Sprint 5 の Chunk 配列。 */
  chunks: readonly string[] | readonly Chunk[];
  /** 文字数 → 表示時間の換算 CPM。 */
  cpm: number;
  fontSize: FontSize;
  metronome: MetronomeSettings;
  onMetronomeChange?: (next: MetronomeSettings) => void;
  /**
   * v1.1: 現在表示中のチャンク index を通知（親で readingPositions 更新用）。
   */
  onProgressChunkIndex?: (chunkIndex: number) => void;
  onAbort: () => void;
  onCompleted: (summary: { avgCpm: number; durationMs: number }) => void;
}

export function ChunkRunnerView(props: ChunkRunnerViewProps): React.ReactElement {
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

  const normalizedChunks: Chunk[] = useMemo(() => {
    if (rawChunks.length === 0) return [];
    const first = rawChunks[0];
    if (typeof first === 'string') {
      return liftJapaneseChunks(rawChunks as readonly string[]);
    }
    return Array.from(rawChunks as readonly Chunk[]);
  }, [rawChunks]);

  const stringChunks: string[] = useMemo(
    () => normalizedChunks.map((c) => chunkText(c)),
    [normalizedChunks],
  );

  const startedAtRef = useRef<number>(performance?.now?.() ?? Date.now());
  const completedRef = useRef(false);
  const [, forceTick] = useState(0);
  const [localMetronome, setLocalMetronome] = useState<MetronomeSettings>(metronome);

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
      // 文字数（区切りスペース除外）で平均 CPM を計算
      const totalChars = stringChunks.reduce(
        (s, c) => s + c.replace(/\s+/g, '').length,
        0,
      );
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

  useMetronome({ settings: localMetronome, active: !state.paused && !state.finished });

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
  const currentChunkObj: Chunk | undefined = normalizedChunks[state.index];
  const isVocab = currentChunkObj?.kind === 'vocab';
  const now = performance?.now?.() ?? Date.now();
  const ratio = progressRatio(state, now);
  const remainSec = Math.max(0, Math.round(remainingMs(state, now) / 1000));
  const mm = Math.floor(remainSec / 60);
  const ss = remainSec % 60;

  // チャンクは複数文節。RSVP より少しサイズダウン（折り返し前提のため）
  const baseSize = trainingFontSize.rsvp[fontSize];
  const chunkFontSize = Math.round(baseSize * 0.85);

  return (
    <SafeAreaContainer
      edges={['top', 'bottom', 'left', 'right']}
      background={theme.colors.training.bg}
      testID="chunk-runner-root"
    >
      {/* × 終了 */}
      <View style={styles.topBar} pointerEvents="box-none">
        <View style={{ flex: 1 }} />
        <IconButton
          accessibilityLabel="訓練を終了"
          onPress={handleAbort}
          testID="chunk-runner-close"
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

      {/* 中央：チャンク（タップで pause / resume） */}
      <Pressable
        testID="chunk-runner-center"
        accessibilityLabel={state.paused ? '再開する' : '一時停止する'}
        accessibilityHint="画面中央のタップで一時停止と再開を切り替えます"
        onPress={togglePause}
        style={styles.centerPress}
      >
        <View style={styles.centerInner} testID="chunk-runner-word">
          {state.paused ? null : (
            <Text
              testID={isVocab ? 'chunk-runner-vocab-word' : undefined}
              importantForAccessibility="no-hide-descendants"
              accessibilityElementsHidden
              aria-hidden
              style={{
                color: isVocab ? theme.colors.accent.primary : theme.colors.training.fg,
                fontSize: chunkFontSize,
                lineHeight: Math.round(chunkFontSize * 1.4),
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

      {/* フッター：進捗バー + メタ + メトロノーム */}
      <View style={[styles.footer, { paddingHorizontal: theme.spacing.xl }]}>
        <View
          accessibilityRole="progressbar"
          accessibilityValue={{ now: Math.round(ratio * 100), min: 0, max: 100 }}
          style={[styles.progressTrack, { backgroundColor: theme.colors.border.subtle }]}
          testID="chunk-runner-progress"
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
          testID="chunk-runner-meta"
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

        <View style={styles.metronomeRow}>
          <Pressable
            accessibilityRole="switch"
            accessibilityLabel={`メトロノーム、現在 ${localMetronome.enabled ? 'ON' : 'OFF'}`}
            accessibilityState={{ checked: localMetronome.enabled }}
            accessibilityHint="タップで切替"
            onPress={handleToggleMetronome}
            testID="chunk-runner-metronome-toggle"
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

      {/* 一時停止オーバーレイ */}
      {state.paused ? (
        <View
          style={[styles.overlay, { backgroundColor: theme.colors.overlay }]}
          testID="chunk-runner-paused-overlay"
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
              testID="chunk-runner-resume"
              label="再開する"
              variant="primary"
              size="lg"
              fullWidth
              onPress={togglePause}
            />
            <View style={{ height: 12 }} />
            <Button
              testID="chunk-runner-stop"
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
