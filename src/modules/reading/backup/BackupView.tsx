/**
 * BackupView — データ管理画面（screens.md 7.7〜7.10 / 機能 16）
 *
 * - エクスポート：BackupAdapter 経由で JSON ダウンロード
 * - インポート：ファイル選択 → 確認モーダル → 上書き or マージ → 反映
 * - バージョン不一致警告
 * - 不正 JSON エラー
 *
 * 純粋関数の merge/schema を使い、副作用は最小限のコールバック経由で外に出す。
 */

import React, { useMemo, useState } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { AppHeader, Button, SafeAreaContainer } from '@/components';
import { useTheme } from '@/theme';

import { mergeSessions, mergeVocabulary, type MergeStrategy } from './merge';
import {
  BACKUP_VERSION,
  buildBackupFilename,
  inspectVersion,
  isBackupShape,
  migrateBackupToCurrent,
  summarizeBackup,
  type BackupSummary,
  type BackupV1,
} from './schema';

import type { BackupAdapter } from '@/platform/backup';
import { getDefaultStorageAdapter } from '@/platform/storage';
import {
  loadSessions,
  saveSessions,
} from '@/modules/reading/sessions';
import * as vocabulary from '@/modules/vocabulary';
import {
  DEFAULT_READING_SETTINGS,
  loadReadingSettings,
  saveReadingSettings,
  type ReadingSettings,
} from '@/modules/reading/settings';

export interface BackupViewProps {
  /** プラットフォーム別 BackupAdapter（DI 可能、テストでモック注入）。 */
  adapter: BackupAdapter;
  onBack?: () => void;
  testID?: string;
}

type ToastKind = 'success' | 'error' | null;

interface ToastState {
  kind: ToastKind;
  message: string;
}

interface ImportPreview {
  raw: BackupV1;
  summary: BackupSummary;
  versionMatch: boolean;
  fileVersion: string | null;
}

interface ImportError {
  title: string;
  detail: string;
}

