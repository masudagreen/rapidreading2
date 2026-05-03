/**
 * Z 字読み 訓練中画面（screens.md 6.11 / 機能 7）。
 *
 * - 文章を「行」に分割表示。各行に固定点（・）を 2 or 3 個等間隔配置
 * - ハイライト中の固定点だけ accent.primary、それ以外は fg.muted
 * - 行に応じて自動スクロール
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
  toggleEnabled,
  type MetronomeSettings,
} from '@/modules/training/metronome/engine';
import { useMetronome } from '@/modules/training/metronome/useMetronome';
import {
  abort as abortZ,
  createZReading,
  highlightPosition,
  isCompleted,
  progressRatio,
  remainingMs,
  start as startZ,
  type FixationCount,
  type ZReadingState,
} from '@/modules/reading/z-reading/engine';
import { useTheme } from '@/theme';

export interface ZReadingRunnerViewProps {
  chunks: readonly string[];
  cpm: number;
  fixationsPerLine: FixationCount;
  metronome: MetronomeSettings;
  onMetronomeChange?: (next: MetronomeSettings) => void;
  onAbort: () => void;
  onCompleted: (summary: { avgCpm: number; durationMs: number }) => void;
}

const nowMs = (): number =>
  typeof performance !== 'undefined' && typeof performance.now === 'function'
    ? performance.now()
    : Date.now();

const SCROLL_TRIGGER_RATIO = 0.7;

export function ZReadingRunnerView(
  props: ZReadingRunnerViewProps,
): React.ReactElement {
  const { chunks, cpm, fixationsPerLine, metronome, onMetronomeChange, onAbort, onCompleted } =
    props;
  const { theme } = useTheme();

  const startedAtRef = useRef<number>(nowMs());
  const completedRef = useRef(false);
  const [, forceTick] = useState(0);
  const [localMetronome, setLocalMetronome] = useState<MetronomeSettings>(metronome);
  const scrollViewRef = useRef<ScrollView>(null);
  const lineLayoutsRef = useRef<{ y: number; height: number }[]>([]);
  const containerHeightRef = useRef<number>(0);
  const scrollOffsetRef = useRef<number>(0);

  useEffect(() => {
    setLocalMetronome(metronome);
  }, [metronome]);

  const stateRef = useRef<ZReadingState>(
    startZ(
      createZReading({ chunks, cpm, fixationsPerLine }),
      nowMs(),
    ),
  );

  useEffect(() => {
    stateRef.current = startZ(
      createZReading({ chunks, cpm, fixationsPerLine }),
      nowMs(),
    );
    completedRef.current = false;
    startedAtRef.current = nowMs();
  }, [chunks, cpm, fixationsPerLine]);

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
        const totalChars = cur.lines.reduce((s, l) => s + l.totalChars, 0);
        const avgCpm = dur > 0 ? Math.round((totalChars / dur) * 60_000) : cpm;
        onCompleted({ avgCpm, durationMs: dur });
      }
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
    if (lineLayoutsRef.current.length === 0) return;
    if (containerHeightRef.current <= 0) return;
    const t = nowMs();
    const pos = highlightPosition(stateRef.current, t);
    if (!pos) return;
    const layout = lineLayoutsRef.current[pos.lineIndex];
    if (!layout) return;
    const triggerY =
      scrollOffsetRef.current + containerHeightRef.current * SCROLL_TRIGGER_RATIO;
    if (layout.y > triggerY) {
      const targetY = Math.max(0, layout.y - containerHeightRef.current * 0.3);
      scrollViewRef.current?.scrollTo({ y: targetY, animated: true });
    }
  };

  useMetronome({
    settings: localMetronome,
    active: !completedRef.current,
  });

  const handleAbort = (): void => {
    stateRef.current = abortZ(stateRef.current);
    completedRef.current = true;
    onAbort();
  };

  const handleToggleMetronome = (): void => {
    const next = toggleEnabled(localMetronome);
    setLocalMetronome(next);
    onMetronomeChange?.(next);
  };

  const t = nowMs();
  const pos = highlightPosition(stateRef.current, t);
  const ratio = progressRatio(stateRef.current, t);
  const remainSec = Math.max(0, Math.round(remainingMs(stateRef.current, t) / 1000));
  const mm = Math.floor(remainSec / 60);
  const ss = remainSec % 60;

  const handleLineLayout = (idx: number) => (e: LayoutChangeEvent) => {
    lineLayoutsRef.current[idx] = {
      y: e.nativeEvent.layout.y,
      height: e.nativeEvent.layout.height,
    };
  };

  const handleScroll = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    scrollOffsetRef.current = e.nativeEvent.contentOffset.y;
  };

  const handleContainerLayout = (e: LayoutChangeEvent) => {
    containerHeightRef.current = e.nativeEvent.layout.height;
  };

  const metronomeLabel = useMemo(
    () => (localMetronome.enabled ? `♪ ${localMetronome.bpm} BPM` : '♪ OFF'),
    [localMetronome],
  );

  const fixationIndices: number[] = Array.from({ length: fixationsPerLine }, (_, i) => i);

  return (
    <SafeAreaContainer
      edges={['top', 'bottom', 'left', 'right']}
      background={theme.colors.training.bg}
      testID="z-runner-root"
    >
      {/* × */}
      <View style={styles.topBar} pointerEvents="box-none">
        <View style={{ flex: 1 }} />
        <IconButton
          accessibilityLabel="訓練を終了"
          onPress={handleAbort}
          testID="z-runner-close"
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

      {/* 文章領域 */}
      <View
        style={styles.textArea}
        onLayout={handleContainerLayout}
        testID="z-runner-text-area"
      >
        <ScrollView
          ref={scrollViewRef}
          onScroll={handleScroll}
          scrollEventThrottle={32}
          contentContainerStyle={styles.scrollContent}
        >
          {stateRef.current.lines.map((line, lineIdx) => {
            const lineChunks = line.indices.map((i) => chunks[i] ?? '');
            const lineText = lineChunks.join('');
            const isCurrent = pos?.lineIndex === lineIdx;
            return (
              <View
                key={`line-${lineIdx}`}
                onLayout={handleLineLayout(lineIdx)}
                testID={`z-line-${lineIdx}`}
                style={styles.lineRow}
              >
                <Text
                  style={{
                    color: theme.colors.training.fg,
                    fontSize: 17,
                    lineHeight: 28,
                    fontWeight: '400',
                    flex: 1,
                    textAlign: 'center',
                  }}
                >
                  {lineText}
                </Text>
                <View style={styles.fixations} testID={`z-fixations-${lineIdx}`}>
                  {fixationIndices.map((fi) => {
                    const active = isCurrent && pos?.fixationIndex === fi;
                    return (
                      <View
                        key={`f-${lineIdx}-${fi}`}
                        style={styles.dotSlot}
                        aria-hidden
                      >
                        <View
                          testID={`z-dot-${lineIdx}-${fi}${active ? '-active' : ''}`}
                          style={[
                            styles.dot,
                            {
                              backgroundColor: active
                                ? theme.colors.accent.primary
                                : theme.colors.training.fgDim,
                              width: active ? 12 : 6,
                              height: active ? 12 : 6,
                              borderRadius: active ? 6 : 3,
                              opacity: active ? 1 : 0.6,
                            },
                          ]}
                        />
                      </View>
                    );
                  })}
                </View>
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
          testID="z-runner-progress"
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
          testID="z-runner-meta"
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
            testID="z-runner-metronome-toggle"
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
  lineRow: {
    flexDirection: 'column',
    paddingVertical: 6,
    marginVertical: 2,
  },
  fixations: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    alignItems: 'center',
    marginTop: 2,
    paddingHorizontal: 12,
    height: 16,
  },
  dotSlot: {
    width: 16,
    height: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dot: {
    marginHorizontal: 4,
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
