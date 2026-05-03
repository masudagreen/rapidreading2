/**
 * SummaryView — screens.md 5.5 / 機能 14
 *
 * セッション終了後に必ず表示されるサマリー画面（スキップ不可）。
 *
 * 5 項目（仕様書 機能 14）：
 *   1. 平均 CPM（参考 WPM 併記）
 *   2. 訓練時間
 *   3. 出会った単語数
 *   4. 「知ってる / 知らない / 気づいてない」の内訳
 *   5. 未習熟語のリスト（unknown + unseen のみ、unseen 優先で並ぶ。発音ボタン付き）
 *
 * 「もう 1 回」「ホームへ戻る」ボタン。
 */

import React, { useMemo } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';

import { AppHeader, Button, SafeAreaContainer } from '@/components';
import * as vocabulary from '@/modules/vocabulary';
import type { ResponseValue, Word } from '@/modules/vocabulary';
import { useTheme } from '@/theme';

import { PronounceButton } from '../review/PronounceButton';

export interface SummaryViewProps {
  avgCpm: number;
  durationMs: number;
  /** 訓練中に登場した（または対象だった）英単語の一覧。 */
  encounteredWords: readonly Word[];
  /** レビューでユーザーが出した応答。スキップされた語は含まない。 */
  responses: readonly { wordId: string; response: ResponseValue }[];
  /** ユーザーがレビューを「あとで」スキップした場合 true。 */
  reviewSkipped?: boolean;
  /** 出典表示用（任意）。 */
  sampleTitle?: string;
  sampleAuthor?: string;
  /** タイトル上書き（プリセット名など）。 */
  title?: string;
  /** プリセットなどで複数ステップを跨いだ場合の補足ラベル（任意）。 */
  subtitle?: string;
  onAgain: () => void;
  onHome: () => void;
}

function formatDuration(ms: number): string {
  const sec = Math.max(0, Math.round(ms / 1000));
  const mm = Math.floor(sec / 60);
  const ss = sec % 60;
  return `${mm} 分 ${ss} 秒`;
}

/**
 * CPM → WPM の参考換算。
 * 仕様書 機能 14：「参考 WPM 併記」。日本語 1 単語 ≒ 4 文字の経験則で WPM = CPM / 4。
 * （厳密な値ではなく目安として括弧書きする）
 */
function cpmToWpm(cpm: number): number {
  return Math.max(0, Math.round(cpm / 4));
}