export function BackupView(props: BackupViewProps): React.ReactElement {
  const { adapter, onBack, testID } = props;
  const { theme } = useTheme();
  const storage = useMemo(() => getDefaultStorageAdapter(), []);

  const [toast, setToast] = useState<ToastState>({ kind: null, message: '' });
  const [busy, setBusy] = useState(false);
  const [preview, setPreview] = useState<ImportPreview | null>(null);
  const [importError, setImportError] = useState<ImportError | null>(null);
  const [strategy, setStrategy] = useState<MergeStrategy>('overwrite');
  const [versionWarning, setVersionWarning] = useState<ImportPreview | null>(null);
  const toastTimerRef = React.useRef<ReturnType<typeof setTimeout> | null>(null);

  React.useEffect(() => {
    return () => {
      if (toastTimerRef.current) {
        clearTimeout(toastTimerRef.current);
        toastTimerRef.current = null;
      }
    };
  }, []);

  const showToast = (kind: NonNullable<ToastKind>, message: string): void => {
    setToast({ kind, message });
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    toastTimerRef.current = setTimeout(() => {
      setToast({ kind: null, message: '' });
      toastTimerRef.current = null;
    }, 3000);
  };

  const handleExport = async (): Promise<void> => {
    if (busy) return;
    setBusy(true);
    try {
      // vocabulary 状態
      await vocabulary.hydrate();
      const vocabJson = JSON.parse(vocabulary.exportProgress()) as {
        userWords: {
          id: string;
          en: string;
          ja: string;
          partOfSpeech: string;
          /** v1.1: kind フィールド（既存ユーザー語は word でマイグレーション）。 */
          kind?: 'word' | 'idiom';
          toeicLevel: '<=500' | '500-700' | '700-900' | '900+';
          source: 'preset' | 'user';
        }[];
        responses: {
          wordId: string;
          response: 'known' | 'unknown' | 'unseen';
          at: string;
          sessionId: string;
        }[];
        lastResponse: Record<string, 'known' | 'unknown' | 'unseen'>;
        encounteredIds: string[];
      };

      // settings + sessions
      const reading = await loadReadingSettings(storage);
      const sessions = await loadSessions(storage);
      const toeic = vocabulary.getCurrentLevel();

      const backup: BackupV1 = {
        version: BACKUP_VERSION,
        exportedAt: new Date().toISOString(),
        settings: {
          ...(toeic ? { toeicLevel: toeic } : {}),
          cpm: reading.cpm,
          fontSize: reading.fontSize,
          metronome: reading.metronome,
          reviewAutoDismiss: reading.reviewAutoDismiss,
          // v1.1: 読了位置を含めて export
          readingPositions: reading.readingPositions,
        },
        vocabulary: {
          // v1.1: kind を補完してから export
          userWords: vocabJson.userWords.map((w) => ({ ...w, kind: w.kind ?? 'word' })),
          responses: vocabJson.responses,
          lastResponse: vocabJson.lastResponse,
          encounteredIds: vocabJson.encounteredIds,
        },
        sessions,
      };

      const filename = buildBackupFilename();
      const ok = await adapter.exportText(filename, JSON.stringify(backup, null, 2));
      if (ok) {
        showToast('success', `${filename} を保存しました`);
      } else {
        showToast('error', '保存に失敗しました');
      }
    } catch {
      showToast('error', '保存に失敗しました');
    } finally {
      setBusy(false);
    }
  };

  const handlePickFile = async (): Promise<void> => {
    if (busy) return;
    setBusy(true);
    try {
      const text = await adapter.pickAndReadText();
      if (text === null) {
        return; // キャンセル
      }
      let parsed: unknown;
      try {
        parsed = JSON.parse(text);
      } catch {
        setImportError({
          title: '読み込めません',
          detail: '選択したファイルは有効な RapidReading2 のバックアップではありません。',
        });
        return;
      }
      if (!isBackupShape(parsed)) {
        setImportError({
          title: '読み込めません',
          detail: 'ファイルの形式が正しくありません（必須フィールド不足）。',
        });
        return;
      }
      const v = inspectVersion(parsed);
      const ip: ImportPreview = {
        raw: parsed,
        summary: summarizeBackup(parsed),
        versionMatch: v.match,
        fileVersion: v.fileVersion,
      };
      if (!v.match) {
        setVersionWarning(ip);
      } else {
        setPreview(ip);
      }
    } finally {
      setBusy(false);
    }
  };

  const performImport = async (ip: ImportPreview): Promise<void> => {
    setBusy(true);
    try {
      // v1.0 形式を v1.1 形式へマイグレーション（kind / readingPositions の補完）
      const migrated = migrateBackupToCurrent(ip.raw);

      // vocabulary：既存と incoming を merge or overwrite
      await vocabulary.hydrate();
      const currentVocabRaw = JSON.parse(vocabulary.exportProgress()) as {
        userWords: BackupV1['vocabulary']['userWords'];
        responses: BackupV1['vocabulary']['responses'];
        lastResponse: Record<string, 'known' | 'unknown' | 'unseen'>;
        encounteredIds: string[];
      };
      const merged = mergeVocabulary(
        {
          userWords: currentVocabRaw.userWords.map((w) => ({
            ...w,
            kind: w.kind ?? 'word',
          })),
          responses: currentVocabRaw.responses,
          lastResponse: currentVocabRaw.lastResponse,
          encounteredIds: currentVocabRaw.encounteredIds,
        },
        {
          userWords: migrated.vocabulary.userWords.map((w) => ({
            ...w,
            kind: w.kind ?? 'word',
          })),
          responses: migrated.vocabulary.responses,
          lastResponse: migrated.vocabulary.lastResponse ?? {},
          encounteredIds: migrated.vocabulary.encounteredIds ?? [],
        },
        strategy,
      );
      // vocabulary.importProgress に渡せる形式（SerializedState は version: '1.0' 互換固定）
      const newSerialized = {
        version: '1.0' as const,
        exportedAt: new Date().toISOString(),
        userWords: merged.userWords,
        responses: merged.responses,
        lastResponse: merged.lastResponse,
        encounteredIds: merged.encounteredIds,
      };
      const importResult = vocabulary.importProgress(JSON.stringify(newSerialized));
      if (!importResult.ok) {
        showToast('error', `インポート失敗：${importResult.error ?? '不明エラー'}`);
        setPreview(null);
        return;
      }

      // sessions
      const currentSessions = await loadSessions(storage);
      const mergedSessions = mergeSessions(currentSessions, migrated.sessions, strategy);
      await saveSessions(storage, mergedSessions);

      // settings（v1.1: readingPositions も取り込み）
      const currentReading = await loadReadingSettings(storage);
      const incomingS = migrated.settings;
      const incomingPositions = incomingS.readingPositions ?? {};
      const mergedPositions =
        strategy === 'overwrite'
          ? { ...incomingPositions }
          : { ...currentReading.readingPositions, ...incomingPositions };
      const nextReading: ReadingSettings = {
        ...DEFAULT_READING_SETTINGS,
        ...currentReading,
        cpm: typeof incomingS.cpm === 'number' ? incomingS.cpm : currentReading.cpm,
        fontSize: incomingS.fontSize ?? currentReading.fontSize,
        metronome: incomingS.metronome ?? currentReading.metronome,
        reviewAutoDismiss:
          typeof incomingS.reviewAutoDismiss === 'boolean'
            ? incomingS.reviewAutoDismiss
            : currentReading.reviewAutoDismiss,
        readingPositions: mergedPositions,
      };
      await saveReadingSettings(storage, nextReading);
      if (incomingS.toeicLevel) {
        await vocabulary.setCurrentLevel(incomingS.toeicLevel);
      }

      showToast('success', 'インポート完了');
      setPreview(null);
      setVersionWarning(null);
    } catch {
      showToast('error', 'インポートに失敗しました');
    } finally {
      setBusy(false);
    }
  };

  return (
    <SafeAreaContainer testID={testID ?? 'backup-root'} edges={['top', 'left', 'right']}>
      <AppHeader title="データ管理" onBack={onBack} testID="backup-header" />
      <ScrollView
        contentContainerStyle={[
          { padding: theme.spacing.lg, paddingBottom: theme.spacing['3xl'] },
        ]}
      >
        {/* エクスポート */}
        <SectionHeader title="エクスポート" />
        <Text
          style={{
            color: theme.colors.fg.secondary,
            fontSize: theme.typography.body.size,
            lineHeight: theme.typography.body.lineHeight,
            marginBottom: theme.spacing.md,
          }}
        >
          あなたの設定・進捗・セッション履歴を JSON ファイルに保存します。
        </Text>
        <Button
          testID="backup-export-btn"
          label="エクスポート"
          variant="primary"
          size="lg"
          fullWidth
          disabled={busy || !adapter.isAvailable()}
          onPress={handleExport}
          accessibilityHint="現在のデータを JSON ファイルに保存"
        />
        {!adapter.isAvailable() ? (
          <Text
            testID="backup-unavailable-hint"
            style={{
              color: theme.colors.fg.muted,
              fontSize: theme.typography.caption.size,
              lineHeight: theme.typography.caption.lineHeight,
              marginTop: theme.spacing.sm,
            }}
          >
            このプラットフォームでは利用できません（Web 版でご利用ください）
          </Text>
        ) : null}

        <Divider />

        {/* インポート */}
        <SectionHeader title="インポート" />
        <Text
          style={{
            color: theme.colors.fg.secondary,
            fontSize: theme.typography.body.size,
            lineHeight: theme.typography.body.lineHeight,
            marginBottom: theme.spacing.md,
          }}
        >
          別端末でエクスポートした JSON から復元します。
        </Text>
        <Button
          testID="backup-import-btn"
          label="インポート"
          variant="secondary"
          size="lg"
          fullWidth
          disabled={busy || !adapter.isAvailable()}
          onPress={handlePickFile}
          accessibilityHint="JSON ファイルを選択して復元"
        />
      </ScrollView>

      {/* トースト */}
      {toast.kind ? (
        <View
          testID={`backup-toast-${toast.kind}`}
          accessibilityRole="alert"
          accessibilityLiveRegion="polite"
          style={[
            styles.toast,
            {
              backgroundColor:
                toast.kind === 'success'
                  ? theme.colors.success
                  : theme.colors.danger,
              bottom: theme.spacing.xl,
              left: theme.spacing.lg,
              right: theme.spacing.lg,
              padding: theme.spacing.md,
              borderRadius: theme.radius.md,
            },
          ]}
        >
          <Text
            style={{
              color: theme.colors.fg.inverse,
              fontSize: theme.typography.body.size,
              lineHeight: theme.typography.body.lineHeight,
              fontWeight: '600',
            }}
          >
            {toast.kind === 'success' ? '✓ ' : '✕ '}
            {toast.message}
          </Text>
        </View>
      ) : null}

      {/* インポート確認モーダル */}
      <ImportConfirmModal
        preview={preview}
        strategy={strategy}
        onChangeStrategy={setStrategy}
        onCancel={() => setPreview(null)}
        onConfirm={() => {
          if (preview) void performImport(preview);
        }}
      />

      {/* バージョン不一致警告 */}
      <VersionMismatchModal
        warning={versionWarning}
        onCancel={() => setVersionWarning(null)}
        onContinue={() => {
          if (versionWarning) {
            const ip = versionWarning;
            setVersionWarning(null);
            setPreview(ip);
          }
        }}
      />

      {/* 不正 JSON エラー */}
      <ImportErrorModal
        error={importError}
        onClose={() => setImportError(null)}
      />
    </SafeAreaContainer>
  );
}

