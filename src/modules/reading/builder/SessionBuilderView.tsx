/**
 * セッション自由組み立て画面（screens.md 7.3 / 機能 12 / v1.3）。
 *
 * v1.3：
 *   - 上部にタイトルテキスト欄（通常 read-only、鉛筆ボタンで編集可）
 *   - 追加した訓練リストは長押し D&D で並替え（SortableList）
 *   - durationSec は ＋/− で 5 秒刻み
 *   - 編集モード（既存 SavedPreset）と新規モードを props で切替
 *   - 右上にキャンセルボタン（編集内容を破棄してホームへ）
 *   - 「プリセットとして保存」 / 編集モードでは「保存して終了」
 */

import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';

import {
  AppHeader,
  Button,
  Card,
  IconButton,
  SafeAreaContainer,
  SortableList,
} from '@/components';
import { presetMethodLabel } from '@/modules/reading/presets';
import { useTheme } from '@/theme';

import {
  adjustStepDuration,
  BUILDER_DURATION_MAX,
  BUILDER_DURATION_MIN,
  makeStepFromCatalog,
  METHOD_CATALOG,
  moveStep,
  removeStep,
  totalBuilderDuration,
  type BuilderStep,
  type MethodCatalogEntry,
} from './types';

export interface SessionBuilderViewProps {
  /** 初期ステップ。編集モードでは既存 SavedPreset の steps を渡す。 */
  initialSteps?: readonly BuilderStep[];
  /** 初期タイトル（編集モード）。 */
  initialTitle?: string;
  /** 編集モードの場合 true。保存ボタン文言とコールバック挙動が変わる。 */
  editing?: boolean;
  onBack?: () => void;
  /** 編集破棄してホームへ戻る（編集モード時に右上 × を押したとき）。 */
  onCancel?: () => void;
  onStart: (steps: readonly BuilderStep[], title: string) => void;
  /** 「プリセットとして保存」/「保存」が押されたとき呼ばれる。 */
  onSavePreset?: (steps: readonly BuilderStep[], title: string) => void;
  testID?: string;
}

function formatDurationSec(sec: number): string {
  if (sec < 60) return `${sec} 秒`;
  const mm = Math.floor(sec / 60);
  const ss = sec % 60;
  if (ss === 0) return `${mm} 分`;
  return `${mm} 分 ${ss} 秒`;
}

