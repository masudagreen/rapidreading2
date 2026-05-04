/**
 * メタガイディング 訓練中画面（screens.md 6.7 / 機能 3）。
 *
 * - 文章全体を文節単位でレンダーし、ハイライト範囲（背景 accent.primary 20%）を移動
 * - スクロールが必要な場合：ハイライトが画面 70% 位置に来たら自動スクロール
 * - 完走時に onCompleted、× 中断で onAbort
 */

import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
  type LayoutChangeEvent,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
} from 'react-native';

import { IconButton, SafeAreaContainer } from '@/components';
import {
  abort as abortMeta,
  chunkCountForWidthLines,
  createMetaGuiding,
  highlightRange,
  isCompleted,
  progressRatio,
  remainingMs,
  start as startMeta,
  type HighlightWidthLines,
  type MetaGuidingState,
} from '@/modules/reading/meta-guiding/engine';
import {
  toggleEnabled,
  type MetronomeSettings,
} from '@/modules/training/metronome/engine';
import { useMetronome } from '@/modules/training/metronome/useMetronome';
import { useTheme } from '@/theme';

export interface MetaGuidingRunnerViewProps {
  chunks: readonly string[];
  cpm: number;
  widthLines: HighlightWidthLines;
  metronome: MetronomeSettings;
  onMetronomeChange?: (next: MetronomeSettings) => void;
  onAbort: () => void;
  onCompleted: (summary: { avgCpm: number; durationMs: number }) => void;
}

const nowMs = (): number =>
  typeof performance !== 'undefined' && typeof performance.now === 'function'
    ? performance.now()
    : Date.now();

/** ハイライトが画面のこの比率を超えたら自動スクロール開始。 */
const SCROLL_TRIGGER_RATIO = 0.7;