function SectionHeader({ title }: { title: string }): React.ReactElement {
  const { theme } = useTheme();
  return (
    <Text
      accessibilityRole="header"
      style={{
        color: theme.colors.fg.primary,
        fontSize: theme.typography.h3.size,
        lineHeight: theme.typography.h3.lineHeight,
        fontWeight: theme.typography.h3.weight,
        marginBottom: theme.spacing.sm,
      }}
    >
      {title}
    </Text>
  );
}

function Divider(): React.ReactElement {
  const { theme } = useTheme();
  return (
    <View
      style={{
        height: StyleSheet.hairlineWidth,
        backgroundColor: theme.colors.border.subtle,
        marginVertical: theme.spacing.xl,
      }}
    />
  );
}

interface ImportConfirmModalProps {
  preview: ImportPreview | null;
  strategy: MergeStrategy;
  onChangeStrategy: (s: MergeStrategy) => void;
  onCancel: () => void;
  onConfirm: () => void;
}

function ImportConfirmModal(props: ImportConfirmModalProps): React.ReactElement {
  const { preview, strategy, onChangeStrategy, onCancel, onConfirm } = props;
  const { theme } = useTheme();
  const visible = preview !== null;
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onCancel}>
      <Pressable
        accessibilityLabel="モーダル背景"
        onPress={onCancel}
        style={[styles.backdrop, { backgroundColor: theme.colors.overlay }]}
      >
        <View
          onStartShouldSetResponder={() => true}
          style={[
            styles.modal,
            {
              backgroundColor: theme.colors.surface.elevated,
              borderRadius: theme.radius.xl,
              padding: theme.spacing.lg,
            },
          ]}
          testID="backup-import-confirm"
        >
          {preview ? (
            <View>
              <Text
                accessibilityRole="header"
                style={{
                  color: theme.colors.fg.primary,
                  fontSize: theme.typography.h2.size,
                  lineHeight: theme.typography.h2.lineHeight,
                  fontWeight: theme.typography.h2.weight,
                }}
              >
                インポートしますか？
              </Text>
              <View
                style={{
                  height: 1,
                  backgroundColor: theme.colors.border.subtle,
                  marginVertical: theme.spacing.md,
                }}
              />
              <Text
                style={{
                  color: theme.colors.fg.secondary,
                  fontSize: theme.typography.body.size,
                  lineHeight: theme.typography.body.lineHeight,
                }}
              >
                ファイル内容：
              </Text>
              <Text
                testID="backup-import-summary"
                style={{
                  color: theme.colors.fg.primary,
                  fontSize: theme.typography.body.size,
                  lineHeight: theme.typography.body.lineHeight,
                  marginTop: 4,
                }}
              >
                ・ユーザー単語 {preview.summary.userWordCount} 件
              </Text>
              <Text
                style={{
                  color: theme.colors.fg.primary,
                  fontSize: theme.typography.body.size,
                  lineHeight: theme.typography.body.lineHeight,
                }}
              >
                ・応答 {preview.summary.responseCount} 件
              </Text>
              <Text
                style={{
                  color: theme.colors.fg.primary,
                  fontSize: theme.typography.body.size,
                  lineHeight: theme.typography.body.lineHeight,
                }}
              >
                ・セッション履歴 {preview.summary.sessionCount} 件
              </Text>
              <View style={{ height: theme.spacing.md }} />
              <Text
                style={{
                  color: theme.colors.fg.secondary,
                  fontSize: theme.typography.body.size,
                  lineHeight: theme.typography.body.lineHeight,
                }}
              >
                反映方法：
              </Text>
              <Pressable
                accessibilityRole="radio"
                accessibilityState={{ selected: strategy === 'overwrite' }}
                accessibilityHint="既存データを完全に上書きします"
                testID="backup-strategy-overwrite"
                onPress={() => onChangeStrategy('overwrite')}
                style={[styles.radioRow]}
              >
                <Text
                  style={{
                    color:
                      strategy === 'overwrite'
                        ? theme.colors.accent.primary
                        : theme.colors.fg.muted,
                    fontSize: 18,
                    fontWeight: '700',
                  }}
                >
                  {strategy === 'overwrite' ? '●' : '○'}
                </Text>
                <Text
                  style={{
                    color: theme.colors.fg.primary,
                    fontSize: theme.typography.body.size,
                    lineHeight: theme.typography.body.lineHeight,
                    marginLeft: 8,
                  }}
                >
                  上書き（既存データを置換）
                </Text>
              </Pressable>
              <Pressable
                accessibilityRole="radio"
                accessibilityState={{ selected: strategy === 'merge' }}
                accessibilityHint="新しいデータを追加します"
                testID="backup-strategy-merge"
                onPress={() => onChangeStrategy('merge')}
                style={[styles.radioRow]}
              >
                <Text
                  style={{
                    color:
                      strategy === 'merge'
                        ? theme.colors.accent.primary
                        : theme.colors.fg.muted,
                    fontSize: 18,
                    fontWeight: '700',
                  }}
                >
                  {strategy === 'merge' ? '●' : '○'}
                </Text>
                <Text
                  style={{
                    color: theme.colors.fg.primary,
                    fontSize: theme.typography.body.size,
                    lineHeight: theme.typography.body.lineHeight,
                    marginLeft: 8,
                  }}
                >
                  マージ（追加できるものを加算）
                </Text>
              </Pressable>

              {strategy === 'overwrite' ? (
                <View
                  testID="backup-overwrite-warning"
                  style={{
                    marginTop: theme.spacing.md,
                    padding: theme.spacing.sm,
                    borderColor: theme.colors.warning,
                    borderWidth: 1,
                    borderRadius: theme.radius.sm,
                  }}
                >
                  <Text
                    style={{
                      color: theme.colors.warning,
                      fontSize: theme.typography.caption.size,
                      lineHeight: theme.typography.caption.lineHeight,
                    }}
                  >
                    ⚠ 上書きを実行すると現在のデータは失われます
                  </Text>
                </View>
              ) : null}

              <View style={{ height: theme.spacing.lg }} />
              <View style={styles.actionRow}>
                <Button
                  label="キャンセル"
                  variant="ghost"
                  size="lg"
                  onPress={onCancel}
                  testID="backup-import-cancel"
                />
                <View style={{ width: 8 }} />
                <Button
                  label="インポート"
                  variant="primary"
                  size="lg"
                  onPress={onConfirm}
                  testID="backup-import-confirm-btn"
                />
              </View>
            </View>
          ) : null}
        </View>
      </Pressable>
    </Modal>
  );
}