export function SummaryView(props: SummaryViewProps): React.ReactElement {
  const {
    avgCpm,
    durationMs,
    encounteredWords,
    responses,
    reviewSkipped = false,
    sampleTitle,
    sampleAuthor,
    title,
    subtitle,
    onAgain,
    onHome,
  } = props;
  const { theme } = useTheme();

  // 単語 id → 応答 / 単語インデックス
  const responseByWordId = useMemo(() => {
    const map = new Map<string, ResponseValue>();
    for (const r of responses) map.set(r.wordId, r.response);
    return map;
  }, [responses]);

  const knownCount = responses.filter((r) => r.response === 'known').length;
  const unknownCount = responses.filter((r) => r.response === 'unknown').length;
  const unseenCount = responses.filter((r) => r.response === 'unseen').length;
  const totalAnswered = knownCount + unknownCount + unseenCount;
  // 棒グラフ用の比率：合計 0 でも 0 を返す
  const maxResp = Math.max(knownCount, unknownCount, unseenCount, 1);

  // 未習熟語：unknown + unseen を unseen 優先で並べる
  const unmasteredWords = useMemo(() => {
    const list: { word: Word; status: ResponseValue }[] = [];
    for (const w of encounteredWords) {
      const r = responseByWordId.get(w.id);
      if (r === 'unseen' || r === 'unknown') {
        list.push({ word: w, status: r });
      }
    }
    // unseen が先、unknown が後
    list.sort((a, b) => {
      if (a.status === b.status) return 0;
      if (a.status === 'unseen') return -1;
      return 1;
    });
    return list;
  }, [encounteredWords, responseByWordId]);

  const speakAdapter = useMemo(() => vocabulary.getSpeakAdapter(), []);
  const showWordSection = encounteredWords.length > 0;

  return (
    <SafeAreaContainer edges={['top', 'left', 'right']} testID="summary-root">
      <AppHeader title={title ?? '完了'} testID="summary-header" />
      <ScrollView
        contentContainerStyle={[
          styles.scroll,
          { padding: theme.spacing.lg, paddingBottom: theme.spacing['3xl'] },
        ]}
      >
        <Text
          accessibilityRole="header"
          testID="summary-heading"
          style={{
            color: theme.colors.fg.primary,
            fontSize: theme.typography.h1.size,
            lineHeight: theme.typography.h1.lineHeight,
            fontWeight: theme.typography.h1.weight,
            textAlign: 'center',
            marginTop: theme.spacing.sm,
            marginBottom: theme.spacing.xl,
          }}
        >
          お疲れさまでした！
        </Text>

        {subtitle ? (
          <Text
            testID="summary-subtitle"
            style={{
              color: theme.colors.fg.secondary,
              fontSize: theme.typography.body.size,
              lineHeight: theme.typography.body.lineHeight,
              textAlign: 'center',
              marginTop: -theme.spacing.lg,
              marginBottom: theme.spacing.xl,
            }}
          >
            {subtitle}
          </Text>
        ) : null}

        {/* 1. 平均 CPM */}
        <NumberCard
          testID="summary-cpm"
          label="平均 CPM"
          value={String(avgCpm)}
          sub={`参考 WPM: 約 ${cpmToWpm(avgCpm)}`}
          accessibilityLabel={`平均 CPM ${avgCpm}、参考 WPM ${cpmToWpm(avgCpm)}`}
        />

        {/* 2. 訓練時間 */}
        <NumberCard
          testID="summary-duration"
          label="訓練時間"
          value={formatDuration(durationMs)}
          accessibilityLabel={`訓練時間 ${formatDuration(durationMs)}`}
        />

        {/* 3. 出会った単語数 */}
        <NumberCard
          testID="summary-encountered"
          label="出会った単語"
          value={`${encounteredWords.length} 単語`}
          accessibilityLabel={`出会った単語 ${encounteredWords.length} 単語`}
        />

        {/* 4. 振り返り内訳 */}
        {showWordSection ? (
          <View
            testID="summary-breakdown-card"
            accessibilityLabel={
              reviewSkipped
                ? 'レビューをスキップしました'
                : `知ってる ${knownCount}、知らない ${unknownCount}、気づいてない ${unseenCount}`
            }
            style={[
              styles.card,
              {
                backgroundColor: theme.colors.surface.primary,
                borderRadius: theme.radius.lg,
                borderColor: theme.colors.border.subtle,
                padding: theme.spacing.lg,
                marginTop: theme.spacing.md,
              },
            ]}
          >
            <Text
              style={{
                color: theme.colors.fg.muted,
                fontSize: theme.typography.caption.size,
                lineHeight: theme.typography.caption.lineHeight,
                marginBottom: theme.spacing.sm,
              }}
            >
              振り返り内訳
            </Text>

            {reviewSkipped && totalAnswered === 0 ? (
              <Text
                testID="summary-breakdown-skipped"
                style={{
                  color: theme.colors.fg.secondary,
                  fontSize: theme.typography.body.size,
                  lineHeight: theme.typography.body.lineHeight,
                }}
              >
                レビューをスキップしました
              </Text>
            ) : (
              <View style={{ gap: theme.spacing.sm }}>
                <BreakdownRow
                  testID="summary-breakdown-known"
                  symbol="✓"
                  label="知ってる"
                  count={knownCount}
                  ratio={knownCount / maxResp}
                  color={theme.colors.success}
                />
                <BreakdownRow
                  testID="summary-breakdown-unknown"
                  symbol="?"
                  label="知らない"
                  count={unknownCount}
                  ratio={unknownCount / maxResp}
                  color={theme.colors.warning}
                />
                <BreakdownRow
                  testID="summary-breakdown-unseen"
                  symbol="◎"
                  label="気づいてない"
                  count={unseenCount}
                  ratio={unseenCount / maxResp}
                  color={theme.colors.unseen}
                />
              </View>
            )}
          </View>
        ) : null}

        {/* 5. 未習熟語リスト */}
        {showWordSection && unmasteredWords.length > 0 ? (
          <View style={{ marginTop: theme.spacing.xl }}>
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
              未習熟語（{unmasteredWords.length} 単語）
            </Text>

            <View
              testID="summary-unmastered"
              style={[
                styles.card,
                {
                  backgroundColor: theme.colors.surface.primary,
                  borderRadius: theme.radius.lg,
                  borderColor: theme.colors.border.subtle,
                  padding: 0,
                  overflow: 'hidden',
                },
              ]}
            >
              {unmasteredWords.map((it, idx) => (
                <UnmasteredRow
                  key={it.word.id}
                  word={it.word}
                  status={it.status}
                  isLast={idx === unmasteredWords.length - 1}
                  speakAdapter={speakAdapter}
                  testID={`summary-unmastered-${idx}`}
                />
              ))}
            </View>
          </View>
        ) : null}

        {/* 出典 */}
        {sampleTitle ? (
          <Text
            testID="summary-source"
            style={{
              color: theme.colors.fg.muted,
              fontSize: theme.typography.caption.size,
              lineHeight: theme.typography.caption.lineHeight,
              textAlign: 'center',
              marginTop: theme.spacing.xl,
            }}
          >
            出典: {sampleTitle}
            {sampleAuthor ? `（${sampleAuthor}）` : ''}
          </Text>
        ) : null}

        <View style={{ marginTop: theme.spacing['3xl'] }}>
          <Button
            label="もう 1 回"
            variant="primary"
            size="lg"
            fullWidth
            onPress={onAgain}
            testID="summary-again"
            accessibilityHint={`平均 CPM ${avgCpm} のセッションを再開します`}
          />
          <View style={{ height: 12 }} />
          <Button
            label="ホームへ戻る"
            variant="secondary"
            size="lg"
            fullWidth
            onPress={onHome}
            testID="summary-home"
          />
        </View>
      </ScrollView>
    </SafeAreaContainer>
  );
}