export function SessionBuilderView(
  props: SessionBuilderViewProps,
): React.ReactElement {
  const {
    initialSteps = [],
    initialTitle,
    editing = false,
    onBack,
    onCancel,
    onStart,
    onSavePreset,
    testID,
  } = props;
  const { theme } = useTheme();
  const [steps, setSteps] = useState<BuilderStep[]>(() => initialSteps.slice());
  const [title, setTitle] = useState<string>(() => initialTitle ?? 'マイプリセット');
  const [editingTitle, setEditingTitle] = useState<boolean>(false);
  const titleInputRef = useRef<TextInput | null>(null);

  // 編集モード時、initialTitle が遅延して入る（fetch）場合に同期
  useEffect(() => {
    if (initialTitle !== undefined) setTitle(initialTitle);
  }, [initialTitle]);

  // 編集モードに入ったら自動 focus
  useEffect(() => {
    if (editingTitle) {
      const id = setTimeout(() => titleInputRef.current?.focus(), 0);
      return () => clearTimeout(id);
    }
    return undefined;
  }, [editingTitle]);

  const totalSec = useMemo(() => totalBuilderDuration(steps), [steps]);
  const canStart = steps.length > 0;

  const addStep = (entry: MethodCatalogEntry): void => {
    setSteps((prev) => [...prev, makeStepFromCatalog(entry)]);
  };

  const remove = (idx: number): void => {
    setSteps((prev) => removeStep(prev, idx));
  };
  const incDuration = (idx: number): void => {
    setSteps((prev) => adjustStepDuration(prev, idx, 1));
  };
  const decDuration = (idx: number): void => {
    setSteps((prev) => adjustStepDuration(prev, idx, -1));
  };
  const reorder = (from: number, to: number): void => {
    setSteps((prev) => moveStep(prev, from, to));
  };

  const finishTitleEdit = (): void => {
    setEditingTitle(false);
    if (title.trim().length === 0) {
      setTitle(initialTitle ?? 'マイプリセット');
    }
  };

  return (
    <SafeAreaContainer
      testID={testID ?? 'builder-root'}
      edges={['top', 'left', 'right']}
    >
      <AppHeader
        title={editing ? 'プリセットを編集' : '自由組み立て'}
        onBack={onBack}
        rightSlot={
          onCancel ? (
            <IconButton
              accessibilityLabel="編集をキャンセル"
              accessibilityHint="変更を破棄してホームに戻る"
              testID="builder-cancel"
              onPress={onCancel}
            >
              <Text
                aria-hidden
                style={{
                  color: theme.colors.fg.primary,
                  fontSize: 24,
                  lineHeight: 24,
                  fontWeight: '300',
                }}
              >
                ✕
              </Text>
            </IconButton>
          ) : null
        }
        testID="builder-header"
      />
      <ScrollView
        contentContainerStyle={[
          { padding: theme.spacing.lg, paddingBottom: theme.spacing['3xl'] },
        ]}
        keyboardShouldPersistTaps="handled"
      >
        {/* タイトル欄（鉛筆アイコンで編集モード切替） */}
        <View
          testID="builder-title-row"
          style={[
            styles.titleRow,
            {
              backgroundColor: theme.colors.surface.primary,
              borderColor: editingTitle
                ? theme.colors.accent.primary
                : theme.colors.border.subtle,
              borderRadius: theme.radius.md,
              paddingHorizontal: theme.spacing.md,
              paddingVertical: theme.spacing.sm,
            },
          ]}
        >
          <TextInput
            ref={titleInputRef}
            testID="builder-title-input"
            value={title}
            onChangeText={setTitle}
            editable={editingTitle}
            onBlur={finishTitleEdit}
            onSubmitEditing={finishTitleEdit}
            returnKeyType="done"
            placeholder="マイプリセット"
            placeholderTextColor={theme.colors.fg.muted}
            maxLength={40}
            style={[
              styles.titleInput,
              {
                color: theme.colors.fg.primary,
                fontSize: theme.typography.h2.size,
                lineHeight: theme.typography.h2.lineHeight,
                fontWeight: theme.typography.h2.weight,
              },
            ]}
            accessibilityLabel="プリセット名"
          />
          <IconButton
            testID="builder-title-edit-toggle"
            accessibilityLabel={editingTitle ? '名前の編集を終了' : '名前を編集'}
            onPress={() => {
              if (editingTitle) finishTitleEdit();
              else setEditingTitle(true);
            }}
          >
            <Text
              aria-hidden
              style={{
                color: editingTitle
                  ? theme.colors.accent.primary
                  : theme.colors.fg.muted,
                fontSize: 20,
                lineHeight: 20,
              }}
            >
              {editingTitle ? '✓' : '✎'}
            </Text>
          </IconButton>
        </View>

        <Text
          accessibilityRole="header"
          style={{
            color: theme.colors.fg.primary,
            fontSize: theme.typography.h3.size,
            lineHeight: theme.typography.h3.lineHeight,
            fontWeight: theme.typography.h3.weight,
            marginTop: theme.spacing.xl,
            marginBottom: theme.spacing.sm,
          }}
        >
          追加した訓練（順に実行）
        </Text>

        {steps.length === 0 ? (
          <View
            testID="builder-empty"
            style={[
              styles.emptyBox,
              {
                borderColor: theme.colors.border.subtle,
                borderRadius: theme.radius.lg,
                padding: theme.spacing.xl,
              },
            ]}
          >
            <Text
              style={{
                color: theme.colors.fg.muted,
                fontSize: theme.typography.body.size,
                lineHeight: theme.typography.body.lineHeight,
                textAlign: 'center',
              }}
            >
              下のカタログから訓練を追加してください
            </Text>
          </View>
        ) : (
          <View testID="builder-added-list">
            <SortableList
              items={steps}
              keyExtractor={(s) => s.uid}
              onReorder={reorder}
              renderItem={(step, idx, dragHandlers, isActive) => (
                <Card
                  testID={`builder-added-${idx}`}
                  accessibilityLabel={`${idx + 1} 番目、${presetMethodLabel(step.method)}、${formatDurationSec(step.durationSec)}`}
                  accessibilityHint="左のハンドル長押しでドラッグ並替え、±で時間調整"
                  style={{ marginTop: theme.spacing.sm }}
                >
                  <View style={styles.stepRow}>
                    {/* ドラッグハンドル */}
                    <View
                      {...dragHandlers}
                      testID={`builder-handle-${idx}`}
                      accessibilityLabel={`${presetMethodLabel(step.method)} を並替え`}
                      style={[
                        styles.dragHandle,
                        isActive
                          ? { backgroundColor: theme.colors.surface.elevated }
                          : null,
                      ]}
                    >
                      <Text
                        aria-hidden
                        style={{
                          color: theme.colors.fg.muted,
                          fontSize: 20,
                          lineHeight: 20,
                        }}
                      >
                        ⋮⋮
                      </Text>
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text
                        style={{
                          color: theme.colors.fg.primary,
                          fontSize: theme.typography.body.size,
                          lineHeight: theme.typography.body.lineHeight,
                          fontWeight: '600',
                        }}
                      >
                        {idx + 1}. {presetMethodLabel(step.method)}
                      </Text>
                      <Text
                        testID={`builder-added-${idx}-duration`}
                        style={{
                          color: theme.colors.fg.secondary,
                          fontSize: theme.typography.caption.size,
                          lineHeight: theme.typography.caption.lineHeight,
                          marginTop: 2,
                        }}
                      >
                        {formatDurationSec(step.durationSec)}
                        {step.params?.cpm ? ` ・ ${step.params.cpm} CPM` : ''}
                        {step.params?.chunkSize
                          ? ` ・ ${step.params.chunkSize} 文節`
                          : ''}
                      </Text>
                    </View>
                    <IconButton
                      accessibilityLabel="5 秒減らす"
                      onPress={() => decDuration(idx)}
                      disabled={step.durationSec <= BUILDER_DURATION_MIN}
                      testID={`builder-dec-${idx}`}
                    >
                      <IconText>−</IconText>
                    </IconButton>
                    <IconButton
                      accessibilityLabel="5 秒増やす"
                      onPress={() => incDuration(idx)}
                      disabled={step.durationSec >= BUILDER_DURATION_MAX}
                      testID={`builder-inc-${idx}`}
                    >
                      <IconText>＋</IconText>
                    </IconButton>
                    <IconButton
                      accessibilityLabel="削除"
                      onPress={() => remove(idx)}
                      testID={`builder-remove-${idx}`}
                    >
                      <IconText>✕</IconText>
                    </IconButton>
                  </View>
                </Card>
              )}
            />
            <Text
              testID="builder-total"
              style={{
                color: theme.colors.fg.muted,
                fontSize: theme.typography.caption.size,
                lineHeight: theme.typography.caption.lineHeight,
                marginTop: theme.spacing.md,
                textAlign: 'right',
              }}
            >
              推定所要時間：{formatDurationSec(totalSec)}
            </Text>
          </View>
        )}

        <View
          style={{
            height: 1,
            backgroundColor: theme.colors.border.subtle,
            marginVertical: theme.spacing.xl,
          }}
        />

        {/* 訓練手法カタログ */}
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
          ＋ 訓練を追加
        </Text>
        <View testID="builder-catalog">
          {METHOD_CATALOG.map((entry) => (
            <Card
              key={entry.method}
              testID={`builder-catalog-${entry.method}`}
              style={{ marginTop: theme.spacing.sm }}
            >
              <View style={styles.catalogRow}>
                <Text
                  aria-hidden
                  style={{
                    fontSize: 22,
                    lineHeight: 26,
                    marginRight: theme.spacing.md,
                  }}
                >
                  {entry.emoji}
                </Text>
                <View style={{ flex: 1 }}>
                  <Text
                    style={{
                      color: theme.colors.fg.primary,
                      fontSize: theme.typography.body.size,
                      lineHeight: theme.typography.body.lineHeight,
                      fontWeight: '600',
                    }}
                  >
                    {entry.label}
                  </Text>
                  <Text
                    style={{
                      color: theme.colors.fg.secondary,
                      fontSize: theme.typography.caption.size,
                      lineHeight: theme.typography.caption.lineHeight,
                      marginTop: 2,
                    }}
                  >
                    {entry.description}
                  </Text>
                </View>
                <Button
                  label="＋ 追加"
                  variant="ghost"
                  size="sm"
                  onPress={() => addStep(entry)}
                  accessibilityHint={`${entry.label} をセッションに追加`}
                  testID={`builder-add-${entry.method}`}
                />
              </View>
            </Card>
          ))}
        </View>

        <View style={{ height: theme.spacing['2xl'] }} />
        {!editing ? (
          <Button
            label="開始する"
            variant="primary"
            size="lg"
            fullWidth
            disabled={!canStart}
            onPress={() => onStart(steps, title.trim() || 'マイプリセット')}
            accessibilityHint={
              canStart
                ? '組み立てたセッションを開始'
                : '訓練を 1 つ以上追加してください'
            }
            testID="builder-start"
          />
        ) : null}
        {onSavePreset ? (
          <>
            {!editing ? <View style={{ height: theme.spacing.md }} /> : null}
            <Button
              label={editing ? '保存して戻る' : 'プリセットとして保存'}
              variant={editing ? 'primary' : 'secondary'}
              size="lg"
              fullWidth
              disabled={!canStart}
              onPress={() =>
                onSavePreset(steps, title.trim() || 'マイプリセット')
              }
              accessibilityHint={
                editing
                  ? '変更を保存してホームに戻る'
                  : 'このセッションをマイプリセットに保存'
              }
              testID="builder-save-preset"
            />
          </>
        ) : null}
      </ScrollView>
    </SafeAreaContainer>
  );
}

function IconText(props: { children: React.ReactNode }): React.ReactElement {
  const { theme } = useTheme();
  return (
    <Text
      aria-hidden
      style={{
        color: theme.colors.fg.primary,
        fontSize: 18,
        lineHeight: 22,
        fontWeight: '600',
      }}
    >
      {props.children}
    </Text>
  );
}

const styles = StyleSheet.create({
  emptyBox: {
    borderWidth: 1,
    borderStyle: 'dashed',
    width: '100%',
  },
  stepRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  catalogRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  dragHandle: {
    width: 32,
    minHeight: 44,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 8,
    borderRadius: 8,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: StyleSheet.hairlineWidth,
  },
  titleInput: {
    flex: 1,
    paddingVertical: 4,
  },
});
