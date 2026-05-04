/**
 * 眼筋トレーニング 訓練中画面（screens.md 6.2 / 6.3 / 機能 6）。
 *
 * - ターゲット円が選択パターンに沿って移動（60fps、requestAnimationFrame）
 * - 1 セット 30 秒、セット間 5 秒の休憩オーバーレイ
 * - 完走時に完了オーバーレイ → onCompleted
 * - × ボタンで中断 → onAbort
 *
 * ミニマル原則：背景 training.bg、UI 要素は × と progress テキストのみ。
 */

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Button, IconButton, SafeAreaContainer, type TargetMode } from '@/components';
import {
  toggleEnabled,
  type MetronomeSettings,
} from '@/modules/training/metronome/engine';
import { useMetronome } from '@/modules/training/metronome/useMetronome';
import type { Word } from '@/modules/vocabulary';
import { useTheme } from '@/theme';

import {
  abortEye,
  advanceEye,
  createEyeRun,
  phaseRemainingMs,
  pointAt,
  REST_DURATION_MS,
  tFromElapsed,
  type EyePattern,
  type EyeRunState,
} from './patterns';

export interface EyeWarmupRunnerViewProps {
  pattern: EyePattern;
  totalSets: number;
  metronome: MetronomeSettings;
  onMetronomeChange?: (next: MetronomeSettings) => void;
  /**
   * v1.1: ターゲット種別。
   * - mark：従来の ●
   * - word / idiom：中央に英単語/熟語を表示。`words` から順に消費。
   */
  targetMode?: TargetMode;
  /**
   * v1.1: word/idiom モード時の出題候補単語。軌跡の節目で順に切り替わる。
   * 1 単語消費するごとに次へ進む。配列を使い切ったらそれ以降は同じ単語を表示し続ける。
   * mark モードのときは無視される。
   */
  words?: readonly Word[];
  onAbort: () => void;
  onCompleted: (summary: {
    durationMs: number;
    setsCompleted: number;
    /** v1.1: 出題された単語 ID 一覧（word/idiom モードのみ）。 */
    encounteredWordIds: string[];
  }) => void;
}

const TARGET_DIAMETER = 24;
/** 訓練エリア（中央）の横方向余白比率（vocab/熟語表示が画面外にはみ出さないため）。 */
const FIELD_RATIO_X = 0.4;
/** ターゲットが画面端に達するときに残す安全マージン（端ギリギリでクリップしないため）。 */
const FIELD_SAFE_MARGIN = 8;
/** vocab モード時のターゲット文字列の片側半幅（width: 120 / 2）。 */
const VOCAB_TARGET_HALF_H = 14;
/** 完了アニメ後にコールバックを呼ぶまでの待ち時間。 */
const COMPLETION_HOLD_MS = 1500;

const nowMs = (): number =>
  typeof performance !== 'undefined' && typeof performance.now === 'function'
    ? performance.now()
    : Date.now();

