/**
 * 眼筋トレーニング 開始前画面（screens.md 6.1 / 機能 6）。
 *
 * - パターン選択（4 種類、2x2 グリッド、accessibilityRole="radio"）
 * - セット数 Stepper（1〜5、デフォルト 3）
 * - メトロノーム ON/OFF
 * - 開始ボタン
 */

import React from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import {
  AppHeader,
  Button,
  Card,
  SafeAreaContainer,
  SegmentedControl,
  Stepper,
  TargetModeSelector,
  ToggleSwitch,
  type TargetMode,
} from '@/components';
import {
  clampBpm,
  MAX_BPM,
  MIN_BPM,
  type MetronomeSettings,
  type MetronomeVolume,
} from '@/modules/training/metronome/engine';
import type { ReadingSettings } from '@/modules/reading/settings';
import { useTheme } from '@/theme';

import { EYE_PATTERNS, type EyePattern } from './patterns';

export interface EyeWarmupSetupViewProps {
  pattern: EyePattern;
  onChangePattern: (p: EyePattern) => void;
  totalSets: number;
  onChangeTotalSets: (n: number) => void;
  settings: ReadingSettings;
  onChangeSettings: (next: ReadingSettings) => void;
  /**
   * v1.1: ターゲット種別。
   * - mark：従来の ●（v1.0 互換、既定）
   * - word：英単語をターゲット表示、訓練後にレビュー画面へ
   * - idiom：英熟語をターゲット表示、訓練後にレビュー画面へ
   */
  targetMode?: TargetMode;
  onChangeTargetMode?: (mode: TargetMode) => void;
  onStart: () => void;
  onBack: () => void;
}

const PATTERN_META: Record<
  EyePattern,
  { label: string; symbol: string; description: string }
> = {
  vertical: { label: '上下', symbol: '↕', description: '上下方向に追視' },
  horizontal: { label: '左右', symbol: '↔', description: '左右方向に追視' },
  diagonal: { label: '対角', symbol: '╲╱', description: '対角線方向に追視' },
  circular: { label: '円運動', symbol: '◯', description: '楕円軌道で追視' },
};

const VOLUME_OPTIONS: { value: MetronomeVolume; label: string }[] = [
  { value: 'S', label: '小' },
  { value: 'M', label: '中' },
  { value: 'L', label: '大' },
];

