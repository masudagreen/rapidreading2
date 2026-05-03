/**
 * 視幅拡大 訓練中画面（screens.md 6.9 / 機能 4）。
 *
 * - 中央に固定点（・）
 * - 左右に文節をシンメトリックに表示
 * - 一定時間ごとに自動更新（CPM 連動）
 *
 * ミニマル原則。フェードイン/アウトは視覚負荷を高めないよう即時切替（fontSize 自動縮小は
 * 視幅 5 で 360px 端末を考慮）。
 */

import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Pressable,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
  type LayoutChangeEvent,
} from 'react-native';

import { IconButton, SafeAreaContainer } from '@/components';
import {
  abortPeripheral,
  createPeripheral,
  currentPair,
  progressRatio,
  remainingMs,
  tickPeripheral,
  type PeripheralState,
  type PeripheralWidth,
} from '@/modules/reading/peripheral/engine';
import {
  toggleEnabled,
  type MetronomeSettings,
} from '@/modules/training/metronome/engine';
import { useMetronome } from '@/modules/training/metronome/useMetronome';
import { useTheme } from '@/theme';

export interface PeripheralRunnerViewProps {
  chunks: readonly string[];
  cpm: number;
  width: PeripheralWidth;
  metronome: MetronomeSettings;
  onMetronomeChange?: (next: MetronomeSettings) => void;
  onAbort: () => void;
  onCompleted: (summary: { avgCpm: number; durationMs: number }) => void;
}

const nowMs = (): number =>
  typeof performance !== 'undefined' && typeof performance.now === 'function'
    ? performance.now()
    : Date.now();

