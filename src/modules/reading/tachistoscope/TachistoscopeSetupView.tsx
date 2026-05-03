/**
 * タキストスコープ 開始前画面（screens.md 6.4 / 機能 5）。
 *
 * - モード（日本語 / 英単語）
 * - 表示時間（0.1 / 0.2 / 0.3 / 0.5 秒）
 * - 出題数（10 / 20 / 30）
 * - TOEIC レベル（英単語モード時のみ表示。リンクで設定画面へ）
 * - メトロノーム
 * - 開始ボタン
 */

import { router } from 'expo-router';
import React from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import {
  AppHeader,
  Button,
  Card,
  SafeAreaContainer,
  SegmentedControl,
  Stepper,
  ToggleSwitch,
} from '@/components';
import {
  clampBpm,
  MAX_BPM,
  MIN_BPM,
  type MetronomeSettings,
  type MetronomeVolume,
} from '@/modules/training/metronome/engine';
import type { ReadingSettings } from '@/modules/reading/settings';
import {
  FLASH_MS_OPTIONS,
  ROUND_COUNT_OPTIONS,
  type TachistFlashMs,
  type TachistMode,
  type TachistRoundCount,
} from '@/modules/reading/tachistoscope/engine';
import type { TOEICLevel } from '@/modules/vocabulary';
import { useTheme } from '@/theme';

export interface TachistoscopeSetupViewProps {
  mode: TachistMode;
  onChangeMode: (m: TachistMode) => void;
  flashMs: TachistFlashMs;
  onChangeFlashMs: (n: TachistFlashMs) => void;
  rounds: TachistRoundCount;
  onChangeRounds: (n: TachistRoundCount) => void;
  /** 現在の TOEIC レベル（英単語モード時に表示）。 */
  toeicLevel: TOEICLevel | 'all' | undefined;
  settings: ReadingSettings;
  onChangeSettings: (next: ReadingSettings) => void;
  onStart: () => void;
  onBack: () => void;
}

const VOLUME_OPTIONS: { value: MetronomeVolume; label: string }[] = [
  { value: 'S', label: '小' },
  { value: 'M', label: '中' },
  { value: 'L', label: '大' },
];

const TOEIC_LABEL: Record<TOEICLevel | 'all', string> = {
  '<=500': '〜500（基礎）',
  '500-700': '500〜700（中級）',
  '700-900': '700〜900（上級）',
  '900+': '900〜（最上級）',
  all: '全レベル',
};

