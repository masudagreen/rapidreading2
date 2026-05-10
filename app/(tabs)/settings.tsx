import Constants from 'expo-constants';
import { router } from 'expo-router';
import React from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import {
  AppHeader,
  Button,
  Card,
  ListItem,
  SafeAreaContainer,
  SegmentedControl,
  Slider,
  Stepper,
  ToggleSwitch,
} from '@/components';
import {
  DEFAULT_SAMPLE_ID,
  SAMPLE_TEXTS,
  type SampleText,
} from '@/data/texts/samples';
import {
  clampBpm,
  MAX_BPM,
  MIN_BPM,
  type MetronomeSettings,
  type MetronomeVolume,
} from '@/modules/training/metronome/engine';
import {
  clampCpm,
  DEFAULT_READING_SETTINGS,
  getTrainingSettings,
  loadReadingSettings,
  patchTrainingSettings,
  saveReadingSettings,
  type ReadingSettings,
  type FontSize,
  type TrainingMethodSettings,
} from '@/modules/reading/settings';
import * as vocabulary from '@/modules/vocabulary';
import { getDefaultStorageAdapter } from '@/platform/storage';
import { useTheme, type ThemePreference } from '@/theme';

/**
 * 設定タブ — v1.3
 *
 * v1.3：
 *   - CPM / メトロノーム（BPM・音量）/ サンプル文 を編集可能に
 *   - 各訓練固有の設定セクションを最下部に追加
 */

const THEME_OPTIONS: { value: ThemePreference; label: string; hint?: string }[] = [
  { value: 'dark', label: 'ダーク' },
  { value: 'light', label: 'ライト' },
  {
    value: 'system',
    label: 'システム',
    hint: 'OS の表示モードに連動します',
  },
];

const VOLUME_OPTIONS: { value: MetronomeVolume; label: string }[] = [
  { value: 'S', label: '小' },
  { value: 'M', label: '中' },
  { value: 'L', label: '大' },
];

function preferenceLabel(pref: ThemePreference): string {
  switch (pref) {
    case 'dark':
      return 'ダーク';
    case 'light':
      return 'ライト';
    case 'system':
      return 'システム連動';
  }
}

function fontSizeLabel(v: FontSize): string {
  switch (v) {
    case 'S':
      return 'S（小）';
    case 'M':
      return 'M（中）';
    case 'L':
      return 'L（大）';
  }
}

function toeicLabel(level: vocabulary.TOEICLevel | 'all' | undefined): string {
  if (!level) return '未設定';
  switch (level) {
    case '<=500':
      return '〜500（基礎）';
    case '500-700':
      return '500〜700（中級）';
    case '700-900':
      return '700〜900（上級）';
    case '900+':
      return '900〜（最上級）';
    case 'all':
      return '全レベル';
  }
}

function SectionHeader({ title }: { title: string }): React.ReactElement {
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
        paddingHorizontal: theme.spacing.lg,
      }}
    >
      {title}
    </Text>
  );
}