interface NumberCardProps {
  label: string;
  value: string;
  sub?: string;
  accessibilityLabel: string;
  testID?: string;
}

function NumberCard(props: NumberCardProps): React.ReactElement {
  const { label, value, sub, accessibilityLabel, testID } = props;
  const { theme } = useTheme();
  return (
    <View
      testID={testID}
      accessibilityLabel={accessibilityLabel}
      style={[
        styles.card,
        {
          backgroundColor: theme.colors.surface.primary,
          borderRadius: theme.radius.lg,
          borderColor: theme.colors.border.subtle,
          padding: theme.spacing.lg,
          marginTop: theme.spacing.md,
        },
      ]}
    >
      <Text
        style={{
          color: theme.colors.fg.muted,
          fontSize: theme.typography.caption.size,
          lineHeight: theme.typography.caption.lineHeight,
        }}
      >
        {label}
      </Text>
      <Text
        testID={testID ? `${testID}-value` : undefined}
        style={{
          color: theme.colors.accent.primary,
          fontSize: theme.typography.display.size,
          lineHeight: theme.typography.display.lineHeight,
          fontWeight: theme.typography.display.weight,
          marginTop: 2,
        }}
      >
        {value}
      </Text>
      {sub ? (
        <Text
          style={{
            color: theme.colors.fg.muted,
            fontSize: theme.typography.caption.size,
            lineHeight: theme.typography.caption.lineHeight,
            marginTop: 4,
          }}
        >
          {sub}
        </Text>
      ) : null}
    </View>
  );
}

interface BreakdownRowProps {
  symbol: string;
  label: string;
  count: number;
  ratio: number;
  color: string;
  testID?: string;
}