interface VersionMismatchModalProps {
  warning: ImportPreview | null;
  onCancel: () => void;
  onContinue: () => void;
}

function VersionMismatchModal(
  props: VersionMismatchModalProps,
): React.ReactElement {
  const { warning, onCancel, onContinue } = props;
  const { theme } = useTheme();
  const visible = warning !== null;
  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onCancel}
    >
      <Pressable
        accessibilityLabel="モーダル背景"
        onPress={onCancel}
        style={[styles.backdrop, { backgroundColor: theme.colors.overlay }]}
      >
        <View
          onStartShouldSetResponder={() => true}
          style={[
            styles.modal,
            {
              backgroundColor: theme.colors.surface.elevated,
              borderRadius: theme.radius.xl,
              padding: theme.spacing.lg,
            },
          ]}
          testID="backup-version-warning"
        >
          {warning ? (
            <View accessibilityRole="alert" accessibilityLiveRegion="assertive">
              <Text
                accessibilityRole="header"
                style={{
                  color: theme.colors.warning,
                  fontSize: theme.typography.h2.size,
                  lineHeight: theme.typography.h2.lineHeight,
                  fontWeight: theme.typography.h2.weight,
                }}
              >
                ⚠ バージョン不一致
              </Text>
              <View
                style={{
                  height: 1,
                  backgroundColor: theme.colors.border.subtle,
                  marginVertical: theme.spacing.md,
                }}
              />
              <Text
                testID="backup-version-detail"
                style={{
                  color: theme.colors.fg.primary,
                  fontSize: theme.typography.body.size,
                  lineHeight: theme.typography.body.lineHeight,
                }}
              >
                ファイルのバージョン: {warning.fileVersion ?? '不明'}
              </Text>
              <Text
                style={{
                  color: theme.colors.fg.primary,
                  fontSize: theme.typography.body.size,
                  lineHeight: theme.typography.body.lineHeight,
                }}
              >
                アプリのバージョン: {BACKUP_VERSION}
              </Text>
              <Text
                style={{
                  color: theme.colors.fg.secondary,
                  fontSize: theme.typography.body.size,
                  lineHeight: theme.typography.body.lineHeight,
                  marginTop: theme.spacing.md,
                }}
              >
                このファイルはバージョンが一致しないため、一部のデータが正しく
                復元できない可能性があります。続行しますか？
              </Text>
              <View style={{ height: theme.spacing.lg }} />
              <View style={styles.actionRow}>
                <Button
                  label="中止"
                  variant="primary"
                  size="lg"
                  onPress={onCancel}
                  testID="backup-version-cancel"
                />
                <View style={{ width: 8 }} />
                <Button
                  label="それでも続行"
                  variant="ghost"
                  size="lg"
                  onPress={onContinue}
                  testID="backup-version-continue"
                />
              </View>
            </View>
          ) : null}
        </View>
      </Pressable>
    </Modal>
  );
}

