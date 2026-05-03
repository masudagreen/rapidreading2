import { router } from 'expo-router';
import React, { useState } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { AppHeader, Button, Card, SafeAreaContainer } from '@/components';
import {
  PRESETS,
  formatDuration as formatPresetDuration,
  presetMethodLabel,
  type Preset,
} from '@/modules/reading/presets';
import { useTheme } from '@/theme';

/**
 * ホーム — screens.md 7.1（Sprint 7 完成版）+ screens.md 8.x（Sprint 8 で挨拶演出）
 *
 * Sprint 3：RSVP 訓練の単独導線。
 * Sprint 4：チャンク読み訓練の単独導線 + 「3 分お試し」プリセット導線。
 * Sprint 5：単語ハイライト + レビュー。
 * Sprint 6：眼筋 / タキスト / メタ / 視幅 / Z 字 を追加。
 * Sprint 7：プリセット 4 種完成 + 「自由に組み立てる」導線 + 個別訓練のグルーピング。
 * Sprint 8：時刻別挨拶 + サブテキスト調整（screens.md 8.x「ホーム画面の最終調整」）。
 */

/**
 * 時刻に応じた挨拶を返す（純関数、テスト容易性のためファイル先頭でエクスポート）。
 *
 * 5:00〜10:59 おはようございます
 * 11:00〜17:59 こんにちは
 * 18:00〜22:59 こんばんは
 * 23:00〜4:59  お疲れさまです
 */
export function greetingForHour(hour: number): { text: string; emoji: string } {
  if (hour >= 5 && hour < 11) return { text: 'おはようございます', emoji: '☀' };
  if (hour >= 11 && hour < 18) return { text: 'こんにちは', emoji: '' };
  if (hour >= 18 && hour < 23) return { text: 'こんばんは', emoji: '🌙' };
  return { text: 'お疲れさまです', emoji: '' };
}

export default function HomeTab(): React.ReactElement {
  const { theme } = useTheme();
  const [previewPreset, setPreviewPreset] = useState<Preset | null>(null);
  const [individualOpen, setIndividualOpen] = useState(false);
  // 起動時の時刻で挨拶を決める。タブ復帰のたびに再計算しなくても問題ない（仕様書外の小演出）。
  const greeting = React.useMemo(() => greetingForHour(new Date().getHours()), []);

  const startPreset = (preset: Preset): void => {
    setPreviewPreset(null);
    router.push(`/training/preset/${preset.id}` as never);
  };

  return (
    <SafeAreaContainer testID="home-root" edges={['top', 'left', 'right']}>
      <AppHeader title="RapidReading2" titleVariant="h1" testID="home-header" />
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

        {/* おすすめプリセット（screens.md 7.1） */}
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
          おすすめプリセット
        </Text>
        <View style={{ marginTop: theme.spacing.sm }}>
          {PRESETS.map((preset) => (
            <Card
              key={preset.id}
              testID={`home-preset-card-${preset.id}`}
              accessibilityLabel={`${preset.label}：${preset.description}、${formatPresetDuration(preset)}`}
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
                {preset.label}
              </Text>
              <Text
                style={{
                  color: theme.colors.fg.secondary,
                  fontSize: theme.typography.body.size,
                  lineHeight: theme.typography.body.lineHeight,
                  marginTop: theme.spacing.xs,
                }}
              >
                {preset.description}
              </Text>
              <Text
                style={{
                  color: theme.colors.fg.muted,
                  fontSize: theme.typography.caption.size,
                  lineHeight: theme.typography.caption.lineHeight,
                  marginTop: theme.spacing.xs,
                }}
              >
                {formatPresetDuration(preset)}
              </Text>
              <View style={[styles.cardActions, { marginTop: theme.spacing.md }]}>
                <Button
                  testID={`home-preset-detail-${preset.id}`}
                  label="詳細"
                  variant="ghost"
                  size="md"
                  onPress={() => setPreviewPreset(preset)}
                  accessibilityHint={`${preset.label} の含まれる訓練を確認する`}
                />
                <View style={{ width: 8 }} />
                <Button
                  testID={`home-preset-start-${preset.id}`}
                  label="▶ 開始"
                  variant="primary"
                  size="md"
                  onPress={() => startPreset(preset)}
                  accessibilityHint={`${preset.label} を即座に開始`}
                />
              </View>
            </Card>
          ))}
        </View>

        {/* 自由に組み立てる（screens.md 7.1 / 機能 12 への導線） */}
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
              title="RSVP 訓練を試す"
              description="画面中央に文節を 1 つずつ高速表示。CPM / フォント / メトロノームを調整できます。"
              path="/training/rsvp"
            />
            <IndividualCard
              testID="home-start-chunk"
              title="チャンク読み訓練を試す"
              description="2〜5 文節をひとかたまりで提示。塊で意味を捉える読み方を訓練します。"
              path="/training/chunk"
            />
            <IndividualCard
              testID="home-start-eye"
              title="眼筋トレーニング"
              description="ターゲットを目で追うウォームアップ。1 セット 30 秒。"
              path="/training/eye"
            />
            <IndividualCard
              testID="home-start-tachist"
              title="タキストスコープ"
              description="短い時間だけ表示される語を瞬間認識。日本語 / 英単語モード対応。"
              path="/training/tachist"
            />
            <IndividualCard
              testID="home-start-meta"
              title="メタガイディング"
              description="文章全体を表示しつつ、ハイライト帯が等速で進んで視線をガイド。"
              path="/training/meta"
            />
            <IndividualCard
              testID="home-start-peripheral"
              title="視幅拡大"
              description="中央を凝視したまま左右の語を意識する。視幅 2〜5。"
              path="/training/peripheral"
            />
            <IndividualCard
              testID="home-start-z-reading"
              title="Z 字読み"
              description="各行の固定点をジャンプ的に視線移動する訓練。固定点 2 or 3 個。"
              path="/training/z-reading"
            />
            <IndividualCard
              testID="home-start-eye-trace"
              title="視点追従英単語訓練"
              description="高速に動くターゲット（英単語/熟語）を 7 パターンで追う訓練。15 秒ごとに自動切替、約 2〜6 分。"
              path="/training/eye-trace"
            />
          </View>
        ) : null}

        <Text
          testID="hello-world"
          style={{
            color: theme.colors.accent.primary,
            fontSize: theme.typography.h3.size,
            lineHeight: theme.typography.h3.lineHeight,
            fontWeight: '700',
            marginTop: theme.spacing.xl,
          }}
        >
          Hello, World!
        </Text>
        <Text
          style={{
            color: theme.colors.fg.muted,
            fontSize: theme.typography.caption.size,
            lineHeight: theme.typography.caption.lineHeight,
            marginTop: theme.spacing.xs,
          }}
        >
          Sprint 8: 発音再生 / EAS Build / サンプル文 5 作品 / 仕上げ
        </Text>
      </ScrollView>

      <PresetDetailSheet
        preset={previewPreset}
        onClose={() => setPreviewPreset(null)}
        onStart={startPreset}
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
          label={`${title.replace(/を試す/, '').replace(/訓練/, '')}を開始`}
          variant="primary"
          size="lg"
          fullWidth
          onPress={() => router.push(path as never)}
          accessibilityHint={`${title} の開始前設定画面に進む`}
        />
      </View>
    </Card>
  );
}

