import { router } from 'expo-router';
import React from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';

import { AppHeader, Button, SafeAreaContainer } from '@/components';
import * as vocabulary from '@/modules/vocabulary';
import { useTheme } from '@/theme';

/**
 * Vocab Debug 画面（screens.md 2.3、開発用）。
 *
 * vocabulary モジュールの Public API を画面から叩いて動作確認する。
 * 本番ビルドでは設定画面のリンクを `__DEV__` で隠す（v1.x では削除予定）。
 */

export default function VocabDebugScreen(): React.ReactElement {
  const { theme } = useTheme();
  const meta = React.useMemo(() => vocabulary.getDictionaryMeta(), []);
  const [currentWord, setCurrentWord] = React.useState<vocabulary.Word | null>(
    null,
  );
  const [progressJson, setProgressJson] = React.useState<string>('');
  const [exported, setExported] = React.useState<string>('');
  const [importStatus, setImportStatus] = React.useState<string>('');
  const [available, setAvailable] = React.useState<number>(
    vocabulary.countAvailableWords(),
  );
  const level = vocabulary.getCurrentLevel() ?? 'all';

  const refreshAvailable = React.useCallback(() => {
    setAvailable(vocabulary.countAvailableWords());
  }, []);

  const onNext = React.useCallback(() => {
    try {
      const w = vocabulary.getNextWord();
      setCurrentWord(w);
    } catch (e) {
      setCurrentWord(null);
      setImportStatus(`getNextWord failed: ${(e as Error).message}`);
    }
  }, []);

  const onRecord = React.useCallback(
    (resp: vocabulary.ResponseValue) => {
      if (!currentWord) return;
      vocabulary.recordResponse(currentWord.id, resp);
      // 進捗表示を更新
      setProgressJson(JSON.stringify(vocabulary.getProgress(), null, 2));
    },
    [currentWord],
  );

  const onShowProgress = React.useCallback(() => {
    setProgressJson(JSON.stringify(vocabulary.getProgress(), null, 2));
  }, []);

  const onExport = React.useCallback(() => {
    setExported(vocabulary.exportProgress());
  }, []);

  const onImport = React.useCallback(() => {
    if (!exported) {
      setImportStatus('export を先に実行してください');
      return;
    }
    const r = vocabulary.importProgress(exported);
    setImportStatus(r.ok ? 'import OK' : `import 失敗: ${r.error}`);
  }, [exported]);

  return (
    <SafeAreaContainer
      edges={['top', 'left', 'right', 'bottom']}
      testID="vocab-debug-root"
    >
      <AppHeader title="Vocab Debug" onBack={() => router.back()} />
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={[
          styles.content,
          { padding: theme.spacing.lg, paddingBottom: theme.spacing['3xl'] },
        ]}
      >
        <Section title="辞書メタ">
          <KeyVal label="バージョン" value={meta.version} />
          <KeyVal label="ライセンス" value={meta.license} />
          <KeyVal label="総語数" value={String(meta.totalWords)} />
          <KeyVal
            label="現在のレベル"
            value={String(level)}
            testID="debug-level"
          />
          <KeyVal
            label="絞込み後の候補"
            value={String(available)}
            testID="debug-available"
          />
          <View style={{ height: theme.spacing.sm }} />
          <Button
            label="絞込み数を再計算"
            variant="ghost"
            size="sm"
            onPress={refreshAvailable}
            testID="debug-refresh-available"
          />
        </Section>

        <Section title="getNextWord">
          <Button
            label="次の単語"
            variant="primary"
            size="md"
            onPress={onNext}
            testID="debug-next-word"
          />
          {currentWord ? (
            <View style={{ marginTop: theme.spacing.md }}>
              <Text
                style={{
                  color: theme.colors.fg.primary,
                  fontSize: theme.typography.h2.size,
                  lineHeight: theme.typography.h2.lineHeight,
                  fontWeight: '700',
                }}
                testID="debug-word-en"
              >
                {currentWord.en}
              </Text>
              <Text
                style={{
                  color: theme.colors.fg.secondary,
                  fontSize: theme.typography.body.size,
                  lineHeight: theme.typography.body.lineHeight,
                }}
              >
                {currentWord.partOfSpeech} / {currentWord.ja}
              </Text>
              <Text
                style={{
                  color: theme.colors.fg.muted,
                  fontSize: theme.typography.caption.size,
                  lineHeight: theme.typography.caption.lineHeight,
                }}
              >
                level: {currentWord.toeicLevel}
              </Text>
              <View
                style={{
                  flexDirection: 'row',
                  marginTop: theme.spacing.sm,
                  gap: theme.spacing.sm,
                  flexWrap: 'wrap',
                }}
              >
                <Button
                  label="known"
                  variant="success"
                  size="sm"
                  onPress={() => onRecord('known')}
                  testID="debug-record-known"
                />
                <Button
                  label="unknown"
                  variant="danger"
                  size="sm"
                  onPress={() => onRecord('unknown')}
                  testID="debug-record-unknown"
                />
                <Button
                  label="unseen"
                  variant="ghost"
                  size="sm"
                  onPress={() => onRecord('unseen')}
                  testID="debug-record-unseen"
                />
              </View>
            </View>
          ) : null}
        </Section>

        <Section title="getProgress">
          <Button
            label="getProgress を実行"
            variant="secondary"
            size="md"
            onPress={onShowProgress}
            testID="debug-show-progress"
          />
          {progressJson ? (
            <CodeBlock value={progressJson} testID="debug-progress-json" />
          ) : null}
        </Section>

        <Section title="export / import">
          <View style={{ flexDirection: 'row', gap: theme.spacing.sm }}>
            <Button
              label="exportProgress"
              variant="secondary"
              size="md"
              onPress={onExport}
              testID="debug-export"
            />
            <Button
              label="importProgress"
              variant="secondary"
              size="md"
              onPress={onImport}
              testID="debug-import"
            />
          </View>
          {exported ? (
            <CodeBlock
              value={
                exported.length > 600
                  ? exported.slice(0, 600) + '\n...'
                  : exported
              }
              testID="debug-exported-json"
            />
          ) : null}
          {importStatus ? (
            <Text
              style={{
                color: theme.colors.fg.secondary,
                marginTop: theme.spacing.sm,
              }}
              testID="debug-import-status"
            >
              {importStatus}
            </Text>
          ) : null}
        </Section>
      </ScrollView>
    </SafeAreaContainer>
  );
}