function BreakdownRow(props: BreakdownRowProps): React.ReactElement {
  const { symbol, label, count, ratio, color, testID } = props;
  const { theme } = useTheme();
  return (
    <View testID={testID} style={styles.breakdownRow}>
      <Text
        aria-hidden
        style={[
          styles.breakdownSymbol,
          { color },
        ]}
      >
        {symbol}
      </Text>
      <Text
        style={{
          color: theme.colors.fg.primary,
          fontSize: theme.typography.body.size,
          lineHeight: theme.typography.body.lineHeight,
          width: 110,
        }}
      >
        {label}
      </Text>
      <View
        style={[
          styles.breakdownTrack,
          { backgroundColor: theme.colors.border.subtle },
        ]}
      >
        <View
          style={[
            styles.breakdownFill,
            {
              backgroundColor: color,
              width: `${Math.round(Math.min(1, Math.max(0, ratio)) * 100)}%`,
            },
          ]}
        />
      </View>
      <Text
        testID={testID ? `${testID}-count` : undefined}
        style={{
          color: theme.colors.fg.primary,
          fontSize: theme.typography.bodyStrong.size,
          lineHeight: theme.typography.bodyStrong.lineHeight,
          fontWeight: '600',
          minWidth: 24,
          textAlign: 'right',
        }}
      >
        {count}
      </Text>
    </View>
  );
}

interface UnmasteredRowProps {
  word: Word;
  status: ResponseValue;
  isLast: boolean;
  speakAdapter: ReturnType<typeof vocabulary.getSpeakAdapter>;
  testID?: string;
}

function UnmasteredRow(props: UnmasteredRowProps): React.ReactElement {
  const { word, status, isLast, speakAdapter, testID } = props;
  const { theme } = useTheme();
  const statusColor =
    status === 'unseen' ? theme.colors.unseen : theme.colors.warning;
  const statusSymbol = status === 'unseen' ? '◎' : '?';
  return (
    <View
      testID={testID}
      style={[
        styles.unmasteredRow,
        {
          paddingHorizontal: theme.spacing.lg,
          paddingVertical: theme.spacing.md,
          borderBottomWidth: isLast ? 0 : StyleSheet.hairlineWidth,
          borderBottomColor: theme.colors.border.subtle,
        },
      ]}
      accessibilityLabel={`${status === 'unseen' ? '気づいてない' : '知らない'} ${word.en}、${word.ja}`}
    >
      <Text
        aria-hidden
        style={{
          color: statusColor,
          fontSize: 16,
          lineHeight: 18,
          fontWeight: '700',
          width: 20,
          textAlign: 'center',
        }}
      >
        {statusSymbol}
      </Text>
      <View style={{ flex: 1, marginLeft: theme.spacing.md }}>
        <Text
          style={{
            color: theme.colors.fg.primary,
            fontSize: theme.typography.bodyStrong.size,
            lineHeight: theme.typography.bodyStrong.lineHeight,
            fontWeight: '600',
          }}
        >
          {word.en}
        </Text>
        <Text
          style={{
            color: theme.colors.fg.secondary,
            fontSize: theme.typography.caption.size,
            lineHeight: theme.typography.caption.lineHeight,
            marginTop: 2,
          }}
        >
          {word.ja}
        </Text>
      </View>
      <PronounceButton
        text={word.en}
        adapter={speakAdapter}
        size="sm"
        testID={testID ? `${testID}-pronounce` : undefined}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  scroll: {
    flexGrow: 1,
  },
  card: {
    borderWidth: 1,
    width: '100%',
  },
  breakdownRow: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: 28,
  },
  breakdownSymbol: {
    width: 18,
    textAlign: 'center',
    fontSize: 14,
    lineHeight: 18,
    fontWeight: '700',
    marginRight: 6,
  },
  breakdownTrack: {
    flex: 1,
    height: 8,
    borderRadius: 4,
    overflow: 'hidden',
    marginHorizontal: 8,
  },
  breakdownFill: {
    height: 8,
    borderRadius: 4,
  },
  unmasteredRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
});
