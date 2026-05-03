/**
 * RSVP 訓練 開始前設定画面（screens.md 3.1）
 *
 * - サンプル文章選択（タップで Sheet）
 * - CPM Stepper（150〜900、50 刻み）
 * - フォントサイズ S/M/L
 * - メトロノーム ON/OFF（ON 時に BPM Stepper・音量 SegmentedControl 展開）
 * - 開始ボタン
 */

import React from 'react';
import {
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import {
  AppHeader,
  Button,
  Card,
  MiniProgressBar,
  ResumeFromCard,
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
import {
  clampCpm,
  type FontSize,
  type ReadingSettings,
} from '@/modules/reading/settings';
import {
  getReadProgressPercent,
  SAMPLE_TEXTS,
  type SampleText,
} from '@/data/texts/samples';
import { useTheme } from '@/theme';

export interface RsvpSetupViewProps {
  settings: ReadingSettings;
  onChangeSettings: (next: ReadingSettings) => void;
  selectedSampleId: string;
  onChangeSample: (id: string) => void;
  /**
   * v1.1: 選択中作品の現在の読了位置（文字位置）。
   * 0 のときは「最初から」のみ表示、>0 のときは ResumeFromCard を表示。
   * 省略時は 0 として扱う（後方互換）。
   */
  currentPosition?: number;
  /** 「最初から」開始（onStart 互換、ResumeFromCard 経由でも呼ばれる）。 */
  onStart: () => void;
  /** ResumeFromCard「続きから」。currentPosition>0 時のみ意味を持つ。 */
  onResume?: () => void;
  /** ResumeFromCard「最初から」。省略時は onStart にフォールバック。 */
  onRestart?: () => void;
  onBack: () => void;
}

const FONT_OPTIONS: { value: FontSize; label: string; hint?: string }[] = [
  { value: 'S', label: 'S（小）' },
  { value: 'M', label: 'M（中）' },
  { value: 'L', label: 'L（大）' },
];

const VOLUME_OPTIONS: { value: MetronomeVolume; label: string }[] = [
  { value: 'S', label: '小' },
  { value: 'M', label: '中' },
  { value: 'L', label: '大' },
];

export function RsvpSetupView(props: RsvpSetupViewProps): React.ReactElement {
  const {
    settings,
    onChangeSettings,
    selectedSampleId,
    onChangeSample,
    currentPosition = 0,
    onStart,
    onResume,
    onRestart,
    onBack,
  } = props;
  const { theme } = useTheme();
  const [sheetOpen, setSheetOpen] = React.useState(false);

  const sample =
    SAMPLE_TEXTS.find((t) => t.id === selectedSampleId) ?? SAMPLE_TEXTS[0]!;
  const showResume = currentPosition > 0 && currentPosition < sample.body.length;

  const updateMetronome = (patch: Partial<MetronomeSettings>): void => {
    onChangeSettings({
      ...settings,
      metronome: { ...settings.metronome, ...patch },
    });
  };

  return (
    <SafeAreaContainer edges={['top', 'left', 'right']} testID="rsvp-setup-root">
      <AppHeader title="RSVP 訓練" onBack={onBack} testID="rsvp-setup-header" />
      <ScrollView
        contentContainerStyle={[
          styles.scroll,
          { padding: theme.spacing.lg, paddingBottom: theme.spacing['3xl'] },
        ]}
      >
        {/* サンプル文章 */}
        <SectionLabel title="サンプル文" />
        <Card
          interactive
          onPress={() => setSheetOpen(true)}
          accessibilityLabel={`サンプル文：${sample.title}、${sample.author}`}
          accessibilityHint="タップで一覧から選び直す"
          testID="rsvp-sample-card"
        >
          <Text
            style={{
              color: theme.colors.fg.primary,
              fontSize: theme.typography.h3.size,
              lineHeight: theme.typography.h3.lineHeight,
              fontWeight: theme.typography.h3.weight,
            }}
            testID="rsvp-sample-title"
          >
            {sample.title}（{sample.author}）
          </Text>
          <Text
            style={{
              color: theme.colors.fg.muted,
              fontSize: theme.typography.caption.size,
              lineHeight: theme.typography.caption.lineHeight,
              marginTop: 4,
            }}
            testID="rsvp-sample-scope"
          >
            {sample.scope}・{sample.body.length.toLocaleString('en-US')} 文字
          </Text>
        </Card>

        {/* v1.1: 続きから / 最初から（読了位置がある場合のみ） */}
        {showResume ? (
          <View style={{ marginTop: theme.spacing.md }}>
            <ResumeFromCard
              testID="rsvp-resume-card"
              textTitle={sample.title}
              currentPosition={currentPosition}
              totalLength={sample.body.length}
              onResume={onResume ?? onStart}
              onRestart={onRestart ?? onStart}
            />
          </View>
        ) : null}

        {/* CPM */}
        <SectionLabel title="速度（CPM）" />
        <View style={styles.row}>
          <Stepper
            value={settings.cpm}
            min={150}
            max={900}
            step={50}
            format={(v) => `${v} CPM`}
            unitLabel="CPM"
            onChange={(v) => onChangeSettings({ ...settings, cpm: clampCpm(v) })}
            testID="rsvp-cpm-stepper"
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
          150〜900 / 50 刻み
        </Text>

        {/* フォントサイズ */}
        <SectionLabel title="フォントサイズ" />
        <SegmentedControl
          testID="rsvp-fontsize-segmented"
          options={FONT_OPTIONS.map((o) => ({
            value: o.value,
            label: o.label,
            accessibilityLabel: `フォントサイズ ${o.value}`,
          }))}
          value={settings.fontSize}
          onChange={(v) =>
            onChangeSettings({ ...settings, fontSize: v as FontSize })
          }
        />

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
              testID="rsvp-metronome-toggle"
              value={settings.metronome.enabled}
              onChange={(next) => updateMetronome({ enabled: next })}
              accessibilityLabel={`メトロノーム ${settings.metronome.enabled ? 'ON' : 'OFF'}`}
              accessibilityHint="ON で訓練中にクリック音が鳴る"
            />
          </View>

          {settings.metronome.enabled ? (
            <View
              accessibilityState={{ expanded: true }}
              style={{ marginTop: theme.spacing.lg }}
              testID="rsvp-metronome-details"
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
                testID="rsvp-bpm-stepper"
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
                testID="rsvp-volume-segmented"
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

        {/* v1.1: ResumeFromCard が出ているときは「開始する」を出さない（重複防止） */}
        {showResume ? null : (
          <Button
            testID="rsvp-start-button"
            label="開始する"
            variant="primary"
            size="lg"
            fullWidth
            onPress={onStart}
            accessibilityHint={`${sample.title} を ${settings.cpm} CPM で訓練開始`}
          />
        )}

        <Text
          style={{
            color: theme.colors.fg.muted,
            fontSize: theme.typography.caption.size,
            lineHeight: theme.typography.caption.lineHeight,
            textAlign: 'center',
            marginTop: theme.spacing.md,
          }}
          testID="rsvp-source-line"
        >
          出典：{sample.title}（{sample.author}・没後 70 年経過のパブリックドメイン）
        </Text>
      </ScrollView>

      <SampleSheet
        visible={sheetOpen}
        onClose={() => setSheetOpen(false)}
        selectedId={selectedSampleId}
        readingPositions={settings.readingPositions}
        onSelect={(id) => {
          onChangeSample(id);
          setSheetOpen(false);
        }}
      />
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

interface SampleSheetProps {
  visible: boolean;
  onClose: () => void;
  selectedId: string;
  readingPositions: Record<string, number>;
  onSelect: (id: string) => void;
}

function SampleSheet(props: SampleSheetProps): React.ReactElement {
  const { visible, onClose, selectedId, readingPositions, onSelect } = props;
  const { theme } = useTheme();

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onClose}
      accessibilityViewIsModal
    >
      <Pressable
        accessibilityLabel="サンプル選択を閉じる"
        accessibilityRole="button"
        onPress={onClose}
        style={[styles.backdrop, { backgroundColor: theme.colors.overlay }]}
      >
        <View
          // 内側タップでバックドロップに伝播させない（responder を奪う）
          onStartShouldSetResponder={() => true}
          style={[
            styles.sheet,
            {
              backgroundColor: theme.colors.surface.elevated,
              borderTopLeftRadius: theme.radius.xl,
              borderTopRightRadius: theme.radius.xl,
              paddingTop: theme.spacing.lg,
              paddingHorizontal: theme.spacing.lg,
              paddingBottom: theme.spacing['2xl'],
            },
          ]}
          testID="rsvp-sample-sheet"
        >
          <Text
            accessibilityRole="header"
            style={{
              color: theme.colors.fg.primary,
              fontSize: theme.typography.h2.size,
              lineHeight: theme.typography.h2.lineHeight,
              fontWeight: theme.typography.h2.weight,
              marginBottom: theme.spacing.lg,
            }}
          >
            サンプル文を選ぶ
          </Text>
          <View>
            {SAMPLE_TEXTS.map((s) => (
              <SampleRow
                key={s.id}
                sample={s}
                selected={s.id === selectedId}
                readPosition={readingPositions[s.id] ?? 0}
                onPress={() => onSelect(s.id)}
              />
            ))}
          </View>
          <View style={{ height: theme.spacing.lg }} />
          <Button label="完了" variant="secondary" size="md" fullWidth onPress={onClose} />
        </View>
      </Pressable>
    </Modal>
  );
}

function SampleRow({
  sample,
  selected,
  readPosition,
  onPress,
}: {
  sample: SampleText;
  selected: boolean;
  readPosition: number;
  onPress: () => void;
}): React.ReactElement {
  const { theme } = useTheme();
  const percent = getReadProgressPercent(sample, readPosition);
  const isUnread = readPosition <= 0;
  const isComplete = percent >= 100;
  const statusLabel = isUnread
    ? '未読'
    : isComplete
      ? '完読'
      : `${percent}% 読了`;
  return (
    <Pressable
      accessibilityRole="radio"
      accessibilityLabel={`${sample.title}、${sample.author}、${sample.body.length.toLocaleString('en-US')} 文字、${statusLabel}`}
      accessibilityState={{ selected }}
      onPress={onPress}
      testID={`rsvp-sample-row-${sample.id}`}
      style={({ pressed }) => [
        styles.sheetRow,
        {
          paddingVertical: theme.spacing.md,
          paddingHorizontal: theme.spacing.sm,
          borderRadius: theme.radius.md,
          backgroundColor: pressed ? theme.colors.bg.secondary : 'transparent',
        },
      ]}
    >
      <View style={styles.radioOuter}>
        <View
          style={[
            styles.radioInner,
            {
              borderColor: selected
                ? theme.colors.accent.primary
                : theme.colors.border.default,
            },
          ]}
        >
          {selected ? (
            <View
              style={[
                styles.radioDot,
                { backgroundColor: theme.colors.accent.primary },
              ]}
            />
          ) : null}
        </View>
      </View>
      <View style={{ flex: 1 }}>
        <Text
          style={{
            color: theme.colors.fg.primary,
            fontSize: theme.typography.body.size,
            lineHeight: theme.typography.body.lineHeight,
            fontWeight: '500',
          }}
        >
          {sample.title}（{sample.author}）
        </Text>
        <Text
          style={{
            color: theme.colors.fg.muted,
            fontSize: theme.typography.caption.size,
            lineHeight: theme.typography.caption.lineHeight,
            marginTop: 2,
          }}
        >
          {sample.scope}・{sample.body.length.toLocaleString('en-US')} 文字
        </Text>
        {isUnread ? (
          <Text
            testID={`rsvp-sample-row-${sample.id}-unread`}
            style={{
              color: theme.colors.fg.muted,
              fontSize: theme.typography.micro.size,
              lineHeight: theme.typography.micro.lineHeight,
              marginTop: 4,
            }}
          >
            未読
          </Text>
        ) : (
          <View
            testID={`rsvp-sample-row-${sample.id}-progress`}
            style={{ marginTop: 6 }}
          >
            <MiniProgressBar value={percent / 100} accessibilityLabel="" />
          </View>
        )}
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  scroll: {
    flexGrow: 1,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  toggleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  backdrop: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  sheet: {
    width: '100%',
  },
  sheetRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  radioOuter: {
    width: 32,
    height: 32,
    alignItems: 'center',
    justifyContent: 'center',
  },
  radioInner: {
    width: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  radioDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
  },
});