function Section({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}): React.ReactElement {
  const { theme } = useTheme();
  return (
    <View
      style={{
        marginTop: theme.spacing.lg,
        padding: theme.spacing.lg,
        backgroundColor: theme.colors.surface.primary,
        borderRadius: theme.radius.md,
        borderWidth: StyleSheet.hairlineWidth,
        borderColor: theme.colors.border.subtle,
      }}
    >
      <Text
        accessibilityRole="header"
        style={{
          color: theme.colors.fg.primary,
          fontSize: theme.typography.h3.size,
          lineHeight: theme.typography.h3.lineHeight,
          fontWeight: '700',
          marginBottom: theme.spacing.sm,
        }}
      >
        {title}
      </Text>
      {children}
    </View>
  );
}

function KeyVal({
  label,
  value,
  testID,
}: {
  label: string;
  value: string;
  testID?: string;
}): React.ReactElement {
  const { theme } = useTheme();
  return (
    <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
      <Text
        style={{
          color: theme.colors.fg.secondary,
          fontSize: theme.typography.caption.size,
        }}
      >
        {label}
      </Text>
      <Text
        testID={testID}
        style={{
          color: theme.colors.fg.primary,
          fontSize: theme.typography.caption.size,
          fontWeight: '600',
        }}
      >
        {value}
      </Text>
    </View>
  );
}

function CodeBlock({
  value,
  testID,
}: {
  value: string;
  testID?: string;
}): React.ReactElement {
  const { theme } = useTheme();
  return (
    <View
      style={{
        marginTop: theme.spacing.sm,
        padding: theme.spacing.sm,
        backgroundColor: theme.colors.bg.secondary,
        borderRadius: theme.radius.sm,
      }}
    >
      <Text
        testID={testID}
        style={{
          color: theme.colors.fg.primary,
          fontFamily: 'monospace' as const,
          fontSize: 12,
        }}
      >
        {value}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  scroll: { flex: 1 },
  content: { flexGrow: 1 },
});
