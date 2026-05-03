import Constants from 'expo-constants';
import { router } from 'expo-router';
import React from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';

import {
  AppHeader,
  ListItem,
  SafeAreaContainer,
  SegmentedControl,
  ToggleSwitch,
} from '@/components';
import {
  DEFAULT_READING_SETTINGS,
  loadReadingSettings,
  saveReadingSettings,
  type ReadingSettings,
  type FontSize,
} from '@/modules/reading/settings';
import * as vocabulary from '@/modules/vocabulary';
import { getDefaultStorageAdapter } from '@/platform/storage';
import { useTheme, type ThemePreference } from '@/theme';

/**
 * 設定タブ — screens.md 1.4 / 1.5 / 2.4
 *
 * Sprint 1：機能 17 ダーク/ライト切替
 * Sprint 2：機能 10 TOEIC レベル選択（リンクと現在値表示）+ Vocab Debug 入口（DEV のみ）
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

  // TOEIC レベルは外部のモジュール状態。画面に戻ってきた時 / 起動直後の hydrate
  // 完了時に再描画したいので、マウント時に hydrate を再実行する。
  // 本来は useFocusEffect + イベント emitter が望ましいが、Sprint 2 ではここまで簡素にする。
  const [, setTick] = React.useState(0);
  const [toeicValue, setToeicValue] = React.useState<vocabulary.TOEICLevel | 'all' | undefined>(
    () => vocabulary.getCurrentLevel(),
  );
  // 速読設定（Sprint 3）
  const [reading, setReading] = React.useState<ReadingSettings>(DEFAULT_READING_SETTINGS);

  React.useEffect(() => {
    let cancelled = false;
    void (async () => {
      await vocabulary.hydrate();
      const r = await loadReadingSettings(storage);
      if (!cancelled) {
        setToeicValue(vocabulary.getCurrentLevel());
        setReading(r);
        setTick((t) => t + 1);
      }
    })();
    // 画面を離れて戻ってきた時のために 400ms ポーリングも併用
    const id = setInterval(() => {
      const v = vocabulary.getCurrentLevel();
      setToeicValue((prev) => (prev === v ? prev : v));
      void (async () => {
        const r = await loadReadingSettings(storage);
        setReading((prev) =>
          prev.cpm === r.cpm && prev.fontSize === r.fontSize ? prev : r,
        );
      })();
    }, 600);
    return () => {
      cancelled = true;
      clearInterval(id);
    };
  }, [storage]);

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

        {/* 速読セクション */}
        <SectionHeader title="速読" />
        <ListItem
          title="速度（CPM）"
          subtitle={`${reading.cpm} CPM`}
          accessibilityHint="訓練画面でも変更できます"
          testID="row-cpm"
        />
        <ListItem
          title="メトロノーム"
          subtitle={
            reading.metronome.enabled
              ? `ON ・ ${reading.metronome.bpm} BPM`
              : 'OFF'
          }
          accessibilityHint="訓練画面で ON / OFF できます"
          testID="row-metronome"
        />

        {/* 学習セクション */}
        <SectionHeader title="学習" />
        <ListItem
          title="TOEIC レベル"
          subtitle={toeicLabel(toeicValue)}
          rightSlot={<Chevron />}
          onPress={() => router.push('/settings/toeic-level' as never)}
          accessibilityHint="TOEIC レベル選択画面へ"
          testID="row-toeic"
        />

        {/* 機能 11：レビュー自動消去（screens.md 5.6） */}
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
              onChange={(next) => {
                const updated: ReadingSettings = { ...reading, reviewAutoDismiss: next };
                setReading(updated);
                void saveReadingSettings(storage, updated);
              }}
            />
          </View>
        </View>

        {/* データセクション */}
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
    </SafeAreaContainer>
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
});