export function EyeWarmupRunnerView(
  props: EyeWarmupRunnerViewProps,
): React.ReactElement {
  const {
    pattern,
    totalSets,
    metronome,
    onMetronomeChange,
    targetMode = 'mark',
    words,
    onAbort,
    onCompleted,
  } = props;
  const { theme } = useTheme();
  const isVocab = targetMode === 'word' || targetMode === 'idiom';

  const startedAtRef = useRef<number>(nowMs());
  const setStartElapsedRef = useRef<number>(0);
  const completedRef = useRef(false);
  const sessionStartedRef = useRef<number>(nowMs());
  const wordsRef = useRef<readonly Word[] | undefined>(words);
  const wordIdxRef = useRef<number>(0);
  const isVocabRef = useRef<boolean>(isVocab);
  useEffect(() => {
    wordsRef.current = words;
  }, [words]);
  useEffect(() => {
    isVocabRef.current = isVocab;
  }, [isVocab]);

  const [runState, setRunState] = useState<EyeRunState>(() =>
    createEyeRun(totalSets, nowMs()),
  );
  const [{ x, y }, setPos] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [, forceTick] = useState(0);
  const [fieldSize, setFieldSize] = useState<{ w: number; h: number }>({
    w: 320,
    h: 480,
  });
  const [localMetronome, setLocalMetronome] = useState<MetronomeSettings>(metronome);

  // v1.1: vocab モード時の出題管理
  // 表示中の単語インデックス（words[wordIdx] が現在表示）
  const [wordIdx, setWordIdx] = useState<number>(0);
  // 出題済み単語 ID（重複なし）
  const encounteredWordIdsRef = useRef<Set<string>>(new Set());
  // 軌跡の半サイクル index（進むたびに次の単語に切替）
  const lastHalfCycleRef = useRef<number>(0);

  // 初期単語を encountered に登録
  useEffect(() => {
    if (!isVocab || !words || words.length === 0) return;
    const w = words[0];
    if (w) encounteredWordIdsRef.current.add(w.id);
  }, [isVocab, words]);

  useEffect(() => {
    setLocalMetronome(metronome);
  }, [metronome]);

  // タイマー（残時間 / セット遷移） + アニメーション
  useEffect(() => {
    let rafId: ReturnType<typeof requestAnimationFrame> | null = null;
    let cancelled = false;

    const loop = (): void => {
      if (cancelled) return;
      const t = nowMs();
      // 状態遷移
      setRunState((prev) => {
        const next = advanceEye(prev, t);
        if (next.phase !== prev.phase || next.setIndex !== prev.setIndex) {
          // セット境界 / phase 切替で新しい起点を記録
          setStartElapsedRef.current = t - startedAtRef.current;
        }
        return next;
      });

      // 位置更新（running 中のみ）
      // ※ setRunState の同期反映に頼らず、最新の参照は次フレームで読む
      const stateNow = stateRef.current;
      if (stateNow.phase === 'running') {
        const elapsed = t - stateNow.phaseStartedAtMs;
        const tt = tFromElapsed(pattern, elapsed);
        const p = pointAt(pattern, tt);
        setPos({ x: p.x, y: p.y });

        // v1.1: vocab モード時、半サイクルが進んだら次の単語へ
        // 半サイクル = tt が 0..0.5 / 0.5..1 のどちらか。
        // patterns.ts の定義に合わせて「上下/左右の折り返し（tt=0.5）」「1 周完了（tt=1→0）」が節目。
        if (isVocabRef.current && wordsRef.current && wordsRef.current.length > 0) {
          const totalElapsed = t - sessionStartedRef.current;
          // 半サイクル長：vertical/horizontal/circular は 6 秒（半サイクル 3 秒）、
          // diagonal は 8 秒（半サイクル 4 秒）。
          // 簡易：軌跡の節目 = 周期の 1/2 ごとに 1 単語切替
          const periodHalf = pattern === 'diagonal' ? 4000 : 3000;
          const currentHalf = Math.floor(totalElapsed / periodHalf);
          if (currentHalf > lastHalfCycleRef.current) {
            lastHalfCycleRef.current = currentHalf;
            const next = (wordIdxRef.current + 1) % wordsRef.current.length;
            wordIdxRef.current = next;
            setWordIdx(next);
            const w = wordsRef.current[next];
            if (w) encounteredWordIdsRef.current.add(w.id);
          }
        }
      }

      // 残時間表示用の薄い再描画（200ms 単位）
      forceTick((v) => (v + 1) % 1024);

      if (typeof requestAnimationFrame !== 'undefined') {
        rafId = requestAnimationFrame(loop);
      } else {
        rafId = setTimeout(loop, 16) as unknown as ReturnType<typeof requestAnimationFrame>;
      }
    };

    if (typeof requestAnimationFrame !== 'undefined') {
      rafId = requestAnimationFrame(loop);
    } else {
      rafId = setTimeout(loop, 16) as unknown as ReturnType<typeof requestAnimationFrame>;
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
  }, [pattern]);

  // 状態を ref で参照（rAF コールバックから読むため）
  const stateRef = useRef(runState);
  stateRef.current = runState;

  // 完走時のコールバック
  useEffect(() => {
    if (runState.phase !== 'finished' || completedRef.current) return;
    completedRef.current = true;
    const t = nowMs();
    const dur = t - startedAtRef.current;
    const id = setTimeout(() => {
      onCompleted({
        durationMs: dur,
        setsCompleted: runState.setIndex,
        encounteredWordIds: Array.from(encounteredWordIdsRef.current),
      });
    }, COMPLETION_HOLD_MS);
    return () => clearTimeout(id);
  }, [runState.phase, runState.setIndex, onCompleted]);

  // メトロノーム駆動
  useMetronome({
    settings: localMetronome,
    active: runState.phase === 'running',
  });

  const handleAbort = (): void => {
    setRunState((prev) => abortEye(prev));
    onAbort();
  };

  const handleToggleMetronome = (): void => {
    const next = toggleEnabled(localMetronome);
    setLocalMetronome(next);
    onMetronomeChange?.(next);
  };

  const remainSec = Math.max(0, Math.ceil(phaseRemainingMs(runState, nowMs()) / 1000));
  const remainSetSec = runState.phase === 'running' ? remainSec : 0;
  const restSec = runState.phase === 'resting' ? remainSec : 0;

  // 中央からの実ピクセル位置（縦方向は画面ギリギリまで使う：ターゲットの実半径と
  // 安全マージンだけ控える）。横は vocab モードのテキスト幅を考慮して既存比率を維持。
  const fieldHalfW = fieldSize.w * FIELD_RATIO_X;
  const targetHalfH = isVocab ? VOCAB_TARGET_HALF_H : TARGET_DIAMETER / 2;
  const fieldHalfH = Math.max(20, fieldSize.h / 2 - targetHalfH - FIELD_SAFE_MARGIN);
  const dotLeft = fieldSize.w / 2 - TARGET_DIAMETER / 2 + x * fieldHalfW;
  const dotTop = fieldSize.h / 2 - TARGET_DIAMETER / 2 + y * fieldHalfH;

  const isFinished = runState.phase === 'finished';

  // 必要な値だけメモ化
  const metronomeLabel = useMemo(
    () => (localMetronome.enabled ? `♪ ${localMetronome.bpm} BPM` : '♪ OFF'),
    [localMetronome],
  );

  return (
    <SafeAreaContainer
      edges={['top', 'bottom', 'left', 'right']}
      background={theme.colors.training.bg}
      testID="eye-runner-root"
    >
      {/* フィールドを画面全体に広げる（上下のバーは透明オーバーレイで重ねる）。
          ターゲットの可動域を最大化するため。タップする要素は別レイヤーで前面に置く。 */}
      <View
        pointerEvents="none"
        style={[StyleSheet.absoluteFillObject, styles.field]}
        onLayout={(e) =>
          setFieldSize({
            w: e.nativeEvent.layout.width,
            h: e.nativeEvent.layout.height,
          })
        }
        testID="eye-runner-field"
      >
        {!isFinished && runState.phase === 'running' ? (
          isVocab && words && words.length > 0 ? (
            <Text
              testID="eye-runner-vocab-target"
              accessibilityElementsHidden
              importantForAccessibility="no-hide-descendants"
              aria-hidden
              style={[
                styles.targetWord,
                {
                  left: dotLeft - 60 + TARGET_DIAMETER / 2,
                  top: dotTop - 14 + TARGET_DIAMETER / 2,
                  width: 120,
                  color: theme.colors.training.fg,
                  fontSize: theme.typography.h2.size,
                  lineHeight: theme.typography.h2.lineHeight,
                  fontWeight: '700',
                },
              ]}
              numberOfLines={1}
            >
              {words[wordIdx % words.length]?.en ?? ''}
            </Text>
          ) : (
            <View
              testID="eye-runner-target"
              accessibilityElementsHidden
              importantForAccessibility="no-hide-descendants"
              aria-hidden
              style={[
                styles.target,
                {
                  left: dotLeft,
                  top: dotTop,
                  width: TARGET_DIAMETER,
                  height: TARGET_DIAMETER,
                  borderRadius: TARGET_DIAMETER / 2,
                  backgroundColor: theme.colors.accent.primary,
                },
              ]}
            />
          )
        ) : null}
      </View>

      {/* 上部オーバーレイ：× ボタン（タップ要素は前面） */}
      <View style={styles.topBar} pointerEvents="box-none">
        <View style={{ flex: 1 }} />
        <IconButton
          accessibilityLabel="訓練を終了"
          onPress={handleAbort}
          testID="eye-runner-close"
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

      {/* フッターオーバーレイ：表示テキストは背景透明、メトロノームトグルは前面 */}
      <View
        style={[styles.footer, { paddingHorizontal: theme.spacing.xl }]}
        pointerEvents="box-none"
      >
        <Text
          testID="eye-runner-meta"
          accessibilityLiveRegion="polite"
          accessibilityLabel={`セット ${runState.setIndex} / ${runState.totalSets}、残り ${remainSetSec} 秒`}
          style={{
            color: theme.colors.training.fgDim,
            fontSize: theme.typography.micro.size,
            lineHeight: theme.typography.micro.lineHeight,
            fontWeight: theme.typography.micro.weight,
            textAlign: 'center',
            letterSpacing: 0.5,
          }}
        >
          セット {runState.setIndex} / {runState.totalSets} ・ 残り {remainSetSec} 秒
        </Text>

        {/* v1.1: vocab モード時の出題済み単語数 */}
        {isVocab ? (
          <Text
            testID="eye-runner-encountered-count"
            accessibilityLabel={`出題済み単語 ${encounteredWordIdsRef.current.size} 件`}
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
            📚 {encounteredWordIdsRef.current.size}
          </Text>
        ) : null}

        <View style={styles.metronomeRow} pointerEvents="box-none">
          <Pressable
            accessibilityRole="switch"
            accessibilityLabel={`メトロノーム、現在 ${localMetronome.enabled ? 'ON' : 'OFF'}`}
            accessibilityState={{ checked: localMetronome.enabled }}
            onPress={handleToggleMetronome}
            testID="eye-runner-metronome-toggle"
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

      {/* 休憩オーバーレイ（screens.md 6.3） */}
      {runState.phase === 'resting' ? (
        <View
          style={[styles.overlay, { backgroundColor: theme.colors.overlay }]}
          testID="eye-runner-rest-overlay"
        >
          <Text
            accessibilityRole="header"
            style={{
              color: theme.colors.fg.primary,
              fontSize: theme.typography.h2.size,
              lineHeight: theme.typography.h2.lineHeight,
              fontWeight: theme.typography.h2.weight,
              textAlign: 'center',
              marginBottom: theme.spacing.lg,
            }}
          >
            休憩中
          </Text>
          <Text
            testID="eye-runner-rest-countdown"
            accessibilityLiveRegion="polite"
            style={{
              color: theme.colors.accent.primary,
              fontSize: theme.typography.display.size,
              lineHeight: theme.typography.display.lineHeight,
              fontWeight: theme.typography.display.weight,
              textAlign: 'center',
              marginBottom: theme.spacing.md,
            }}
          >
            {Math.min(Math.ceil(REST_DURATION_MS / 1000), restSec)}
          </Text>
          <Text
            style={{
              color: theme.colors.fg.secondary,
              fontSize: theme.typography.body.size,
              lineHeight: theme.typography.body.lineHeight,
              textAlign: 'center',
            }}
          >
            次のセットまで
          </Text>
        </View>
      ) : null}

      {/* 完了オーバーレイ */}
      {isFinished ? (
        <View
          style={[styles.overlay, { backgroundColor: theme.colors.overlay }]}
          testID="eye-runner-finished-overlay"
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
            testID="eye-runner-finish-now"
            label="閉じる"
            variant="primary"
            size="md"
            onPress={() =>
              onCompleted({
                durationMs: nowMs() - startedAtRef.current,
                setsCompleted: runState.setIndex,
                encounteredWordIds: Array.from(encounteredWordIdsRef.current),
              })
            }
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
    justifyContent: 'flex-end',
    paddingHorizontal: 14,
    paddingTop: 14,
  },
  field: {
    overflow: 'hidden',
    backgroundColor: 'transparent',
  },
  target: {
    position: 'absolute',
  },
  targetWord: {
    position: 'absolute',
    textAlign: 'center',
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
