/**
 * 視点追従訓練 Runner 画面（screens.md sprint-10/10.4 / 機能 20）。
 *
 * - 7 パターンを 15 秒ごとに自動切替
 * - ターゲット = 英単語/熟語、軌跡の節目で次の単語に切替
 * - パターン切替時にも必ず新単語に
 * - × ボタンで中断、メトロノームトグル、画面下に進捗とパターン名
 * - ミニマル原則：装飾排除、background = training.bg、文字 = accent.primary
 *
 * 60fps：requestAnimationFrame で時刻 → (x, y, milestone) を計算、
 * 単語切替は React state、ターゲット位置は CSS transform 相当の inline style。
 */

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Platform, Pressable, StyleSheet, Text, View } from 'react-native';

import { Button, IconButton, SafeAreaContainer, type TargetMode } from '@/components';
import {
  toggleEnabled,
  type MetronomeSettings,
} from '@/modules/training/metronome/engine';
import { useMetronome } from '@/modules/training/metronome/useMetronome';
import type { Word } from '@/modules/vocabulary';
import { useTheme } from '@/theme';

import {
  abort,
  createEngine,
  currentPattern,
  currentPatternIndex,
  patternChanged,
  patternElapsedMs,
  remainingMs,
  TOTAL_PATTERNS,
  tick,
  type TraceEngineState,
} from './engine';
import { patternLabel, pointAt, type EyeTracePattern } from './patterns';

export interface EyeTraceRunnerViewProps {
  totalLaps: number;
  /** 出題対象単語（事前に vocabulary.getWordsBatch で取得済み）。targetMode='mark' 時は無視可。 */
  words: readonly Word[];
  metronome: MetronomeSettings;
  onMetronomeChange?: (next: MetronomeSettings) => void;
  /** reduce-motion 配慮：true で速度 50%（system.md 6.4）。speedScale 指定時は 0.5 倍を掛ける。 */
  reduceMotion?: boolean;
  /**
   * 速度倍率（既定 2.0）。1〜4 の範囲。
   * pointAt の elapsedMs に掛けるため大きいほど速い。reduceMotion 併用時は 0.5 倍される。
   */
  speedScale?: number;
  /**
   * v1.2: ターゲット種別。
   * - mark：● を表示（眼筋のマークモードと同等。語彙レビューなし）
   * - word / idiom：英単語・英熟語をターゲットに表示
   * 既定: 'word'。
   */
  targetMode?: TargetMode;
  onAbort: (summary: {
    durationMs: number;
    encounteredWordIds: string[];
  }) => void;
  onCompleted: (summary: {
    durationMs: number;
    encounteredWordIds: string[];
  }) => void;
}

const TARGET_WIDTH = 240;
const TARGET_HEIGHT = 56;
/** mark モード時のドット直径（眼筋と揃える）。 */
const MARK_DIAMETER = 24;
/** 訓練エリアの横方向内側パディング比率（240px ターゲットを overflow:hidden で受ける前提）。 */
const FIELD_RATIO_X = 0.4;
/** ターゲットが端に達するときに残す安全マージン。 */
const FIELD_SAFE_MARGIN = 8;
/** 速度倍率の標準値（v1.2: 旧 1.0 → 2.0）。 */
export const DEFAULT_TRACE_SPEED_SCALE = 2;
/** 速度倍率の上限。 */
export const MAX_TRACE_SPEED_SCALE = 4;
/** 速度倍率の下限（旧来の通常速度）。 */
export const MIN_TRACE_SPEED_SCALE = 1;
/** 完了演出後にコールバックを呼ぶまでの待ち時間。 */
const COMPLETION_HOLD_MS = 600;

const nowMs = (): number =>
  typeof performance !== 'undefined' && typeof performance.now === 'function'
    ? performance.now()
    : Date.now();