interface PresetDetailSheetProps {
  preset: Preset | null;
  onClose: () => void;
  onStart: (preset: Preset) => void;
}

function PresetDetailSheet(props: PresetDetailSheetProps): React.ReactElement {
  const { preset, onClose, onStart } = props;
  const { theme } = useTheme();
  const visible = preset !== null;
  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onClose}
      accessibilityViewIsModal
    >
      <Pressable
        accessibilityLabel="プリセット詳細を閉じる"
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
          testID="home-preset-sheet"
        >
          {preset ? (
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
                {preset.label}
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
                  marginBottom: theme.spacing.sm,
                }}
              >
                含まれる訓練：
              </Text>
              <View>
                {preset.steps.map((step, i) => (
                  <Text
                    key={`${step.method}-${i}`}
                    testID={`home-preset-sheet-step-${i}`}
                    style={{
                      color: theme.colors.fg.primary,
                      fontSize: theme.typography.body.size,
                      lineHeight: theme.typography.body.lineHeight,
                      marginTop: 4,
                    }}
                  >
                    {i + 1}. {presetMethodLabel(step.method)}（{step.durationSec} 秒
                    {step.method === 'chunk' && step.params?.chunkSize
                      ? `、${step.params.chunkSize} 文節`
                      : ''}
                    {step.params?.cpm ? `、${step.params.cpm} CPM` : ''}
                    ）
                  </Text>
                ))}
              </View>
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
                所要時間：{formatPresetDuration(preset)}
              </Text>
              {preset.recommendation ? (
                <Text
                  style={{
                    color: theme.colors.fg.muted,
                    fontSize: theme.typography.caption.size,
                    lineHeight: theme.typography.caption.lineHeight,
                    marginTop: 2,
                  }}
                >
                  推奨：{preset.recommendation}
                </Text>
              ) : null}
              <View style={{ height: theme.spacing.xl }} />
              <Button
                testID="home-preset-sheet-start"
                label="開始する"
                variant="primary"
                size="lg"
                fullWidth
                onPress={() => onStart(preset)}
              />
              <View style={{ height: 8 }} />
              <Button
                testID="home-preset-sheet-cancel"
                label="キャンセル"
                variant="ghost"
                size="lg"
                fullWidth
                onPress={onClose}
              />
            </View>
          ) : null}
        </View>
      </Pressable>
    </Modal>
  );
}

const styles = StyleSheet.create({
  scroll: {
    flex: 1,
  },
  content: {
    flexGrow: 1,
  },
  cardActions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    alignItems: 'center',
  },
  collapsibleHeader: {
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
});
