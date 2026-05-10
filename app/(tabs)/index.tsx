import { router } from 'expo-router';
import React, { useEffect, useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import {
  AppHeader,
  Button,
  Card,
  ConfirmDialog,
  IconButton,
  SafeAreaContainer,
  SortableList,
} from '@/components';
import {
  PRESETS,
  formatDuration as formatPresetDuration,
  type Preset,
} from '@/modules/reading/presets';
import {
  loadPresetOrder,
  loadSavedPresets,
  reconcileOrder,
  removeSavedPreset,
  reorderArray,
  savedToPreset,
  savePresetOrder,
  type SavedPreset,
} from '@/modules/reading/savedPresets';
import { getDefaultStorageAdapter } from '@/platform/storage';
import { useTheme } from '@/theme';

/**
 * ホーム — v1.3
 *
 * v1.3：
 *   - タイトル「RapidReading」中央寄せ
 *   - プリセット = 組込 PRESETS + savedPresets を 1 つのリストに統合
 *   - 並び順は永続化、上下ボタンで入替（ドラッグ&ドロップ等価）
 *   - カードはラベル + 所要時間のみ。マイプリセットは削除ボタンを持つ
 */

export function greetingForHour(hour: number): { text: string; emoji: string } {
  if (hour >= 5 && hour < 11) return { text: 'おはようございます', emoji: '☀' };
  if (hour >= 11 && hour < 18) return { text: 'こんにちは', emoji: '' };
  if (hour >= 18 && hour < 23) return { text: 'こんばんは', emoji: '🌙' };
  return { text: 'お疲れさまです', emoji: '' };
}

interface CombinedPresetEntry {
  preset: Preset;
  /** 組込（PRESETS）か、自由組立で保存したカスタムか。 */
  kind: 'builtin' | 'custom';
  /** custom の場合の元データ（削除に使用）。 */
  saved?: SavedPreset;
}

export default function HomeTab(): React.ReactElement {
  const { theme } = useTheme();
  const [individualOpen, setIndividualOpen] = useState(false);
  const [saved, setSaved] = useState<SavedPreset[]>([]);
  const [order, setOrder] = useState<string[]>([]);
  const greeting = React.useMemo(() => greetingForHour(new Date().getHours()), []);
  const storage = useMemo(() => getDefaultStorageAdapter(), []);

  // 起動時 + 600ms ポーリング：savedPresets と order を同期
  useEffect(() => {
    let cancelled = false;
    void (async () => {
      const [list, savedOrder] = await Promise.all([
        loadSavedPresets(storage),
        loadPresetOrder(storage),
      ]);
      if (cancelled) return;
      const allIds = [...PRESETS.map((p) => p.id), ...list.map((p) => p.id)];
      const reconciled = reconcileOrder(savedOrder, allIds);
      setSaved(list);
      setOrder(reconciled);
    })();
    const id = setInterval(() => {
      void (async () => {
        const list = await loadSavedPresets(storage);
        if (cancelled) return;
        // 件数か内容が変わったら反映
        setSaved((prev) => {
          if (prev.length === list.length) {
            let same = true;
            for (let i = 0; i < prev.length; i += 1) {
              if (prev[i]?.id !== list[i]?.id) {
                same = false;
                break;
              }
            }
            if (same) return prev;
          }
          // 新規 ID は末尾に追加
          setOrder((prevOrder) => {
            const allIds = [...PRESETS.map((p) => p.id), ...list.map((p) => p.id)];
            return reconcileOrder(prevOrder, allIds);
          });
          return list;
        });
      })();
    }, 600);
    return () => {
      cancelled = true;
      clearInterval(id);
    };
  }, [storage]);

  // 組込 + カスタムの統合エントリ（並び順反映）
  const entries = useMemo<CombinedPresetEntry[]>(() => {
    const byId = new Map<string, CombinedPresetEntry>();
    for (const p of PRESETS) {
      byId.set(p.id, { preset: p, kind: 'builtin' });
    }
    for (const s of saved) {
      byId.set(s.id, { preset: savedToPreset(s), kind: 'custom', saved: s });
    }
    const out: CombinedPresetEntry[] = [];
    const seen = new Set<string>();
    for (const id of order) {
      const e = byId.get(id);
      if (e && !seen.has(id)) {
        out.push(e);
        seen.add(id);
      }
    }
    // order に無いものは末尾に
    for (const [id, e] of byId) {
      if (!seen.has(id)) {
        out.push(e);
        seen.add(id);
      }
    }
    return out;
  }, [saved, order]);

  const startPreset = (preset: Preset): void => {
    router.push(`/training/preset/${preset.id}` as never);
  };

  const editPreset = (s: SavedPreset): void => {
    router.push(`/session/build?edit=${s.id}` as never);
  };

  const [pendingDelete, setPendingDelete] = useState<SavedPreset | null>(null);

  const confirmDeleteSaved = (s: SavedPreset): void => {
    setPendingDelete(s);
  };

  const handleConfirmDelete = (): void => {
    const target = pendingDelete;
    if (!target) return;
    void (async () => {
      const updated = await removeSavedPreset(storage, saved, target.id);
      setSaved(updated);
      setOrder((prev) => prev.filter((id) => id !== target.id));
      void savePresetOrder(
        storage,
        order.filter((id) => id !== target.id),
      );
      setPendingDelete(null);
    })();
  };

  return (
    <SafeAreaContainer testID="home-root" edges={['top', 'left', 'right']}>
      <AppHeader
        title="RapidReading"
        titleVariant="h1"
        titleAlign="center"
        testID="home-header"
      />
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={[
          styles.content,
          { padding: theme.spacing.lg, paddingBottom: theme.spacing['3xl'] },
        ]}
      >
        <Text
          testID="home-greeting"
          style={{
            color: theme.colors.fg.primary,
            fontSize: theme.typography.h2.size,
            lineHeight: theme.typography.h2.lineHeight,
            fontWeight: theme.typography.h2.weight,
          }}
        >
          {greeting.text}{greeting.emoji ? ` ${greeting.emoji}` : ''}
        </Text>
        <Text
          style={{
            color: theme.colors.fg.secondary,
            fontSize: theme.typography.body.size,
            lineHeight: theme.typography.body.lineHeight,
            marginTop: theme.spacing.sm,
          }}
        >
          今日も 5 分で速読しましょう。
        </Text>

        {/* プリセット（組込 + マイプリセット混合、並替え可能） */}
        <Text
          accessibilityRole="header"
          style={{
            color: theme.colors.fg.primary,
            fontSize: theme.typography.h2.size,
            lineHeight: theme.typography.h2.lineHeight,
            fontWeight: theme.typography.h2.weight,
            marginTop: theme.spacing.xl,
          }}
        >
          プリセット
        </Text>
        <View testID="home-preset-list" style={{ marginTop: theme.spacing.sm }}>
          <SortableList
            items={entries}
            keyExtractor={(e) => e.preset.id}
            onReorder={(from, to) => {
              setOrder((prev) => {
                const next = reorderArray(prev, from, to);
                void savePresetOrder(storage, next);
                return next;
              });
            }}
            renderItem={(e, idx, dragHandlers, isActive) => (
              <Card
                testID={`home-preset-card-${e.preset.id}`}
                accessibilityLabel={`${e.preset.label}：${formatPresetDuration(e.preset)}`}
                style={{ marginTop: theme.spacing.sm }}
              >
                <View style={styles.presetRow}>
                  {/* ドラッグハンドル */}
                  <View
                    {...dragHandlers}
                    accessibilityLabel={`${e.preset.label} の並替えハンドル`}
                    accessibilityHint="長押しで上下にドラッグして並替え"
                    testID={`home-preset-handle-${e.preset.id}`}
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
                        fontSize: 22,
                        lineHeight: 22,
                      }}
                    >
                      ⋮⋮
                    </Text>
                  </View>
                  <Pressable
                    testID={`home-preset-start-${e.preset.id}`}
                    accessibilityRole="button"
                    accessibilityHint={`${e.preset.label} を開始する`}
                    onPress={() => startPreset(e.preset)}
                    style={{ flex: 1 }}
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
                      {e.preset.label}
                    </Text>
                    <Text
                      testID={`home-preset-duration-${e.preset.id}`}
                      style={{
                        color: theme.colors.fg.muted,
                        fontSize: theme.typography.caption.size,
                        lineHeight: theme.typography.caption.lineHeight,
                        marginTop: 2,
                      }}
                    >
                      {formatPresetDuration(e.preset)}
                    </Text>
                  </Pressable>
                  {e.kind === 'custom' && e.saved ? (
                    <>
                      <IconButton
                        accessibilityLabel={`${e.preset.label} を編集`}
                        testID={`home-preset-edit-${e.preset.id}`}
                        onPress={() => editPreset(e.saved!)}
                      >
                        <Text
                          aria-hidden
                          style={{ color: theme.colors.fg.muted, fontSize: 18 }}
                        >
                          ✎
                        </Text>
                      </IconButton>
                      <IconButton
                        accessibilityLabel={`${e.preset.label} を削除`}
                        testID={`home-preset-delete-${e.preset.id}`}
                        onPress={() => confirmDeleteSaved(e.saved!)}
                      >
                        <Text
                          aria-hidden
                          style={{ color: theme.colors.fg.muted, fontSize: 18 }}
                        >
                          🗑
                        </Text>
                      </IconButton>
                    </>
                  ) : null}
                </View>
              </Card>
            )}
          />
        </View>

        {/* 自由に組み立てる */}
        <Text
          accessibilityRole="header"
          style={{
            color: theme.colors.fg.primary,
            fontSize: theme.typography.h2.size,
            lineHeight: theme.typography.h2.lineHeight,
            fontWeight: theme.typography.h2.weight,
            marginTop: theme.spacing.xl,
          }}
        >
          自分でセッションを組む
        </Text>
        <Card
          interactive
          onPress={() => router.push('/session/build' as never)}
          accessibilityHint="訓練手法を自由に組合せる画面を開く"
          testID="home-session-builder-card"
          style={{ marginTop: theme.spacing.sm }}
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
            ＋ 自由に組み立てる
          </Text>
          <Text
            style={{
              color: theme.colors.fg.secondary,
              fontSize: theme.typography.body.size,
              lineHeight: theme.typography.body.lineHeight,
              marginTop: theme.spacing.xs,
            }}
          >
            訓練手法を選んでお好みのセッションを作成
          </Text>
        </Card>

        {/* 個別訓練（折りたたみグループ） */}
        <Pressable
          accessibilityRole="button"
          accessibilityHint={
            individualOpen ? '個別訓練リストを閉じる' : '個別訓練リストを開く'
          }
          accessibilityState={{ expanded: individualOpen }}
          testID="home-individual-toggle"
          onPress={() => setIndividualOpen(!individualOpen)}
          style={[
            styles.collapsibleHeader,
            { marginTop: theme.spacing.xl, paddingVertical: theme.spacing.md },
          ]}
        >
          <Text
            accessibilityRole="header"
            style={{
              color: theme.colors.fg.primary,
              fontSize: theme.typography.h2.size,
              lineHeight: theme.typography.h2.lineHeight,
              fontWeight: theme.typography.h2.weight,
            }}
          >
            手法を 1 つ試す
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
            {individualOpen ? '▾' : '▸'}
          </Text>
        </Pressable>

        {individualOpen ? (
          <View testID="home-individual-list">
            <IndividualCard
              testID="home-start-rsvp"
              title="RSVP 訓練"
              description="画面中央に文節を 1 つずつ高速表示。"
              path="/training/rsvp?direct=1"
            />
            <IndividualCard
              testID="home-start-chunk"
              title="チャンク読み訓練"
              description="2〜5 文節をひとかたまりで提示。"
              path="/training/chunk?direct=1"
            />
            <IndividualCard
              testID="home-start-eye"
              title="眼筋トレーニング"
              description="ターゲットを目で追うウォームアップ。"
              path="/training/eye?direct=1"
            />
            <IndividualCard
              testID="home-start-tachist"
              title="タキストスコープ"
              description="瞬間表示で語を認識。"
              path="/training/tachist?direct=1"
            />
            <IndividualCard
              testID="home-start-meta"
              title="メタガイディング"
              description="ハイライト帯で視線をガイド。"
              path="/training/meta?direct=1"
            />
            <IndividualCard
              testID="home-start-peripheral"
              title="視幅拡大"
              description="中央凝視で左右を意識する。"
              path="/training/peripheral?direct=1"
            />
            <IndividualCard
              testID="home-start-z-reading"
              title="Z 字読み"
              description="行内固定点をジャンプ移動。"
              path="/training/z-reading?direct=1"
            />
            <IndividualCard
              testID="home-start-eye-trace"
              title="視点追従"
              description="動くターゲットを目で追う。"
              path="/training/eye-trace?direct=1"
            />
          </View>
        ) : null}
      </ScrollView>
      <ConfirmDialog
        testID="home-delete-dialog"
        visible={pendingDelete !== null}
        title="プリセットを削除"
        message={
          pendingDelete
            ? `「${pendingDelete.label}」を削除します。この操作は取り消せません。`
            : ''
        }
        confirmLabel="本当に削除する"
        okLabel="削除"
        cancelLabel="キャンセル"
        destructive
        onConfirm={handleConfirmDelete}
        onCancel={() => setPendingDelete(null)}
      />
    </SafeAreaContainer>
  );
}

