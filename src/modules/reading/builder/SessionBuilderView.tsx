/**
 * セッション自由組み立て画面 — screens.md 7.3 / 機能 12
 *
 * - 上部：追加済みステップ列（順番に実行）
 *   - 各カードに [⬆][⬇][✕] ボタンで並替え/削除
 * - 下部：訓練手法カタログ（タップで追加）
 * - 「開始」で組んだ順に訓練が走る
 *
 * 純粋 React コンポーネント。データは props 経由 + 内部 state。
 * 副作用（ナビゲーション）は callback で外に出す。
 */

import React, { useMemo, useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';

import { AppHeader, Button, Card, IconButton, SafeAreaContainer } from '@/components';
import { presetMethodLabel } from '@/modules/reading/presets';
import { useTheme } from '@/theme';

import {
  makeStepFromCatalog,
  METHOD_CATALOG,
  moveStep,
  removeStep,
  totalBuilderDuration,
  type BuilderStep,
  type MethodCatalogEntry,
} from './types';

export interface SessionBuilderViewProps {
  /** 初期ステップ（テスト時注入用、通常は空）。 */
  initialSteps?: readonly BuilderStep[];
  onBack?: () => void;
  onStart: (steps: readonly BuilderStep[]) => void;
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
  const { initialSteps = [], onBack, onStart, testID } = props;
  const { theme } = useTheme();
  const [steps, setSteps] = useState<BuilderStep[]>(() => initialSteps.slice());

  const totalSec = useMemo(() => totalBuilderDuration(steps), [steps]);
  const canStart = steps.length > 0;

  const addStep = (entry: MethodCatalogEntry): void => {
    setSteps((prev) => [...prev, makeStepFromCatalog(entry)]);
  };

  const moveUp = (idx: number): void => {
    setSteps((prev) => moveStep(prev, idx, idx - 1));
  };
  const moveDown = (idx: number): void => {
    setSteps((prev) => moveStep(prev, idx, idx + 1));
  };
  const remove = (idx: number): void => {
    setSteps((prev) => removeStep(prev, idx));
  };

  return (
    <SafeAreaContainer
      testID={testID ?? 'builder-root'}
      edges={['top', 'left', 'right']}
    >
      <AppHeader title="自由組み立て" onBack={onBack} testID="builder-header" />
      <ScrollView
        contentContainerStyle={[
          { padding: theme.spacing.lg, paddingBottom: theme.spacing['3xl'] },
        ]}
      >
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
            {steps.map((step, idx) => (
              <Card
                key={step.uid}
                testID={`builder-added-${idx}`}
                accessibilityLabel={`${idx + 1} 番目、${presetMethodLabel(step.method)}、${formatDurationSec(step.durationSec)}`}
                accessibilityHint="左右矢印キーで並替え、削除ボタンで除去"
                style={{ marginTop: theme.spacing.sm }}
              >
                <View style={styles.stepRow}>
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
                    accessibilityLabel="上に移動"
                    onPress={() => moveUp(idx)}
                    disabled={idx === 0}
                    testID={`builder-up-${idx}`}
                  >
                    <IconText>↑</IconText>
                  </IconButton>
                  <IconButton
                    accessibilityLabel="下に移動"
                    onPress={() => moveDown(idx)}
                    disabled={idx === steps.length - 1}
                    testID={`builder-down-${idx}`}
                  >
                    <IconText>↓</IconText>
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
            ))}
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
        <Button
          label="開始する"
          variant="primary"
          size="lg"
          fullWidth
          disabled={!canStart}
          onPress={() => onStart(steps)}
          accessibilityHint={
            canStart
              ? '組み立てたセッションを開始'
              : '訓練を 1 つ以上追加してください'
          }
          testID="builder-start"
        />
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
});