export function EyeTraceRunnerView(
  props: EyeTraceRunnerViewProps,
): React.ReactElement {
  const {
    totalLaps,
    words,
    metronome,
    onMetronomeChange,
    reduceMotion = false,
    speedScale = DEFAULT_TRACE_SPEED_SCALE,
    targetMode = 'word',
    onAbort,
    onCompleted,
  } = props;
  const isMark = targetMode === 'mark';
  const { theme } = useTheme();

  const startedAtRef = useRef<number>(nowMs());
  const completedRef = useRef(false);
  const [engineState, setEngineState] = useState<TraceEngineState>(() =>
    createEngine({ totalLaps, startedAtMs: nowMs() }),
  );
  const engineStateRef = useRef(engineState);
  engineStateRef.current = engineState;

  const [pos, setPos] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [, forceTick] = useState(0);
  const [fieldSize, setFieldSize] = useState<{ w: number; h: number }>({
    w: 320,
    h: 480,
  });
  const [localMetronome, setLocalMetronome] =
    useState<MetronomeSettings>(metronome);
  useEffect(() => setLocalMetronome(metronome), [metronome]);

  // ----- 単語供給 -----
  const wordsRef = useRef<readonly Word[]>(words);
  useEffect(() => {
    wordsRef.current = words;
  }, [words]);
  const [wordIdx, setWordIdx] = useState<number>(0);
  const wordIdxRef = useRef<number>(0);
  const encounteredIdsRef = useRef<Set<string>>(
    // 初期化時点で最初の単語を登録（useEffect 待ちにすると初期描画で 0 になる）
    new Set(words.length > 0 && words[0] ? [words[0].id] : []),
  );
  const [encounteredCount, setEncounteredCount] = useState<number>(
    encounteredIdsRef.current.size,
  );

  const advanceWord = (): void => {
    const list = wordsRef.current;
    if (list.length === 0) return;
    const next = (wordIdxRef.current + 1) % list.length;
    wordIdxRef.current = next;
    setWordIdx(next);
    const w = list[next];
    if (w) {
      const before = encounteredIdsRef.current.size;
      encounteredIdsRef.current.add(w.id);
      if (encounteredIdsRef.current.size !== before) {
        setEncounteredCount(encounteredIdsRef.current.size);
      }
    }
  };

  // ----- アニメーションループ -----
  // パターン内経過時間を ref で保持し、prev/cur から milestone を引く
  const lastElapsedRef = useRef<number>(-1);
  const lastPatternRef = useRef<EyeTracePattern>(currentPattern(engineState));

  useEffect(() => {
    let rafId: ReturnType<typeof requestAnimationFrame> | null = null;
    let cancelled = false;

    const loop = (): void => {
      if (cancelled) return;
      const t = nowMs();
      const prevState = engineStateRef.current;
      const nextState = tick(prevState, t);
      if (nextState !== prevState) {
        engineStateRef.current = nextState;
        setEngineState(nextState);
        if (patternChanged(prevState, nextState)) {
          // パターン切替：必ず新しい単語に（10.4.4）
          lastElapsedRef.current = -1;
          lastPatternRef.current = currentPattern(nextState);
          advanceWord();
        }
      }

      if (engineStateRef.current.phase === 'running') {
        const stateNow = engineStateRef.current;
        const elapsed = patternElapsedMs(stateNow, t);
        const prevElapsed = lastElapsedRef.current;
        const pat = currentPattern(stateNow);
        const effectiveScale = reduceMotion ? speedScale * 0.5 : speedScale;
        const point = pointAt(pat, elapsed, prevElapsed, effectiveScale);
        setPos({ x: point.x, y: point.y });
        // 軌跡の節目で次の単語に
        if (point.milestone && prevElapsed >= 0) {
          advanceWord();
        }
        lastElapsedRef.current = elapsed;
        lastPatternRef.current = pat;
      }

      // 残時間表示用の薄い再描画
      forceTick((v) => (v + 1) % 1024);

      if (typeof requestAnimationFrame !== 'undefined') {
        rafId = requestAnimationFrame(loop);
      } else {
        rafId = setTimeout(
          loop,
          16,
        ) as unknown as ReturnType<typeof requestAnimationFrame>;
      }
    };

    if (typeof requestAnimationFrame !== 'undefined') {
      rafId = requestAnimationFrame(loop);
    } else {
      rafId = setTimeout(
        loop,
        16,
      ) as unknown as ReturnType<typeof requestAnimationFrame>;
    }

    return () => {
      cancelled = true;
      if (rafId !== null) {
        if (typeof cancelAnimationFrame !== 'undefined') {
          cancelAnimationFrame(rafId);
        } else {
          clearTimeout(rafId as unknown as ReturnType<typeof setTimeout>);
        }
      }
    };
    // 依存に reduceMotion を入れると loop 全体が再生成されてアニメが乱れる。
    // 値は ref で読まないが、reduceMotion はマウント中変化しない前提（Setup 画面で変えてから開始）。
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // 完走時のコールバック（自然完走のみ自動。中断時はオーバーレイから「次へ」で onAbort）
  useEffect(() => {
    if (engineState.phase !== 'finished' || completedRef.current) return;
    if (abortedRef.current) return; // 中断時は自動コールしない
    completedRef.current = true;
    const t = nowMs();
    const dur = t - startedAtRef.current;
    const id = setTimeout(() => {
      onCompleted({
        durationMs: dur,
        encounteredWordIds: Array.from(encounteredIdsRef.current),
      });
    }, COMPLETION_HOLD_MS);
    return () => clearTimeout(id);
  }, [engineState.phase, onCompleted]);

  // メトロノーム駆動
  useMetronome({
    settings: localMetronome,
    active: engineState.phase === 'running',
  });

  // 中断状態を区別する（finished だが完走ではない）
  const abortedRef = useRef(false);

  const handleAbort = (): void => {
    abortedRef.current = true;
    setEngineState((prev) => abort(prev));
  };

  const handleCloseFromOverlay = (): void => {
    const t = nowMs();
    onAbort({
      durationMs: t - startedAtRef.current,
      encounteredWordIds: Array.from(encounteredIdsRef.current),
    });
  };

  const handleToggleMetronome = (): void => {
    const next = toggleEnabled(localMetronome);
    setLocalMetronome(next);
    onMetronomeChange?.(next);
  };

  // 表示位置の実ピクセル化。
  // 注意：left/top で動かすと毎フレーム CSS layout が走り subpixel 位置でフォントが滲む。
  // 代わりに transform: translateX/Y を使い、整数値に丸めて GPU compositing layer に乗せる。
  // 縦は画面ギリギリまで使う（ターゲット高さの半分 + 安全マージンだけ控える）。
  const targetW = isMark ? MARK_DIAMETER : TARGET_WIDTH;
  const targetH = isMark ? MARK_DIAMETER : TARGET_HEIGHT;
  const fieldHalfW = isMark
    ? Math.max(20, fieldSize.w / 2 - MARK_DIAMETER / 2 - FIELD_SAFE_MARGIN)
    : fieldSize.w * FIELD_RATIO_X;
  const fieldHalfH = Math.max(20, fieldSize.h / 2 - targetH / 2 - FIELD_SAFE_MARGIN);
  const targetTx = Math.round(fieldSize.w / 2 - targetW / 2 + pos.x * fieldHalfW);
  const targetTy = Math.round(fieldSize.h / 2 - targetH / 2 + pos.y * fieldHalfH);

  const isFinished = engineState.phase === 'finished';
  const remainSec = Math.max(0, Math.ceil(remainingMs(engineState, nowMs()) / 1000));
  const patternIdx = currentPatternIndex(engineState);
  const patternName = patternLabel(currentPattern(engineState));

  const metronomeLabel = useMemo(
    () =>
      localMetronome.enabled ? `♪ ${localMetronome.bpm} BPM` : '♪ OFF',
    [localMetronome],
  );

  const currentWordEn = words.length > 0 ? (words[wordIdx % words.length]?.en ?? '') : '';

  return (
    <SafeAreaContainer
      edges={['top', 'bottom', 'left', 'right']}
      background={theme.colors.training.bg}
      testID="trace-runner-root"
    >
      {/* フィールドを画面全体に広げる（ターゲット可動域を最大化）。
          表示テキストは透明背景で重なりを許容、タップ要素は別レイヤーで前面に。 */}
      <View
        pointerEvents="none"
        style={[StyleSheet.absoluteFillObject, styles.field]}
        onLayout={(e) =>
          setFieldSize({
            w: e.nativeEvent.layout.width,
            h: e.nativeEvent.layout.height,
          })
        }
        testID="trace-runner-field"
      >
        {!isFinished && isMark ? (
          <View
            testID="trace-runner-target-mark"
            accessibilityElementsHidden
            importantForAccessibility="no-hide-descendants"
            aria-hidden
            style={[
              styles.targetMark,
              {
                width: MARK_DIAMETER,
                height: MARK_DIAMETER,
                borderRadius: MARK_DIAMETER / 2,
                backgroundColor: theme.colors.accent.primary,
                transform: [
                  { translateX: targetTx },
                  { translateY: targetTy },
                ],
              },
              Platform.OS === 'web'
                ? ({
                    willChange: 'transform',
                    backfaceVisibility: 'hidden',
                  } as object)
                : null,
            ]}
          />
        ) : null}
        {!isFinished && !isMark && currentWordEn ? (
          <Text
            testID="trace-runner-target"
            accessibilityElementsHidden
            importantForAccessibility="no-hide-descendants"
            aria-hidden
            numberOfLines={1}
            adjustsFontSizeToFit
            minimumFontScale={0.8}
            style={[
              styles.target,
              {
                width: TARGET_WIDTH,
                height: TARGET_HEIGHT,
                color: theme.colors.accent.primary,
                fontSize: theme.typography.h2.size,
                lineHeight: theme.typography.h2.lineHeight,
                fontWeight: '700',
                transform: [
                  { translateX: targetTx },
                  { translateY: targetTy },
                ],
              },
              Platform.OS === 'web'
                ? ({
                    willChange: 'transform',
                    backfaceVisibility: 'hidden',
                  } as object)
                : null,
            ]}
          >
            {currentWordEn}
          </Text>
        ) : null}
      </View>

      {/* 上部オーバーレイ：パターン名（テキストのみ）と × ボタン（タップ要素は前面） */}
      <View style={styles.topBar} pointerEvents="box-none">
        <Text
          testID="trace-runner-pattern-name"
          accessibilityLiveRegion="polite"
          accessibilityLabel={`パターン ${patternIdx + 1} / ${TOTAL_PATTERNS}、${patternName}`}
          style={{
            color: theme.colors.training.fgDim,
            fontSize: theme.typography.micro.size,
            lineHeight: theme.typography.micro.lineHeight,
            fontWeight: theme.typography.micro.weight,
            letterSpacing: 0.5,
            paddingLeft: theme.spacing.lg,
          }}
        >
          {patternName}
        </Text>
        <View style={{ flex: 1 }} />
        <IconButton
          accessibilityLabel="訓練を中断"
          accessibilityHint="中断確認画面が開きます"
          onPress={handleAbort}
          testID="trace-runner-close"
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

      {/* フッターオーバーレイ：進捗テキストは背景透明、メトロノームトグルは前面 */}
      <View
        style={[styles.footer, { paddingHorizontal: theme.spacing.xl }]}
        pointerEvents="box-none"
      >
        <Text
          testID="trace-runner-progress"
          accessibilityRole="progressbar"
          accessibilityLabel={`${engineState.totalLaps} 周中の ${engineState.lap} 周目、パターン ${patternIdx + 1} / ${TOTAL_PATTERNS}、残り ${remainSec} 秒`}
          style={{
            color: theme.colors.training.fgDim,
            fontSize: theme.typography.micro.size,
            lineHeight: theme.typography.micro.lineHeight,
            fontWeight: theme.typography.micro.weight,
            textAlign: 'center',
            letterSpacing: 0.5,
          }}
        >
          {engineState.lap}/{engineState.totalLaps} 周 ・ パターン{' '}
          {patternIdx + 1}/{TOTAL_PATTERNS} ・ 残り {remainSec} 秒
        </Text>

        {isMark ? null : (
          <Text
            testID="trace-runner-encountered-count"
            accessibilityLabel={`出題済み単語 ${encounteredCount} 件`}
            style={{
              color: theme.colors.training.fgDim,
              fontSize: theme.typography.micro.size,
              lineHeight: theme.typography.micro.lineHeight,
              fontWeight: theme.typography.micro.weight,
              textAlign: 'center',
              marginTop: 4,
              letterSpacing: 0.5,
            }}
          >
            📚 {encounteredCount}
          </Text>
        )}

        <View style={styles.metronomeRow} pointerEvents="box-none">
          <Pressable
            accessibilityRole="switch"
            accessibilityLabel={`メトロノーム、現在 ${localMetronome.enabled ? 'ON' : 'OFF'}`}
            accessibilityState={{ checked: localMetronome.enabled }}
            onPress={handleToggleMetronome}
            testID="trace-runner-metronome-toggle"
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

      {/* 完走オーバーレイ */}
      {isFinished ? (
        <View
          style={[styles.overlay, { backgroundColor: theme.colors.overlay }]}
          testID="trace-runner-finished-overlay"
        >
          <Text
            aria-hidden
            style={{
              color: theme.colors.success,
              fontSize: 64,
              lineHeight: 72,
              textAlign: 'center',
              marginBottom: theme.spacing.lg,
            }}
          >
            🎯
          </Text>
          <Text
            accessibilityRole="header"
            accessibilityLiveRegion="polite"
            style={{
              color: theme.colors.fg.primary,
              fontSize: theme.typography.h1.size,
              lineHeight: theme.typography.h1.lineHeight,
              fontWeight: theme.typography.h1.weight,
              textAlign: 'center',
            }}
          >
            お疲れさまでした
          </Text>
          <View style={{ height: theme.spacing.xl }} />
          <Button
            testID="trace-runner-finish-now"
            label="次へ"
            variant="primary"
            size="md"
            onPress={handleCloseFromOverlay}
          />
        </View>
      ) : null}
    </SafeAreaContainer>
  );
}

const styles = StyleSheet.create({
  topBar: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingTop: 14,
  },
  field: {
    overflow: 'hidden',
    backgroundColor: 'transparent',
  },
  target: {
    position: 'absolute',
    top: 0,
    left: 0,
    textAlign: 'center',
  },
  targetMark: {
    position: 'absolute',
    top: 0,
    left: 0,
  },
  footer: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    paddingBottom: 24,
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
});