export function PeripheralRunnerView(
  props: PeripheralRunnerViewProps,
): React.ReactElement {
  const { chunks, cpm, width, metronome, onMetronomeChange, onAbort, onCompleted } = props;
  const { theme } = useTheme();
  const { width: screenWidth } = useWindowDimensions();

  const startedAtRef = useRef<number>(nowMs());
  const completedRef = useRef(false);
  const [, forceTick] = useState(0);
  const [localMetronome, setLocalMetronome] = useState<MetronomeSettings>(metronome);
  const [containerWidth, setContainerWidth] = useState<number>(360);

  // 中央からの距離を「ウィンドウ幅に対して固定的」にする。
  // - 中央点の左右に max 200px / min 110px の固定エリアを置き、文節を中央寄せ表示
  // - これにより画面が広がっても両端が視界に飛んでいかない
  const sideWidth = Math.min(200, Math.max(110, Math.floor((screenWidth - 80) / 2)));

  useEffect(() => {
    setLocalMetronome(metronome);
  }, [metronome]);

  // engine state（mutable ref）
  const stateRef = useRef<PeripheralState>(
    createPeripheral({ chunks, cpm, width, startedAtMs: nowMs() }),
  );

  useEffect(() => {
    stateRef.current = createPeripheral({
      chunks,
      cpm,
      width,
      startedAtMs: nowMs(),
    });
    completedRef.current = false;
    startedAtRef.current = nowMs();
  }, [chunks, cpm, width]);

  useEffect(() => {
    let rafId: number | null = null;
    let cancelled = false;

    const loop = (): void => {
      if (cancelled) return;
      const t = nowMs();
      const next = tickPeripheral(stateRef.current, t);
      if (next !== stateRef.current) {
        stateRef.current = next;
      }
      if (next.finished && !completedRef.current) {
        completedRef.current = true;
        const dur = t - startedAtRef.current;
        const totalChars = chunks.reduce((s, c) => s + c.length, 0);
        const avgCpm = dur > 0 ? Math.round((totalChars / dur) * 60_000) : cpm;
        onCompleted({ avgCpm, durationMs: dur });
      }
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
  }, [chunks, cpm, width]);

  useMetronome({
    settings: localMetronome,
    active: !completedRef.current,
  });

  const handleAbort = (): void => {
    stateRef.current = abortPeripheral(stateRef.current);
    completedRef.current = true;
    onAbort();
  };

  const handleToggleMetronome = (): void => {
    const next = toggleEnabled(localMetronome);
    setLocalMetronome(next);
    onMetronomeChange?.(next);
  };

  const t = nowMs();
  const pair = currentPair(stateRef.current);
  const ratio = progressRatio(stateRef.current, t);
  const remainSec = Math.max(0, Math.round(remainingMs(stateRef.current, t) / 1000));
  const mm = Math.floor(remainSec / 60);
  const ss = remainSec % 60;

  // 視幅 5 + 360px 端末対応：自動縮小
  const baseFontSize = 17;
  const fontSize = useMemo(() => {
    if (containerWidth < 380 && width >= 5) return 13;
    if (containerWidth < 380 && width >= 4) return 15;
    return baseFontSize;
  }, [containerWidth, width]);

  const metronomeLabel = useMemo(
    () => (localMetronome.enabled ? `♪ ${localMetronome.bpm} BPM` : '♪ OFF'),
    [localMetronome],
  );

  const handleContainerLayout = (e: LayoutChangeEvent) => {
    setContainerWidth(e.nativeEvent.layout.width);
  };

  return (
    <SafeAreaContainer
      edges={['top', 'bottom', 'left', 'right']}
      background={theme.colors.training.bg}
      testID="peri-runner-root"
    >
      {/* × */}
      <View style={styles.topBar} pointerEvents="box-none">
        <View style={{ flex: 1 }} />
        <IconButton
          accessibilityLabel="訓練を終了"
          onPress={handleAbort}
          testID="peri-runner-close"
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

      {/* 中央：左 + 中央点 + 右 */}
      <View
        style={styles.centerArea}
        onLayout={handleContainerLayout}
        testID="peri-runner-field"
      >
        {pair ? (
          <View style={styles.row} testID="peri-runner-pair">
            <View style={[styles.side, { width: sideWidth }]} testID="peri-runner-left">
              {pair.left.map((c, i) => (
                <Text
                  key={`l-${i}-${c}`}
                  testID={`peri-runner-left-${i}`}
                  accessibilityElementsHidden
                  importantForAccessibility="no-hide-descendants"
                  aria-hidden
                  style={{
                    color: theme.colors.training.fg,
                    fontSize,
                    lineHeight: Math.round(fontSize * 1.6),
                    fontWeight: '500',
                    textAlign: 'right',
                  }}
                >
                  {c}
                </Text>
              ))}
            </View>
            <View
              testID="peri-runner-fixation"
              aria-hidden
              style={[
                styles.fixation,
                {
                  backgroundColor: theme.colors.accent.primary,
                  marginHorizontal: 16,
                },
              ]}
            />
            <View style={[styles.side, { width: sideWidth }]} testID="peri-runner-right">
              {pair.right.map((c, i) => (
                <Text
                  key={`r-${i}-${c}`}
                  testID={`peri-runner-right-${i}`}
                  accessibilityElementsHidden
                  importantForAccessibility="no-hide-descendants"
                  aria-hidden
                  style={{
                    color: theme.colors.training.fg,
                    fontSize,
                    lineHeight: Math.round(fontSize * 1.6),
                    fontWeight: '500',
                    textAlign: 'left',
                  }}
                >
                  {c}
                </Text>
              ))}
            </View>
          </View>
        ) : (
          // 完了時は中央点だけ残す（onCompleted コールバックで遷移する一瞬）
          <View
            testID="peri-runner-fixation-finished"
            aria-hidden
            style={[
              styles.fixation,
              { backgroundColor: theme.colors.accent.primary },
            ]}
          />
        )}
      </View>

      {/* フッター */}
      <View style={[styles.footer, { paddingHorizontal: theme.spacing.xl }]}>
        <View
          accessibilityRole="progressbar"
          accessibilityValue={{ now: Math.round(ratio * 100), min: 0, max: 100 }}
          style={[styles.progressTrack, { backgroundColor: theme.colors.border.subtle }]}
          testID="peri-runner-progress"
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
          testID="peri-runner-meta"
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
            testID="peri-runner-metronome-toggle"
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

const styles = StyleSheet.create({
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
    paddingHorizontal: 14,
    paddingTop: 14,
  },
  centerArea: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 12,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    width: '100%',
  },
  side: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  fixation: {
    width: 8,
    height: 8,
    borderRadius: 4,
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
