/**
 * 視点追従訓練 開始前画面（screens.md sprint-10/10.2 / 機能 20）。
 *
 * 設定項目：
 *   - 周回数（1 / 2 / 3）SegmentedControl、既定 1
 *   - 出題対象（単語 / 熟語 / 両方）VocabKindSelector、既定「両方」
 *   - メトロノーム ON/OFF（既存設定踏襲）
 *   - 中断時のレビュー有無 ToggleSwitch（既定 ON）
 *   - パターン Disclosure（含まれるパターン一覧）
 *   - 開始ボタン
 */

import React, { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import {
  AppHeader,
  Button,
  Card,
  SafeAreaContainer,
  SegmentedControl,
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
import { Stepper } from '@/components';
import { useTheme } from '@/theme';

import { clampLaps } from './engine';
import { EYE_TRACE_PATTERNS, patternLabel } from './patterns';

export interface EyeTraceSetupViewProps {
  totalLaps: number;
  onChangeTotalLaps: (n: number) => void;
  /**
   * v1.2: ターゲット種別（眼筋と揃え）。
   * - mark：● を表示、語彙レビューなし
   * - word / idiom：英単語・英熟語を表示
   */
  targetMode: TargetMode;
  onChangeTargetMode: (m: TargetMode) => void;
  /** 中断時のレビュー有無（既定 true）。targetMode='mark' では無効化。 */
  reviewOnAbort: boolean;
  onChangeReviewOnAbort: (v: boolean) => void;
  /** 速度倍率（1〜4、既定 2）。 */
  speedScale: number;
  onChangeSpeedScale: (v: number) => void;
  settings: ReadingSettings;
  onChangeSettings: (next: ReadingSettings) => void;
  /** 設定済み TOEIC レベル表示用（任意）。 */
  toeicLevelLabel?: string;
  onStart: () => void;
  onBack: () => void;
}

const LAP_OPTIONS = [
  { value: '1', label: '1 周', accessibilityLabel: '1 周、約 2 分' },
  { value: '2', label: '2 周', accessibilityLabel: '2 周、約 4 分' },
  { value: '3', label: '3 周', accessibilityLabel: '3 周、約 6 分' },
];

const SPEED_OPTIONS = [
  { value: '1', label: '1×', accessibilityLabel: '1 倍速、ゆっくり' },
  { value: '1.5', label: '1.5×', accessibilityLabel: '1.5 倍速' },
  { value: '2', label: '2×', accessibilityLabel: '2 倍速、標準' },
  { value: '3', label: '3×', accessibilityLabel: '3 倍速' },
  { value: '4', label: '4×', accessibilityLabel: '4 倍速、最速' },
];

const VOLUME_OPTIONS: { value: MetronomeVolume; label: string }[] = [
  { value: 'S', label: '小' },
  { value: 'M', label: '中' },
  { value: 'L', label: '大' },
];

export function EyeTraceSetupView(
  props: EyeTraceSetupViewProps,
): React.ReactElement {
  const {
    totalLaps,
    onChangeTotalLaps,
    targetMode,
    onChangeTargetMode,
    reviewOnAbort,
    onChangeReviewOnAbort,
    speedScale,
    onChangeSpeedScale,
    settings,
    onChangeSettings,
    toeicLevelLabel,
    onStart,
    onBack,
  } = props;
  const { theme } = useTheme();
  const [patternsOpen, setPatternsOpen] = useState(false);
  const isMark = targetMode === 'mark';

  const updateMetronome = (patch: Partial<MetronomeSettings>): void => {
    onChangeSettings({
      ...settings,
      metronome: { ...settings.metronome, ...patch },
    });
  };

  return (
    <SafeAreaContainer
      edges={['top', 'left', 'right']}
      testID="trace-setup-root"
    >
      <AppHeader
        title="視点追従英単語訓練"
        onBack={onBack}
        testID="trace-setup-header"
      />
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
          {isMark
            ? '高速に動くターゲットを目で追って、追視能力を鍛える訓練です。'
            : '高速に動くターゲットを目で追いながら、英単語と熟語を瞬間認知する訓練です。'}
        </Text>

        {/* 周回数 */}
        <SectionLabel title="周回数" />
        <SegmentedControl
          testID="trace-laps-segmented"
          value={String(totalLaps)}
          options={LAP_OPTIONS}
          onChange={(v) => onChangeTotalLaps(clampLaps(Number(v)))}
        />
        <Text
          style={{
            color: theme.colors.fg.muted,
            fontSize: theme.typography.caption.size,
            lineHeight: theme.typography.caption.lineHeight,
            marginTop: 4,
          }}
        >
          1 周 = 7 パターン × 15 秒
        </Text>

        {/* 速度倍率（v1.2 新規） */}
        <SectionLabel title="速度" />
        <SegmentedControl
          testID="trace-speed-segmented"
          value={String(speedScale)}
          options={SPEED_OPTIONS}
          onChange={(v) => onChangeSpeedScale(Number(v))}
        />
        <Text
          style={{
            color: theme.colors.fg.muted,
            fontSize: theme.typography.caption.size,
            lineHeight: theme.typography.caption.lineHeight,
            marginTop: 4,
          }}
        >
          標準 2×。慣れてきたら 1.5〜4× で負荷を調整できます。
        </Text>

        {/* ターゲット種類（v1.2：眼筋と揃えて mark / word / idiom） */}
        <SectionLabel title="ターゲット種類" />
        <TargetModeSelector
          testID="trace-target-mode"
          value={targetMode}
          onChange={onChangeTargetMode}
        />
        <Text
          testID="trace-target-mode-helper"
          accessibilityLiveRegion="polite"
          style={{
            color: theme.colors.fg.muted,
            fontSize: theme.typography.caption.size,
            lineHeight: theme.typography.caption.lineHeight,
            marginTop: 4,
          }}
        >
          {isMark
            ? 'マークモードでは語彙レビューは表示されません。'
            : '英単語/熟語モードでは訓練後にレビュー画面が出ます。'}
        </Text>

        {/* TOEIC レベル（既存設定の表示のみ。mark モードでは vocab を使わないので非表示） */}
        {!isMark && toeicLevelLabel ? (
          <>
            <SectionLabel title="TOEIC レベル" />
            <Card>
              <Text
                testID="trace-toeic-level-label"
                style={{
                  color: theme.colors.fg.primary,
                  fontSize: theme.typography.body.size,
                  lineHeight: theme.typography.body.lineHeight,
                }}
              >
                {toeicLevelLabel}
              </Text>
              <Text
                style={{
                  color: theme.colors.fg.muted,
                  fontSize: theme.typography.caption.size,
                  lineHeight: theme.typography.caption.lineHeight,
                  marginTop: 2,
                }}
              >
                設定 → TOEIC レベル で変更できます。
              </Text>
            </Card>
          </>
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
              testID="trace-metronome-toggle"
              value={settings.metronome.enabled}
              onChange={(next) => updateMetronome({ enabled: next })}
              accessibilityLabel={`メトロノーム ${settings.metronome.enabled ? 'ON' : 'OFF'}`}
            />
          </View>

          {settings.metronome.enabled ? (
            <View
              style={{ marginTop: theme.spacing.lg }}
              testID="trace-metronome-details"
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
                testID="trace-bpm-stepper"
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
                testID="trace-volume-segmented"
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

        {/* 中断時のレビュー（mark モードではレビュー自体無いため非表示） */}
        {isMark ? null : (
          <>
            <SectionLabel title="中断時のレビュー" />
            <Card>
              <View style={styles.toggleRow}>
                <View style={{ flex: 1, paddingRight: theme.spacing.md }}>
                  <Text
                    style={{
                      color: theme.colors.fg.primary,
                      fontSize: theme.typography.body.size,
                      lineHeight: theme.typography.body.lineHeight,
                      fontWeight: '500',
                    }}
                  >
                    中断時もレビュー
                  </Text>
                  <Text
                    style={{
                      color: theme.colors.fg.muted,
                      fontSize: theme.typography.caption.size,
                      lineHeight: theme.typography.caption.lineHeight,
                      marginTop: 2,
                    }}
                  >
                    中断時に出題済みの単語をレビューしてからホームへ戻ります。
                  </Text>
                </View>
                <ToggleSwitch
                  testID="trace-review-on-abort-toggle"
                  value={reviewOnAbort}
                  onChange={onChangeReviewOnAbort}
                  accessibilityLabel={`中断時のレビュー ${reviewOnAbort ? 'ON' : 'OFF'}`}
                />
              </View>
            </Card>
          </>
        )}

        {/* パターン Disclosure */}
        <Pressable
          accessibilityRole="button"
          accessibilityState={{ expanded: patternsOpen }}
          accessibilityHint={
            patternsOpen
              ? '含まれるパターン一覧を閉じる'
              : '含まれるパターン一覧を開く'
          }
          testID="trace-patterns-disclosure"
          onPress={() => setPatternsOpen(!patternsOpen)}
          style={[
            styles.disclosureHeader,
            { marginTop: theme.spacing.xl, paddingVertical: theme.spacing.md },
          ]}
        >
          <Text
            accessibilityRole="header"
            style={{
              color: theme.colors.fg.primary,
              fontSize: theme.typography.h3.size,
              lineHeight: theme.typography.h3.lineHeight,
              fontWeight: theme.typography.h3.weight,
            }}
          >
            含まれるパターン
          </Text>
          <Text
            aria-hidden
            style={{
              color: theme.colors.fg.muted,
              fontSize: 18,
              lineHeight: 22,
              marginLeft: theme.spacing.sm,
            }}
          >
            {patternsOpen ? '▾' : '▸'}
          </Text>
        </Pressable>
        {patternsOpen ? (
          <View
            testID="trace-patterns-list"
            accessibilityLiveRegion="polite"
            style={[
              styles.patternList,
              {
                backgroundColor: theme.colors.surface.primary,
                borderRadius: theme.radius.md,
                padding: theme.spacing.md,
              },
            ]}
          >
            {EYE_TRACE_PATTERNS.map((p, i) => (
              <Text
                key={p}
                testID={`trace-pattern-item-${p}`}
                style={{
                  color: theme.colors.fg.secondary,
                  fontSize: theme.typography.body.size,
                  lineHeight: theme.typography.body.lineHeight,
                  marginTop: i === 0 ? 0 : 4,
                }}
              >
                {`${i + 1}. ${patternLabel(p)}`}
              </Text>
            ))}
            <Text
              style={{
                color: theme.colors.fg.muted,
                fontSize: theme.typography.caption.size,
                lineHeight: theme.typography.caption.lineHeight,
                marginTop: theme.spacing.sm,
              }}
            >
              各 15 秒で自動切替
            </Text>
          </View>
        ) : null}

        <View style={{ height: theme.spacing['2xl'] }} />

        <Button
          testID="trace-start-button"
          label="開始する"
          variant="primary"
          size="lg"
          fullWidth
          onPress={onStart}
          accessibilityHint={`周回数 ${totalLaps}、${targetModeLabel(targetMode)}で訓練を開始`}
        />
      </ScrollView>
    </SafeAreaContainer>
  );
}

function targetModeLabel(m: TargetMode): string {
  if (m === 'mark') return 'マーク';
  if (m === 'word') return '英単語';
  return '英熟語';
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
  disclosureHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  patternList: {
    marginTop: 4,
  },
});
