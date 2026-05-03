/**
 * 視幅拡大 開始前画面（screens.md 6.8 / 機能 4）。
 *
 * - 視幅（2/3/4/5）SegmentedControl
 * - サンプル文選択
 * - CPM Stepper
 * - メトロノーム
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
  SafeAreaContainer,
  SegmentedControl,
  Stepper,
  ToggleSwitch,
} from '@/components';
import { SAMPLE_TEXTS, type SampleText } from '@/data/texts/samples';
import {
  clampBpm,
  MAX_BPM,
  MIN_BPM,
  type MetronomeSettings,
  type MetronomeVolume,
} from '@/modules/training/metronome/engine';
import {
  PERIPHERAL_WIDTH_OPTIONS,
  type PeripheralWidth,
} from '@/modules/reading/peripheral/engine';
import {
  clampCpm,
  type ReadingSettings,
} from '@/modules/reading/settings';
import { useTheme } from '@/theme';

export interface PeripheralSetupViewProps {
  selectedSampleId: string;
  onChangeSample: (id: string) => void;
  width: PeripheralWidth;
  onChangeWidth: (w: PeripheralWidth) => void;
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

export function PeripheralSetupView(
  props: PeripheralSetupViewProps,
): React.ReactElement {
  const {
    selectedSampleId,
    onChangeSample,
    width,
    onChangeWidth,
    settings,
    onChangeSettings,
    onStart,
    onBack,
  } = props;
  const { theme } = useTheme();
  const [sheetOpen, setSheetOpen] = React.useState(false);

  const sample =
    SAMPLE_TEXTS.find((t) => t.id === selectedSampleId) ?? SAMPLE_TEXTS[0]!;

  const updateMetronome = (patch: Partial<MetronomeSettings>): void => {
    onChangeSettings({
      ...settings,
      metronome: { ...settings.metronome, ...patch },
    });
  };

  return (
    <SafeAreaContainer edges={['top', 'left', 'right']} testID="peri-setup-root">
      <AppHeader title="視幅拡大" onBack={onBack} testID="peri-setup-header" />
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
          中央の点を見たまま、左右の語を意識する訓練です。
        </Text>

        {/* 視幅 */}
        <SectionLabel title="視幅（左右の文節数）" />
        <SegmentedControl
          testID="peri-width-segmented"
          options={PERIPHERAL_WIDTH_OPTIONS.map((n) => ({
            value: String(n),
            label: `${n}`,
            accessibilityLabel: `視幅 ${n} 文節`,
          }))}
          value={String(width)}
          onChange={(v) => {
            const num = Number(v);
            if (PERIPHERAL_WIDTH_OPTIONS.includes(num as PeripheralWidth)) {
              onChangeWidth(num as PeripheralWidth);
            }
          }}
        />

        {/* サンプル文 */}
        <SectionLabel title="サンプル文" />
        <Card
          interactive
          onPress={() => setSheetOpen(true)}
          accessibilityLabel={`サンプル文：${sample.title}、${sample.author}`}
          accessibilityHint="タップで一覧から選び直す"
          testID="peri-sample-card"
        >
          <Text
            style={{
              color: theme.colors.fg.primary,
              fontSize: theme.typography.h3.size,
              lineHeight: theme.typography.h3.lineHeight,
              fontWeight: theme.typography.h3.weight,
            }}
            testID="peri-sample-title"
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
          >
            抜粋・約 {sample.body.length} 文字
          </Text>
        </Card>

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
            testID="peri-cpm-stepper"
          />
        </View>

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
              testID="peri-metronome-toggle"
              value={settings.metronome.enabled}
              onChange={(next) => updateMetronome({ enabled: next })}
              accessibilityLabel={`メトロノーム ${settings.metronome.enabled ? 'ON' : 'OFF'}`}
            />
          </View>

          {settings.metronome.enabled ? (
            <View style={{ marginTop: theme.spacing.lg }} testID="peri-metronome-details">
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
                testID="peri-bpm-stepper"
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
                testID="peri-volume-segmented"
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
          testID="peri-start-button"
          label="開始する"
          variant="primary"
          size="lg"
          fullWidth
          onPress={onStart}
        />
      </ScrollView>

      <SampleSheet
        visible={sheetOpen}
        onClose={() => setSheetOpen(false)}
        selectedId={selectedSampleId}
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
  onSelect: (id: string) => void;
}

function SampleSheet(props: SampleSheetProps): React.ReactElement {
  const { visible, onClose, selectedId, onSelect } = props;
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
          testID="peri-sample-sheet"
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
  onPress,
}: {
  sample: SampleText;
  selected: boolean;
  onPress: () => void;
}): React.ReactElement {
  const { theme } = useTheme();
  return (
    <Pressable
      accessibilityRole="radio"
      accessibilityLabel={`${sample.title}、${sample.author}、${sample.body.length} 文字`}
      accessibilityState={{ selected }}
      onPress={onPress}
      testID={`peri-sample-row-${sample.id}`}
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