export default function SettingsTab(): React.ReactElement {
  const { theme, preference, setPreference } = useTheme();
  const storage = React.useMemo(() => getDefaultStorageAdapter(), []);

  const [, setTick] = React.useState(0);
  const [toeicValue, setToeicValue] = React.useState<vocabulary.TOEICLevel | 'all' | undefined>(
    () => vocabulary.getCurrentLevel(),
  );
  const [reading, setReading] = React.useState<ReadingSettings>(DEFAULT_READING_SETTINGS);
  const [hydrated, setHydrated] = React.useState(false);
  const [sampleSheetOpen, setSampleSheetOpen] = React.useState(false);

  React.useEffect(() => {
    let cancelled = false;
    void (async () => {
      await vocabulary.hydrate();
      const r = await loadReadingSettings(storage);
      if (!cancelled) {
        setToeicValue(vocabulary.getCurrentLevel());
        setReading(r);
        setHydrated(true);
        setTick((t) => t + 1);
      }
    })();
    const id = setInterval(() => {
      const v = vocabulary.getCurrentLevel();
      setToeicValue((prev) => (prev === v ? prev : v));
    }, 600);
    return () => {
      cancelled = true;
      clearInterval(id);
    };
  }, [storage]);

  const persist = (next: ReadingSettings): void => {
    setReading(next);
    if (hydrated) {
      void saveReadingSettings(storage, next);
    }
  };

  const updateMetronome = (patch: Partial<MetronomeSettings>): void => {
    persist({
      ...reading,
      metronome: { ...reading.metronome, ...patch },
    });
  };

  const trainingSettings = getTrainingSettings(reading);
  const updateTraining = (patch: Partial<TrainingMethodSettings>): void => {
    persist(patchTrainingSettings(reading, patch));
  };

  const sampleId = reading.sampleId ?? DEFAULT_SAMPLE_ID;
  const sample = SAMPLE_TEXTS.find((t) => t.id === sampleId) ?? SAMPLE_TEXTS[0]!;

  return (
    <SafeAreaContainer edges={['top', 'left', 'right']} testID="settings-root">
      <AppHeader title="設定" />
      <ScrollView contentContainerStyle={[styles.scroll, { paddingBottom: theme.spacing['3xl'] }]}>
        {/* 表示セクション */}
        <SectionHeader title="表示" />

        <View
          style={{
            backgroundColor: theme.colors.surface.primary,
            paddingHorizontal: theme.spacing.lg,
            paddingVertical: theme.spacing.lg,
            borderTopWidth: StyleSheet.hairlineWidth,
            borderBottomWidth: StyleSheet.hairlineWidth,
            borderColor: theme.colors.border.subtle,
          }}
          testID="theme-row"
        >
          <View style={styles.labelRow}>
            <Text
              style={{
                color: theme.colors.fg.primary,
                fontSize: theme.typography.body.size,
                lineHeight: theme.typography.body.lineHeight,
                fontWeight: '500',
              }}
            >
              テーマ
            </Text>
            <Text
              testID="theme-current-value"
              style={{
                color: theme.colors.fg.muted,
                fontSize: theme.typography.caption.size,
                lineHeight: theme.typography.caption.lineHeight,
              }}
            >
              {preferenceLabel(preference)}
            </Text>
          </View>
          <View style={{ marginTop: theme.spacing.sm }}>
            <SegmentedControl
              testID="theme-segmented"
              options={THEME_OPTIONS.map((o) => ({
                value: o.value,
                label: o.label,
                accessibilityLabel: o.label,
                accessibilityHint: o.hint,
              }))}
              value={preference}
              onChange={(v) => setPreference(v as ThemePreference)}
            />
          </View>
        </View>

        <ListItem
          title="フォントサイズ"
          subtitle={fontSizeLabel(reading.fontSize)}
          rightSlot={<Chevron />}
          onPress={() => router.push('/settings/font-size' as never)}
          accessibilityHint="フォントサイズ選択画面へ"
          testID="row-font-size"
        />

        {/* 速読セクション（v1.3：編集可能） */}
        <SectionHeader title="速読（共通設定）" />

        <View
          style={[
            styles.card,
            {
              backgroundColor: theme.colors.surface.primary,
              borderColor: theme.colors.border.subtle,
              padding: theme.spacing.lg,
            },
          ]}
          testID="settings-cpm-card"
        >
          <Text
            style={{
              color: theme.colors.fg.primary,
              fontSize: theme.typography.body.size,
              lineHeight: theme.typography.body.lineHeight,
              fontWeight: '500',
              marginBottom: theme.spacing.sm,
            }}
          >
            速度（CPM）
          </Text>
          <Stepper
            value={reading.cpm}
            min={150}
            max={900}
            step={50}
            format={(v) => `${v} CPM`}
            unitLabel="CPM"
            onChange={(v) => persist({ ...reading, cpm: clampCpm(v) })}
            testID="settings-cpm-stepper"
          />
          <Text
            style={{
              color: theme.colors.fg.muted,
              fontSize: theme.typography.caption.size,
              lineHeight: theme.typography.caption.lineHeight,
              marginTop: theme.spacing.xs,
            }}
          >
            150〜900 CPM / 50 刻み（全速読訓練に共通）
          </Text>
        </View>

        {/* メトロノーム */}
        <View
          style={[
            styles.card,
            {
              backgroundColor: theme.colors.surface.primary,
              borderColor: theme.colors.border.subtle,
              padding: theme.spacing.lg,
              marginTop: theme.spacing.md,
            },
          ]}
          testID="settings-metronome-card"
        >
          <View style={styles.labelRow}>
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
              testID="settings-metronome-toggle"
              value={reading.metronome.enabled}
              onChange={(next) => updateMetronome({ enabled: next })}
              accessibilityLabel={`メトロノーム ${reading.metronome.enabled ? 'ON' : 'OFF'}`}
            />
          </View>
          {reading.metronome.enabled ? (
            <View style={{ marginTop: theme.spacing.lg }} testID="settings-metronome-details">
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
                value={reading.metronome.bpm}
                min={MIN_BPM}
                max={MAX_BPM}
                step={10}
                format={(v) => `${v} BPM`}
                unitLabel="BPM"
                onChange={(v) => updateMetronome({ bpm: clampBpm(v) })}
                testID="settings-bpm-stepper"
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
                testID="settings-volume-segmented"
                options={VOLUME_OPTIONS.map((o) => ({
                  value: o.value,
                  label: o.label,
                  accessibilityLabel: `音量 ${o.label}`,
                }))}
                value={reading.metronome.volume}
                onChange={(v) => updateMetronome({ volume: v as MetronomeVolume })}
              />
            </View>
          ) : null}
        </View>

        {/* サンプル文（共通） */}
        <View
          style={[
            styles.card,
            {
              backgroundColor: theme.colors.surface.primary,
              borderColor: theme.colors.border.subtle,
              padding: theme.spacing.lg,
              marginTop: theme.spacing.md,
            },
          ]}
          testID="settings-sample-card"
        >
          <Text
            style={{
              color: theme.colors.fg.primary,
              fontSize: theme.typography.body.size,
              lineHeight: theme.typography.body.lineHeight,
              fontWeight: '500',
              marginBottom: theme.spacing.sm,
            }}
          >
            サンプル文
          </Text>
          <Pressable
            accessibilityRole="button"
            accessibilityHint="一覧から作品を選び直す"
            testID="settings-sample-pick"
            onPress={() => setSampleSheetOpen(true)}
            style={({ pressed }) => [
              {
                paddingVertical: theme.spacing.sm,
                paddingHorizontal: theme.spacing.md,
                borderRadius: theme.radius.md,
                borderWidth: StyleSheet.hairlineWidth,
                borderColor: theme.colors.border.default,
                backgroundColor: pressed
                  ? theme.colors.bg.secondary
                  : 'transparent',
              },
            ]}
          >
            <Text
              testID="settings-sample-current"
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
              {sample.scope}
            </Text>
          </Pressable>
        </View>

        {/* 訓練固有設定（v1.3：手法を 1 つ試すと同じ順） */}
        <SectionHeader title="訓練固有設定" />

        {/* RSVP（共通設定のみ） */}
        <TrainingMethodCard title="RSVP" testID="settings-training-rsvp">
          <NoSettingsLabel />
        </TrainingMethodCard>

        {/* チャンク読み */}
        <TrainingMethodCard
          title="チャンク読み"
          description="1 チャンクの文節数"
          testID="settings-training-chunk"
        >
          <SegmentedControl
            testID="settings-chunk-size"
            value={String(trainingSettings.chunkSize ?? 3)}
            options={[2, 3, 4, 5].map((n) => ({
              value: String(n),
              label: `${n}`,
              accessibilityLabel: `${n} 文節`,
            }))}
            onChange={(v) =>
              updateTraining({ chunkSize: Number(v) as 2 | 3 | 4 | 5 })
            }
          />
        </TrainingMethodCard>

        {/* 眼筋トレ */}
        <TrainingMethodCard
          title="眼筋トレ"
          description="パターン / セット数"
          testID="settings-training-eye"
        >
          <SegmentedControl
            testID="settings-eye-pattern"
            value={trainingSettings.eyePattern ?? 'vertical'}
            options={[
              { value: 'vertical', label: '縦' },
              { value: 'horizontal', label: '横' },
              { value: 'diagonal', label: '斜め' },
              { value: 'circular', label: '円' },
            ]}
            onChange={(v) =>
              updateTraining({
                eyePattern: v as 'vertical' | 'horizontal' | 'diagonal' | 'circular',
              })
            }
          />
          <View style={{ height: theme.spacing.md }} />
          <SegmentedControl
            testID="settings-eye-sets"
            value={String(trainingSettings.eyeSets ?? 1)}
            options={[1, 2, 3].map((n) => ({
              value: String(n),
              label: `${n} セット`,
              accessibilityLabel: `${n} セット`,
            }))}
            onChange={(v) => updateTraining({ eyeSets: Number(v) })}
          />
        </TrainingMethodCard>

        {/* タキストスコープ */}
        <TrainingMethodCard
          title="タキストスコープ"
          description="モード / 表示時間 / 出題数"
          testID="settings-training-tachist"
        >
          <SegmentedControl
            testID="settings-tachist-mode"
            value={trainingSettings.tachistMode ?? 'ja'}
            options={[
              { value: 'ja', label: '日本語' },
              { value: 'en', label: '英単語' },
            ]}
            onChange={(v) =>
              updateTraining({ tachistMode: v as 'en' | 'ja' })
            }
          />
          <View style={{ height: theme.spacing.md }} />
          <SegmentedControl
            testID="settings-tachist-flash"
            value={String(trainingSettings.tachistFlashMs ?? 200)}
            options={[100, 200, 300, 500].map((n) => ({
              value: String(n),
              label: `${n}ms`,
              accessibilityLabel: `${n} ミリ秒`,
            }))}
            onChange={(v) =>
              updateTraining({
                tachistFlashMs: Number(v) as 100 | 200 | 300 | 500,
              })
            }
          />
        </TrainingMethodCard>

        {/* メタガイディング */}
        <TrainingMethodCard
          title="メタガイディング"
          description="ハイライト幅"
          testID="settings-training-meta"
        >
          <SegmentedControl
            testID="settings-meta-width"
            value={String(trainingSettings.metaWidthLines ?? 2)}
            options={[1, 2, 3].map((n) => ({
              value: String(n),
              label: `${n} 行`,
              accessibilityLabel: `${n} 行`,
            }))}
            onChange={(v) =>
              updateTraining({ metaWidthLines: Number(v) as 1 | 2 | 3 })
            }
          />
        </TrainingMethodCard>

        {/* 視幅拡大 */}
        <TrainingMethodCard
          title="視幅拡大"
          description="視幅レベル"
          testID="settings-training-peripheral"
        >
          <SegmentedControl
            testID="settings-peripheral-span"
            value={String(trainingSettings.peripheralSpan ?? 3)}
            options={[2, 3, 4, 5].map((n) => ({
              value: String(n),
              label: `${n}`,
              accessibilityLabel: `${n} 段階`,
            }))}
            onChange={(v) =>
              updateTraining({
                peripheralSpan: Number(v) as 2 | 3 | 4 | 5,
              })
            }
          />
        </TrainingMethodCard>

        {/* Z 字読み */}
        <TrainingMethodCard
          title="Z 字読み"
          description="固定点数"
          testID="settings-training-z"
        >
          <SegmentedControl
            testID="settings-z-pin-count"
            value={String(trainingSettings.zPinCount ?? 3)}
            options={[2, 3].map((n) => ({
              value: String(n),
              label: `${n} 点`,
              accessibilityLabel: `${n} 点`,
            }))}
            onChange={(v) =>
              updateTraining({ zPinCount: Number(v) as 2 | 3 })
            }
          />
        </TrainingMethodCard>

        {/* 視点追従 */}
        <TrainingMethodCard
          title="視点追従"
          description="周回数 / ターゲット / 速度"
          testID="settings-training-trace"
        >
          <SegmentedControl
            testID="settings-trace-laps"
            value={String(trainingSettings.traceLaps ?? 1)}
            options={[1, 2, 3].map((n) => ({
              value: String(n),
              label: `${n} 周`,
              accessibilityLabel: `${n} 周`,
            }))}
            onChange={(v) =>
              updateTraining({ traceLaps: Number(v) as 1 | 2 | 3 })
            }
          />
          <View style={{ height: theme.spacing.md }} />
          <SegmentedControl
            testID="settings-trace-target"
            value={trainingSettings.traceTargetMode ?? 'mark'}
            options={[
              { value: 'mark', label: 'マーク' },
              { value: 'word', label: '英単語' },
              { value: 'idiom', label: '英熟語' },
            ]}
            onChange={(v) =>
              updateTraining({
                traceTargetMode: v as 'mark' | 'word' | 'idiom',
              })
            }
          />
          <View style={{ height: theme.spacing.md }} />
          <Text
            style={{
              color: theme.colors.fg.secondary,
              fontSize: theme.typography.caption.size,
              lineHeight: theme.typography.caption.lineHeight,
              marginBottom: theme.spacing.xs,
            }}
          >
            速度倍率
          </Text>
          <Slider
            testID="settings-trace-speed"
            accessibilityLabel="視点追従の速度倍率"
            value={trainingSettings.traceSpeedScale ?? 2}
            min={1}
            max={10}
            step={0.5}
            format={(v) => `${v}×`}
            onChange={(v) => updateTraining({ traceSpeedScale: v })}
          />
        </TrainingMethodCard>

        {/* 学習セクション（v1.3：個別設定の下に） */}
        <SectionHeader title="学習" />
        <ListItem
          title="TOEIC レベル"
          subtitle={toeicLabel(toeicValue)}
          rightSlot={<Chevron />}
          onPress={() => router.push('/settings/toeic-level' as never)}
          accessibilityHint="TOEIC レベル選択画面へ"
          testID="row-toeic"
        />

        {/* 機能 11：レビュー自動消去 */}
        <View
          style={{
            backgroundColor: theme.colors.surface.primary,
            paddingHorizontal: theme.spacing.lg,
            paddingVertical: theme.spacing.md,
            borderTopWidth: StyleSheet.hairlineWidth,
            borderBottomWidth: StyleSheet.hairlineWidth,
            borderColor: theme.colors.border.subtle,
          }}
          testID="row-review-autodismiss"
        >
          <View style={styles.labelRow}>
            <View style={{ flex: 1, paddingRight: theme.spacing.md }}>
              <Text
                style={{
                  color: theme.colors.fg.primary,
                  fontSize: theme.typography.body.size,
                  lineHeight: theme.typography.body.lineHeight,
                  fontWeight: '500',
                }}
              >
                レビュー自動消去
              </Text>
              <Text
                style={{
                  color: theme.colors.fg.muted,
                  fontSize: theme.typography.caption.size,
                  lineHeight: theme.typography.caption.lineHeight,
                  marginTop: 2,
                }}
              >
                10 秒操作なしで自動スキップ
              </Text>
            </View>
            <ToggleSwitch
              testID="review-autodismiss-toggle"
              accessibilityLabel="レビュー自動消去"
              accessibilityHint="10 秒間操作がなければレビュー画面を自動的にスキップします"
              value={reading.reviewAutoDismiss}
              onChange={(next) => persist({ ...reading, reviewAutoDismiss: next })}
            />
          </View>
        </View>

        {/* データセクション（v1.3：個別設定の下に） */}
        <SectionHeader title="データ" />
        <ListItem
          title="データ管理"
          subtitle="エクスポート / インポート"
          rightSlot={<Chevron />}
          onPress={() => router.push('/settings/data' as never)}
          accessibilityHint="JSON 形式でバックアップ・復元"
          testID="row-data"
        />

        {/* 開発者向け */}
        {__DEV__ ? (
          <>
            <SectionHeader title="開発者向け（v1.x で削除）" />
            <ListItem
              title="[Dev] Vocab Debug"
              subtitle="vocabulary モジュールの API を直接叩く"
              rightSlot={<Chevron />}
              onPress={() => router.push('/dev/vocab-debug' as never)}
              testID="row-vocab-debug"
            />
          </>
        ) : null}

        {/* アプリ情報 */}
        <SectionHeader title="アプリ情報" />
        <ListItem
          title="バージョン"
          subtitle={Constants.expoConfig?.version ?? '1.0.0'}
          testID="row-version"
        />
        <ListItem
          title="辞書ライセンス"
          subtitle={`${vocabulary.getDictionaryMeta().license} / ${vocabulary.getDictionaryMeta().totalWords} 語`}
          testID="row-dict-license"
          accessibilityHint="同梱辞書のライセンス情報"
        />
        <ListItem
          title="アプリ情報"
          subtitle="出典・ライセンス・プライバシー"
          rightSlot={<Chevron />}
          divider={false}
          onPress={() => router.push('/settings/about' as never)}
          accessibilityHint="アプリ情報画面へ"
          testID="row-about"
        />
      </ScrollView>

      <SampleSheet
        visible={sampleSheetOpen}
        onClose={() => setSampleSheetOpen(false)}
        selectedId={sampleId}
        onSelect={(id) => {
          persist({ ...reading, sampleId: id });
          setSampleSheetOpen(false);
        }}
      />
    </SafeAreaContainer>
  );
}