interface IndividualCardProps {
  testID: string;
  title: string;
  description: string;
  path: string;
}

function IndividualCard(props: IndividualCardProps): React.ReactElement {
  const { testID, title, description, path } = props;
  const { theme } = useTheme();
  return (
    <Card style={{ marginTop: theme.spacing.lg }}>
      <Text
        accessibilityRole="header"
        style={{
          color: theme.colors.fg.primary,
          fontSize: theme.typography.h3.size,
          lineHeight: theme.typography.h3.lineHeight,
          fontWeight: theme.typography.h3.weight,
        }}
      >
        {title}
      </Text>
      <Text
        style={{
          color: theme.colors.fg.secondary,
          fontSize: theme.typography.body.size,
          lineHeight: theme.typography.body.lineHeight,
          marginTop: theme.spacing.sm,
        }}
      >
        {description}
      </Text>
      <View style={{ marginTop: theme.spacing.lg }}>
        <Button
          testID={testID}
          label="開始"
          variant="primary"
          size="lg"
          fullWidth
          onPress={() => router.push(path as never)}
          accessibilityHint={`${title} を即座に開始`}
        />
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  scroll: {
    flex: 1,
  },
  content: {
    flexGrow: 1,
  },
  collapsibleHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  presetRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  dragHandle: {
    width: 32,
    minHeight: 44,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 8,
    borderRadius: 8,
  },
});