export function MetaGuidingRunnerView(
  props: MetaGuidingRunnerViewProps,
): React.ReactElement {
  const { chunks, cpm, widthLines, metronome, onMetronomeChange, onAbort, onCompleted } =
    props;
  const { theme } = useTheme();

  const startedAtRef = useRef<number>(nowMs());
  const completedRef = useRef(false);
  const [, forceTick] = useState(0);
  const [localMetronome, setLocalMetronome] = useState<MetronomeSettings>(metronome);
  const scrollViewRef = useRef<ScrollView>(null);
  const chunkLayoutsRef = useRef<{ y: number; height: number }[]>([]);
  const containerHeightRef = useRef<number>(0);
  const scrollOffsetRef = useRef<number>(0);
  /** 直近の scrollTo 目的地。アニメ中の onScroll を待たずに次フレームで再発火するのを防ぐ。 */
  const lastScrollTargetRef = useRef<number>(0);

  useEffect(() => {
    setLocalMetronome(metronome);
  }, [metronome]);

  // engine state（mutable ref で持つ：rAF から直接読む）
  const stateRef = useRef<MetaGuidingState>(
    startMeta(
      createMetaGuiding({
        chunks,
        cpm,
        highlightChunkCount: chunkCountForWidthLines(widthLines),
      }),
      nowMs(),
    ),
  );
  // chunks/cpm/widthLines が変わったら再初期化
  useEffect(() => {
    stateRef.current = startMeta(
      createMetaGuiding({
        chunks,
        cpm,
        highlightChunkCount: chunkCountForWidthLines(widthLines),
      }),
      nowMs(),
    );
    completedRef.current = false;
    lastScrollTargetRef.current = 0;
    chunkLayoutsRef.current = [];
    startedAtRef.current = nowMs();
  }, [chunks, cpm, widthLines]);

  // rAF ループ：ハイライト位置を更新 + 完走チェック
  useEffect(() => {
    let rafId: number | null = null;
    let cancelled = false;

    const loop = (): void => {
      if (cancelled) return;
      const t = nowMs();
      const cur = stateRef.current;
      if (!completedRef.current && isCompleted(cur, t)) {
        completedRef.current = true;
        const dur = t - startedAtRef.current;
        const totalChars = cur.chunks.reduce((s, c) => s + c.length, 0);
        const avgCpm = dur > 0 ? Math.round((totalChars / dur) * 60_000) : cpm;
        onCompleted({ avgCpm, durationMs: dur });
      }
      // 自動スクロール判定
      maybeAutoScroll();
      forceTick((v) => (v + 1) % 1024);

      if (typeof requestAnimationFrame !== 'undefined') {
        rafId = requestAnimationFrame(loop);
      } else {
        rafId = setTimeout(loop, 16) as unknown as number;
      }
    };

    if (typeof requestAnimationFrame !== 'undefined') {
      rafId = requestAnimationFrame(loop);
    } else {
      rafId = setTimeout(loop, 16) as unknown as number;
    }

    return () => {
      cancelled = true;
      if (rafId !== null) {
        if (typeof cancelAnimationFrame !== 'undefined') {
          cancelAnimationFrame(rafId);
        } else {
          clearTimeout(rafId);
        }
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [onCompleted]);

  const maybeAutoScroll = (): void => {
    if (chunkLayoutsRef.current.length === 0) return;
    if (containerHeightRef.current <= 0) return;
    const t = nowMs();
    const range = highlightRange(stateRef.current, t);
    const layout = chunkLayoutsRef.current[range.start];
    if (!layout) return;
    // アニメーション中の onScroll を待たずに「最後にお願いした目的地」も加味する。
    // これがないと、animated:true のスクロール完了前にトリガー条件が再判定されて
    // 同じ目的地へ繰り返し scrollTo が飛び、結果的にアニメが止まり追従しなくなる。
    const effectiveOffset = Math.max(scrollOffsetRef.current, lastScrollTargetRef.current);
    const triggerY = effectiveOffset + containerHeightRef.current * SCROLL_TRIGGER_RATIO;
    if (layout.y > triggerY) {
      const targetY = Math.max(0, layout.y - containerHeightRef.current * 0.3);
      // 直前の目的地と 4px 未満しか変わらないなら無視（同じ位置への再要求を抑制）
      if (Math.abs(targetY - lastScrollTargetRef.current) < 4) return;
      lastScrollTargetRef.current = targetY;
      scrollViewRef.current?.scrollTo({ y: targetY, animated: true });
    }
  };

  useMetronome({
    settings: localMetronome,
    active: !completedRef.current,
  });

  const handleAbort = (): void => {
    stateRef.current = abortMeta(stateRef.current);
    completedRef.current = true;
    onAbort();
  };

  const handleToggleMetronome = (): void => {
    const next = toggleEnabled(localMetronome);
    setLocalMetronome(next);
    onMetronomeChange?.(next);
  };

  const t = nowMs();
  const range = highlightRange(stateRef.current, t);
  const ratio = progressRatio(stateRef.current, t);
  const remainSec = Math.max(0, Math.round(remainingMs(stateRef.current, t) / 1000));
  const mm = Math.floor(remainSec / 60);
  const ss = remainSec % 60;

  const handleChunkLayout = (idx: number) => (e: LayoutChangeEvent) => {
    chunkLayoutsRef.current[idx] = {
      y: e.nativeEvent.layout.y,
      height: e.nativeEvent.layout.height,
    };
  };

  const handleScroll = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    scrollOffsetRef.current = e.nativeEvent.contentOffset.y;
    // ScrollView 自身の visible viewport 高さも取得しておく（onLayout 取得値の補正）。
    const viewportH = e.nativeEvent.layoutMeasurement.height;
    if (viewportH > 0) {
      containerHeightRef.current = viewportH;
    }
  };

  const handleContainerLayout = (e: LayoutChangeEvent) => {
    containerHeightRef.current = e.nativeEvent.layout.height;
  };

  // ScrollView 自身の onLayout でも viewport 高さを更新（外側 View の layout より確実）
  const handleScrollViewLayout = (e: LayoutChangeEvent) => {
    const h = e.nativeEvent.layout.height;
    if (h > 0) containerHeightRef.current = h;
  };

  const metronomeLabel = useMemo(
    () => (localMetronome.enabled ? `♪ ${localMetronome.bpm} BPM` : '♪ OFF'),
    [localMetronome],
  );

  return (
    <SafeAreaContainer
      edges={['top', 'bottom', 'left', 'right']}
      background={theme.colors.training.bg}
      testID="meta-runner-root"
    >
      {/* × */}
      <View style={styles.topBar} pointerEvents="box-none">
        <View style={{ flex: 1 }} />
        <IconButton
          accessibilityLabel="訓練を終了"
          onPress={handleAbort}
          testID="meta-runner-close"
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

      {/* 文章領域：ScrollView で大きな本文に対応 */}
      <View
        style={styles.textArea}
        onLayout={handleContainerLayout}
        testID="meta-runner-text-area"
      >
        <ScrollView
          ref={scrollViewRef}
          onScroll={handleScroll}
          onLayout={handleScrollViewLayout}
          scrollEventThrottle={16}
          contentContainerStyle={styles.scrollContent}
          testID="meta-runner-scroll"
        >
          {chunks.map((c, idx) => {
            const isHighlighted = idx >= range.start && idx < range.end;
            const isCurrent = idx === range.start;
            return (
              <View
                key={`${idx}-${c}`}
                onLayout={handleChunkLayout(idx)}
                testID={`meta-chunk-${idx}`}
                style={[
                  styles.chunkRow,
                  isHighlighted
                    ? {
                        backgroundColor: addAlpha(theme.colors.accent.primary, 0.2),
                        borderLeftColor: theme.colors.accent.primary,
                        borderLeftWidth: 4,
                      }
                    : { borderLeftColor: 'transparent', borderLeftWidth: 4 },
                ]}
              >
                <Text
                  testID={isCurrent ? 'meta-chunk-current' : undefined}
                  style={{
                    color: theme.colors.training.fg,
                    fontSize: 18,
                    lineHeight: 30,
                    fontWeight: isCurrent ? '600' : '400',
                  }}
                >
                  {c}
                </Text>
              </View>
            );
          })}
          <View style={{ height: 60 }} />
        </ScrollView>
      </View>

      {/* フッター */}
      <View style={[styles.footer, { paddingHorizontal: theme.spacing.xl }]}>
        <View
          accessibilityRole="progressbar"
          accessibilityValue={{ now: Math.round(ratio * 100), min: 0, max: 100 }}
          style={[styles.progressTrack, { backgroundColor: theme.colors.border.subtle }]}
          testID="meta-runner-progress"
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
          testID="meta-runner-meta"
          accessibilityLabel={`${cpm} CPM、残り ${mm} 分 ${ss} 秒`}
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
          {cpm} CPM ・ 残り {String(mm).padStart(1, '0')}:{String(ss).padStart(2, '0')}
        </Text>
        <View style={styles.metronomeRow}>
          <Pressable
            accessibilityRole="switch"
            accessibilityLabel={`メトロノーム、現在 ${localMetronome.enabled ? 'ON' : 'OFF'}`}
            accessibilityState={{ checked: localMetronome.enabled }}
            onPress={handleToggleMetronome}
            testID="meta-runner-metronome-toggle"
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
              {metronomeLabel}
            </Text>
          </Pressable>
        </View>
      </View>
    </SafeAreaContainer>
  );
}

/** カラー文字列に α を付与（hex の場合のみ簡易対応）。 */
function addAlpha(color: string, alpha: number): string {
  if (color.startsWith('#') && color.length === 7) {
    const a = Math.round(Math.min(1, Math.max(0, alpha)) * 255)
      .toString(16)
      .padStart(2, '0');
    return `${color}${a}`;
  }
  // 既に rgba/rgb/short hex 等の場合はそのまま返す（フォールバック）
  return color;
}

const styles = StyleSheet.create({
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
    paddingHorizontal: 14,
    paddingTop: 14,
  },
  textArea: {
    flex: 1,
    overflow: 'hidden',
  },
  scrollContent: {
    padding: 24,
    width: '100%',
    maxWidth: 720,
    alignSelf: 'center',
  },
  chunkRow: {
    paddingVertical: 4,
    paddingLeft: 8,
    marginVertical: 2,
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
});