function NoSettingsLabel(): React.ReactElement {
  const { theme } = useTheme();
  return (
    <Text
      style={{
        color: theme.colors.fg.muted,
        fontSize: theme.typography.caption.size,
        lineHeight: theme.typography.caption.lineHeight,
        fontStyle: 'italic',
      }}
    >
      設定なし
    </Text>
  );
}

interface TrainingMethodCardProps {
  title: string;
  description?: string;
  testID?: string;
  children: React.ReactNode;
}

function TrainingMethodCard(props: TrainingMethodCardProps): React.ReactElement {
  const { title, description, testID, children } = props;
  const { theme } = useTheme();
  return (
    <Card style={{ marginHorizontal: theme.spacing.lg, marginTop: theme.spacing.sm }} testID={testID}>
      <Text
        style={{
          color: theme.colors.fg.primary,
          fontSize: theme.typography.body.size,
          lineHeight: theme.typography.body.lineHeight,
          fontWeight: '600',
        }}
      >
        {title}
      </Text>
      {description ? (
        <Text
          style={{
            color: theme.colors.fg.muted,
            fontSize: theme.typography.caption.size,
            lineHeight: theme.typography.caption.lineHeight,
            marginTop: 2,
          }}
        >
          {description}
        </Text>
      ) : null}
      <View style={{ marginTop: theme.spacing.md }}>{children}</View>
    </Card>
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
          testID="settings-sample-sheet"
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
          {SAMPLE_TEXTS.map((s: SampleText) => (
            <Pressable
              key={s.id}
              accessibilityRole="radio"
              accessibilityState={{ selected: s.id === selectedId }}
              accessibilityLabel={`${s.title}、${s.author}`}
              onPress={() => onSelect(s.id)}
              testID={`settings-sample-row-${s.id}`}
              style={({ pressed }) => [
                styles.sampleRow,
                {
                  paddingVertical: theme.spacing.md,
                  paddingHorizontal: theme.spacing.sm,
                  borderRadius: theme.radius.md,
                  backgroundColor: pressed
                    ? theme.colors.bg.secondary
                    : 'transparent',
                },
              ]}
            >
              <View
                style={[
                  styles.radioInner,
                  {
                    borderColor:
                      s.id === selectedId
                        ? theme.colors.accent.primary
                        : theme.colors.border.default,
                  },
                ]}
              >
                {s.id === selectedId ? (
                  <View
                    style={[
                      styles.radioDot,
                      { backgroundColor: theme.colors.accent.primary },
                    ]}
                  />
                ) : null}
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
                  {s.title}（{s.author}）
                </Text>
                <Text
                  style={{
                    color: theme.colors.fg.muted,
                    fontSize: theme.typography.caption.size,
                    lineHeight: theme.typography.caption.lineHeight,
                    marginTop: 2,
                  }}
                >
                  {s.scope}・{s.body.length.toLocaleString('en-US')} 文字
                </Text>
              </View>
            </Pressable>
          ))}
          <View style={{ height: theme.spacing.lg }} />
          <Button label="完了" variant="secondary" size="md" fullWidth onPress={onClose} />
        </View>
      </Pressable>
    </Modal>
  );
}

function Chevron(): React.ReactElement {
  const { theme } = useTheme();
  return (
    <Text
      aria-hidden
      style={{
        color: theme.colors.fg.muted,
        fontSize: 20,
        lineHeight: 20,
      }}
    >
      ›
    </Text>
  );
}

const styles = StyleSheet.create({
  scroll: {
    flexGrow: 1,
  },
  labelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  card: {
    marginHorizontal: 16,
    borderRadius: 12,
    borderWidth: StyleSheet.hairlineWidth,
  },
  backdrop: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  sheet: {
    width: '100%',
  },
  sampleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  radioInner: {
    width: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  radioDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
  },
});