export function EyeWarmupSetupView(
  props: EyeWarmupSetupViewProps,
): React.ReactElement {
  const {
    pattern,
    onChangePattern,
    totalSets,
    onChangeTotalSets,
    settings,
    onChangeSettings,
    targetMode = 'mark',
    onChangeTargetMode,
    onStart,
    onBack,
  } = props;
  const { theme } = useTheme();
  const isVocabMode = targetMode === 'word' || targetMode === 'idiom';

  const updateMetronome = (patch: Partial<MetronomeSettings>): void => {
    onChangeSettings({
      ...settings,
      metronome: { ...settings.metronome, ...patch },
    });
  };

  return (
    <SafeAreaContainer edges={['top', 'left', 'right']} testID="eye-setup-root">
      <AppHeader title="眼筋トレ" onBack={onBack} testID="eye-setup-header" />
      <ScrollView
        contentContainerStyle={[
          styles.scroll,
          { padding: theme.spacing.lg, paddingBottom: theme.spacing['3xl'] },
        ]}
      >
        <Text
          style={{
            color: theme.colors.fg.secondary,
            fontSize: theme.typography.body.size,
            lineHeight: theme.typography.body.lineHeight,
          }}
        >
          ターゲットを目で追って、目の筋肉をほぐします。
        </Text>

        {/* v1.1: ターゲット種別選択 */}
        <SectionLabel title="ターゲット種類" />
        <TargetModeSelector
          testID="eye-target-mode"
          value={targetMode}
          onChange={(m) => onChangeTargetMode?.(m)}
        />
        {isVocabMode ? (
          <Text
            testID="eye-target-mode-helper"
            accessibilityLiveRegion="polite"
            style={{
              color: theme.colors.fg.muted,
              fontSize: theme.typography.caption.size,
              lineHeight: theme.typography.caption.lineHeight,
              marginTop: 4,
            }}
          >
            英単語/熟語モードでは訓練後にレビュー画面が出ます。
          </Text>
        ) : null}

        {/* パターン選択 */}
        <SectionLabel title="パターン" />
        <View style={styles.grid} accessibilityRole="radiogroup">
          {EYE_PATTERNS.map((p) => {
            const meta = PATTERN_META[p];
            const selected = p === pattern;
            return (
              <Pressable
                key={p}
                accessibilityRole="radio"
                accessibilityState={{ selected }}
                accessibilityLabel={`${meta.label}、${meta.description}`}
                onPress={() => onChangePattern(p)}
                testID={`eye-pattern-${p}`}
                style={({ pressed }) => [
                  styles.patternCell,
                  {
                    backgroundColor: selected
                      ? theme.colors.surface.elevated
                      : theme.colors.surface.primary,
                    borderColor: selected
                      ? theme.colors.accent.primary
                      : theme.colors.border.subtle,
                    borderWidth: selected ? 2 : 1,
                    opacity: pressed ? 0.8 : 1,
                    borderRadius: theme.radius.lg,
                    padding: theme.spacing.md,
                  },
                ]}
              >
                <Text
                  aria-hidden
                  style={{
                    color: selected
                      ? theme.colors.accent.primary
                      : theme.colors.fg.primary,
                    fontSize: 28,
                    lineHeight: 32,
                    fontWeight: '700',
                    textAlign: 'center',
                  }}
                >
                  {meta.symbol}
                </Text>
                <Text
                  style={{
                    color: theme.colors.fg.secondary,
                    fontSize: theme.typography.body.size,
                    lineHeight: theme.typography.body.lineHeight,
                    textAlign: 'center',
                    marginTop: 4,
                    fontWeight: selected ? '600' : '400',
                  }}
                >
                  {meta.label}
                </Text>
              </Pressable>
            );
          })}
        </View>

        {/* セット数 */}
        <SectionLabel title="セット数" />
        <View style={styles.center}>
          <Stepper
            value={totalSets}
            min={1}
            max={5}
            step={1}
            format={(v) => `${v} セット`}
            unitLabel="セット"
            onChange={(v) => onChangeTotalSets(Math.max(1, Math.min(5, v)))}
            testID="eye-sets-stepper"
          />
        </View>
        <Text
          style={{
            color: theme.colors.fg.muted,
            fontSize: theme.typography.caption.size,
            lineHeight: theme.typography.caption.lineHeight,
            textAlign: 'center',
            marginTop: 4,
          }}
        >
          1 セット 30 秒 / 休憩 5 秒
        </Text>

        {/* メトロノーム */}
        <SectionLabel title="メトロノーム" />
        <Card>
          <View style={styles.toggleRow}>
            <Text
              style={{
                color: theme.colors.fg.primary,
                fontSize: theme.typography.body.size,
                lineHeight: theme.typography.body.lineHeight,
                fontWeight: '500',
              }}
            >
              メトロノーム
            </Text>
            <ToggleSwitch
              testID="eye-metronome-toggle"
              value={settings.metronome.enabled}
              onChange={(next) => updateMetronome({ enabled: next })}
              accessibilityLabel={`メトロノーム ${settings.metronome.enabled ? 'ON' : 'OFF'}`}
            />
          </View>

          {settings.metronome.enabled ? (
            <View style={{ marginTop: theme.spacing.lg }} testID="eye-metronome-details">
              <Text
                style={{
                  color: theme.colors.fg.secondary,
                  fontSize: theme.typography.caption.size,
                  lineHeight: theme.typography.caption.lineHeight,
                  marginBottom: theme.spacing.sm,
                }}
              >
                BPM
              </Text>
              <Stepper
                value={settings.metronome.bpm}
                min={MIN_BPM}
                max={MAX_BPM}
                step={10}
                format={(v) => `${v} BPM`}
                unitLabel="BPM"
                onChange={(v) => updateMetronome({ bpm: clampBpm(v) })}
                testID="eye-bpm-stepper"
              />
              <Text
                style={{
                  color: theme.colors.fg.secondary,
                  fontSize: theme.typography.caption.size,
                  lineHeight: theme.typography.caption.lineHeight,
                  marginTop: theme.spacing.lg,
                  marginBottom: theme.spacing.sm,
                }}
              >
                音量
              </Text>
              <SegmentedControl
                testID="eye-volume-segmented"
                options={VOLUME_OPTIONS.map((o) => ({
                  value: o.value,
                  label: o.label,
                  accessibilityLabel: `音量 ${o.label}`,
                }))}
                value={settings.metronome.volume}
                onChange={(v) => updateMetronome({ volume: v as MetronomeVolume })}
              />
            </View>
          ) : null}
        </Card>

        <View style={{ height: theme.spacing['2xl'] }} />

        <Button
          testID="eye-start-button"
          label="開始する"
          variant="primary"
          size="lg"
          fullWidth
          onPress={onStart}
          accessibilityHint={`${PATTERN_META[pattern].label} パターンで ${totalSets} セット開始`}
        />
      </ScrollView>
    </SafeAreaContainer>
  );
}

function SectionLabel({ title }: { title: string }): React.ReactElement {
  const { theme } = useTheme();
  return (
    <Text
      accessibilityRole="header"
      style={{
        color: theme.colors.fg.secondary,
        fontSize: theme.typography.h3.size,
        lineHeight: theme.typography.h3.lineHeight,
        fontWeight: theme.typography.h3.weight,
        marginTop: theme.spacing.xl,
        marginBottom: theme.spacing.sm,
      }}
    >
      {title}
    </Text>
  );
}

const styles = StyleSheet.create({
  scroll: {
    flexGrow: 1,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginHorizontal: -4,
  },
  patternCell: {
    width: '48%',
    marginHorizontal: '1%',
    marginVertical: 4,
    minHeight: 88,
    justifyContent: 'center',
    alignItems: 'center',
  },
  center: {
    flexDirection: 'row',
    justifyContent: 'center',
  },
  toggleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
});