export function TachistoscopeSetupView(
  props: TachistoscopeSetupViewProps,
): React.ReactElement {
  const {
    mode,
    onChangeMode,
    flashMs,
    onChangeFlashMs,
    rounds,
    onChangeRounds,
    toeicLevel,
    settings,
    onChangeSettings,
    onStart,
    onBack,
  } = props;
  const { theme } = useTheme();

  const updateMetronome = (patch: Partial<MetronomeSettings>): void => {
    onChangeSettings({
      ...settings,
      metronome: { ...settings.metronome, ...patch },
    });
  };

  return (
    <SafeAreaContainer edges={['top', 'left', 'right']} testID="tachist-setup-root">
      <AppHeader title="タキストスコープ" onBack={onBack} testID="tachist-setup-header" />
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
          短い時間だけ表示される語を瞬間的に読み取る訓練です。
        </Text>

        {/* モード */}
        <SectionLabel title="モード" />
        <SegmentedControl
          testID="tachist-mode-segmented"
          options={[
            {
              value: 'ja',
              label: '日本語',
              accessibilityLabel: 'モード、日本語、サンプル文から短い語が出題されます',
            },
            {
              value: 'en',
              label: '英単語',
              accessibilityLabel: 'モード、英単語、英単語が出題されます',
            },
          ]}
          value={mode}
          onChange={(v) => onChangeMode(v as TachistMode)}
        />

        {/* 表示時間 */}
        <SectionLabel title="表示時間" />
        <SegmentedControl
          testID="tachist-flash-segmented"
          options={FLASH_MS_OPTIONS.map((n) => ({
            value: String(n),
            label: `${n / 1000}s`,
            accessibilityLabel: `表示時間 ${n / 1000} 秒`,
          }))}
          value={String(flashMs)}
          onChange={(v) => {
            const num = Number(v) as TachistFlashMs;
            if ((FLASH_MS_OPTIONS as readonly number[]).includes(num)) {
              onChangeFlashMs(num);
            }
          }}
        />

        {/* 出題数 */}
        <SectionLabel title="出題数" />
        <SegmentedControl
          testID="tachist-rounds-segmented"
          options={ROUND_COUNT_OPTIONS.map((n) => ({
            value: String(n),
            label: `${n}`,
            accessibilityLabel: `出題数 ${n} 回`,
          }))}
          value={String(rounds)}
          onChange={(v) => {
            const num = Number(v) as TachistRoundCount;
            if ((ROUND_COUNT_OPTIONS as readonly number[]).includes(num)) {
              onChangeRounds(num);
            }
          }}
        />

        {/* TOEIC レベル（英単語モード時のみ） */}
        {mode === 'en' ? (
          <View testID="tachist-toeic-section">
            <SectionLabel title="TOEIC レベル（英単語モード時）" />
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={`TOEIC レベル ${
                toeicLevel ? TOEIC_LABEL[toeicLevel] : '未設定'
              }、タップで変更`}
              onPress={() => router.push('/settings/toeic-level' as never)}
              testID="tachist-toeic-link"
              style={({ pressed }) => [
                styles.linkRow,
                {
                  backgroundColor: pressed
                    ? theme.colors.bg.secondary
                    : theme.colors.surface.primary,
                  borderColor: theme.colors.border.subtle,
                  borderRadius: theme.radius.md,
                  borderWidth: 1,
                  paddingHorizontal: theme.spacing.md,
                  paddingVertical: theme.spacing.md,
                },
              ]}
            >
              <Text
                style={{
                  color: theme.colors.fg.primary,
                  fontSize: theme.typography.body.size,
                  lineHeight: theme.typography.body.lineHeight,
                  fontWeight: '500',
                  flex: 1,
                }}
                testID="tachist-toeic-label"
              >
                {toeicLevel ? TOEIC_LABEL[toeicLevel] : '未設定（タップで選択）'}
              </Text>
              <Text
                aria-hidden
                style={{
                  color: theme.colors.fg.muted,
                  fontSize: theme.typography.body.size,
                  lineHeight: theme.typography.body.lineHeight,
                }}
              >
                ▷
              </Text>
            </Pressable>
          </View>
        ) : null}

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
              testID="tachist-metronome-toggle"
              value={settings.metronome.enabled}
              onChange={(next) => updateMetronome({ enabled: next })}
              accessibilityLabel={`メトロノーム ${settings.metronome.enabled ? 'ON' : 'OFF'}`}
            />
          </View>

          {settings.metronome.enabled ? (
            <View
              style={{ marginTop: theme.spacing.lg }}
              testID="tachist-metronome-details"
            >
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
                testID="tachist-bpm-stepper"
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
                testID="tachist-volume-segmented"
                options={VOLUME_OPTIONS.map((o) => ({
                  value: o.value,
                  label: o.label,
                  accessibilityLabel: `音量 ${o.label}`,
                }))}
                value={settings.metronome.volume}
                onChange={(v) =>
                  updateMetronome({ volume: v as MetronomeVolume })
                }
              />
            </View>
          ) : null}
        </Card>

        <View style={{ height: theme.spacing['2xl'] }} />

        <Button
          testID="tachist-start-button"
          label="開始する"
          variant="primary"
          size="lg"
          fullWidth
          onPress={onStart}
          accessibilityHint={`${mode === 'en' ? '英単語' : '日本語'} モードで ${rounds} 回、表示時間 ${
            flashMs / 1000
          } 秒で開始`}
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
  toggleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  linkRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
});
