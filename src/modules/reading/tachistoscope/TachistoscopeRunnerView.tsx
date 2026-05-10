/**
 * タキストスコープ 訓練中画面（screens.md 6.5 / 機能 5）。
 *
 * - blank → flash → blank → flash の繰り返し
 * - blank 中は中央に薄い固定点 `・` のみ
 * - flash 中は語のみ（固定点も消える）
 * - フェード無し（タキストスコープの本質は瞬間性）
 *
 * 完了時に onCompleted（出題語の id 列を返す → アプリ層がレビュー対象に変換）。
 */

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { IconButton, SafeAreaContainer, TrainingFooter } from '@/components';
import {
  toggleEnabled,
  type MetronomeSettings,
} from '@/modules/training/metronome/engine';
import { useMetronome } from '@/modules/training/metronome/useMetronome';
import {
  currentItem,
  progressRatio,
  type TachistFlashMs,
} from '@/modules/reading/tachistoscope/engine';
import { useTachistoscope } from '@/modules/reading/tachistoscope/useTachistoscope';
import { trainingFontSize, useTheme } from '@/theme';

export interface TachistoscopeRunnerViewProps {
  items: readonly string[];
  flashMs: TachistFlashMs;
  blankMs?: number;
  metronome: MetronomeSettings;
  onMetronomeChange?: (next: MetronomeSettings) => void;
  onAbort: () => void;
  onCompleted: (summary: { durationMs: number }) => void;
}

const nowMs = (): number =>
  typeof performance !== 'undefined' && typeof performance.now === 'function'
    ? performance.now()
    : Date.now();

export function TachistoscopeRunnerView(
  props: TachistoscopeRunnerViewProps,
): React.ReactElement {
  const { items, flashMs, blankMs, metronome, onMetronomeChange, onAbort, onCompleted } = props;
  const { theme } = useTheme();

  const startedAtRef = useRef<number>(nowMs());
  const completedRef = useRef(false);
  const [, forceTick] = useState(0);
  const [localMetronome, setLocalMetronome] = useState<MetronomeSettings>(metronome);

  useEffect(() => {
    setLocalMetronome(metronome);
  }, [metronome]);

  const { state, abort } = useTachistoscope({
    items,
    flashMs,
    blankMs,
    enabled: true,
    onFinished: () => {
      if (completedRef.current) return;
      completedRef.current = true;
      const dur = nowMs() - startedAtRef.current;
      onCompleted({ durationMs: dur });
    },
  });

  // 進捗バー / カウント表示用に 100ms ごとに再描画
  useEffect(() => {
    const id = setInterval(() => forceTick((t) => (t + 1) % 1024), 100);
    return () => clearInterval(id);
  }, []);

  useMetronome({
    settings: localMetronome,
    active: state.phase !== 'finished',
  });

  const handleAbort = (): void => {
    abort();
    onAbort();
  };

  const handleToggleMetronome = (): void => {
    const next = toggleEnabled(localMetronome);
    setLocalMetronome(next);
    onMetronomeChange?.(next);
  };

  const itemText = currentItem(state);
  const ratio = progressRatio(state);
  const totalCount = items.length;
  // 1-based の表示
  const displayIndex = Math.min(totalCount, state.index + 1);
  void displayIndex; // テスト互換のため計算は残すが UI には出さない

  const fontSize = trainingFontSize.taki.M;

  // 残り秒数（v1.3）：total = items × (flash + blank)
  const blankMsEffective = blankMs ?? 800; // engine の default に合わせる
  const totalDurationMs = items.length * (flashMs + blankMsEffective);
  const elapsedMs = nowMs() - startedAtRef.current;
  const remainingSec = Math.max(
    0,
    Math.ceil((totalDurationMs - elapsedMs) / 1000),
  );

  return (
    <SafeAreaContainer
      edges={['top', 'bottom', 'left', 'right']}
      background={theme.colors.training.bg}
      testID="tachist-runner-root"
    >
      {/* × */}
      <View style={styles.topBar} pointerEvents="box-none">
        <View style={{ flex: 1 }} />
        <IconButton
          accessibilityLabel="訓練を終了"
          onPress={handleAbort}
          testID="tachist-runner-close"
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

      {/* 中央：blank では固定点、flash では語 */}
      <View style={styles.centerInner} testID="tachist-runner-center">
        {state.phase === 'flash' && itemText !== undefined ? (
          <Text
            testID="tachist-runner-flash"
            accessibilityElementsHidden
            importantForAccessibility="no-hide-descendants"
            aria-hidden
            style={{
              color: theme.colors.training.fg,
              fontSize,
              lineHeight: Math.round(fontSize * 1.2),
              fontWeight: '700',
              textAlign: 'center',
            }}
          >
            {itemText}
          </Text>
        ) : state.phase === 'blank' ? (
          <View
            testID="tachist-runner-fixation"
            aria-hidden
            style={[
              styles.fixation,
              {
                backgroundColor: theme.colors.training.fgDim,
              },
            ]}
          />
        ) : null}
      </View>

      {/* フッター（v1.3：共通 TrainingFooter） */}
      <TrainingFooter
        testID="tachist-runner-footer"
        remainingSec={remainingSec}
        progressRatio={ratio}
        soundEnabled={localMetronome.enabled}
        onToggleSound={handleToggleMetronome}
      />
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
  centerInner: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 24,
  },
  fixation: {
    width: 4,
    height: 4,
    borderRadius: 2,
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