interface ImportErrorModalProps {
  error: ImportError | null;
  onClose: () => void;
}

function ImportErrorModal(props: ImportErrorModalProps): React.ReactElement {
  const { error, onClose } = props;
  const { theme } = useTheme();
  const visible = error !== null;
  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onClose}
    >
      <Pressable
        accessibilityLabel="モーダル背景"
        onPress={onClose}
        style={[styles.backdrop, { backgroundColor: theme.colors.overlay }]}
      >
        <View
          onStartShouldSetResponder={() => true}
          style={[
            styles.modal,
            {
              backgroundColor: theme.colors.surface.elevated,
              borderRadius: theme.radius.xl,
              padding: theme.spacing.lg,
            },
          ]}
          testID="backup-import-error"
        >
          {error ? (
            <View accessibilityRole="alert" accessibilityLiveRegion="assertive">
              <Text
                accessibilityRole="header"
                style={{
                  color: theme.colors.danger,
                  fontSize: theme.typography.h2.size,
                  lineHeight: theme.typography.h2.lineHeight,
                  fontWeight: theme.typography.h2.weight,
                }}
              >
                ⚠ {error.title}
              </Text>
              <View
                style={{
                  height: 1,
                  backgroundColor: theme.colors.border.subtle,
                  marginVertical: theme.spacing.md,
                }}
              />
              <Text
                testID="backup-error-detail"
                style={{
                  color: theme.colors.fg.primary,
                  fontSize: theme.typography.body.size,
                  lineHeight: theme.typography.body.lineHeight,
                }}
              >
                {error.detail}
              </Text>
              <View style={{ height: theme.spacing.lg }} />
              <Button
                label="閉じる"
                variant="primary"
                size="lg"
                fullWidth
                onPress={onClose}
                testID="backup-error-close"
              />
            </View>
          ) : null}
        </View>
      </Pressable>
    </Modal>
  );
}

const styles = StyleSheet.create({
  toast: {
    position: 'absolute',
  },
  backdrop: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 16,
  },
  modal: {
    width: '100%',
    maxWidth: 480,
  },
  radioRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 8,
  },
  actionRow: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    alignItems: 'center',
  },
});
