/**
 * ReviewView — screens.md 5.3 の本体（最重要 UI）。
 *
 * - 訓練終了後、出題された単語を 1 件ずつ 3 択でレビュー
 * - 「あとで」ワンタップで全スキップ（未回答分は recordResponse しない）
 * - 全件回答完了で onCompleted（→ サマリーへ）
 * - 進捗バー（n/total）と単語カード（en / 品詞 / 訳 / 例文）
 *
 * vocabulary モジュールへの依存：getSpeakAdapter / recordResponse / Word 型。
 * 一方向依存（reading → vocabulary）。
 */

import React, { useCallback, useMemo, useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';

import { Button, IconButton, SafeAreaContainer } from '@/components';
import * as vocabulary from '@/modules/vocabulary';
import type { ResponseValue, Word } from '@/modules/vocabulary';
import { useTheme } from '@/theme';

import { PronounceButton } from './PronounceButton';
import { WordReviewChoice } from './WordReviewChoice';

export interface ReviewViewProps {
  /** レビュー対象の単語列。順番に表示される。 */
  words: readonly Word[];
  /** セッション識別子（recordResponse のメタに付ける）。 */
  sessionId?: string;
  /** 全件回答完了 / 「あとで」スキップで呼ばれる。 */
  onCompleted: (result: ReviewResult) => void;
  /** 「× 戻る」（強制終了）。サマリーには行かず onAbort を呼ぶ。省略時は「あとで」と同じ挙動。 */
  onAbort?: () => void;
}

export interface ReviewResult {
  /** 各単語に対する応答。スキップされた語は含まれない。 */
  responses: { wordId: string; response: ResponseValue }[];
  /** ユーザーが「あとで」を押した場合 true。 */
  skipped: boolean;
}

export function ReviewView(props: ReviewViewProps): React.ReactElement {
  const { words, sessionId, onCompleted, onAbort } = props;
  const { theme } = useTheme();

  const [index, setIndex] = useState(0);
  const [answers, setAnswers] = useState<{ wordId: string; response: ResponseValue }[]>([]);

  // SpeakAdapter は vocabulary モジュールから取得（DI 済みのはず）
  const speakAdapter = useMemo(() => vocabulary.getSpeakAdapter(), []);

  const total = words.length;
  const current = words[index];

  const handleSelect = useCallback(
    (response: ResponseValue) => {
      if (!current) return;
      // recordResponse 呼び出し（vocabulary 側で永続化）
      try {
        vocabulary.recordResponse(current.id, response, { sessionId });
      } catch {
        // 永続化失敗は致命的ではない（次回起動でリセット）
      }
      const nextAnswers = [...answers, { wordId: current.id, response }];
      setAnswers(nextAnswers);
      const nextIndex = index + 1;
      if (nextIndex >= total) {
        onCompleted({ responses: nextAnswers, skipped: false });
      } else {
        setIndex(nextIndex);
      }
    },
    [answers, current, index, onCompleted, sessionId, total],
  );

  const handleSkip = useCallback(() => {
    onCompleted({ responses: answers, skipped: true });
  }, [answers, onCompleted]);

  const handleClose = useCallback(() => {
    if (onAbort) onAbort();
    else handleSkip();
  }, [handleSkip, onAbort]);

  // total === 0 のとき：このコンポーネントは表示前に呼び出し側がバイパスする想定だが、
  // 万一 0 件で来たら即 completed（空応答）を返す。
  React.useEffect(() => {
    if (total === 0) {
      onCompleted({ responses: [], skipped: false });
    }
    // 初回のみ
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (total === 0 || !current) {
    return (
      <SafeAreaContainer
        edges={['top', 'left', 'right', 'bottom']}
        testID="review-empty-root"
      >
        <View />
      </SafeAreaContainer>
    );
  }

  const progressRatio = (index + 1) / total;

  return (
    <SafeAreaContainer
      edges={['top', 'left', 'right', 'bottom']}
      testID="review-root"
    >
      {/* ヘッダー：戻る + 進捗テキスト */}
      <View style={[styles.header, { paddingHorizontal: theme.spacing.lg }]}>
        <IconButton
          accessibilityLabel="戻る"
          accessibilityHint="レビューを中断します"
          onPress={handleClose}
          testID="review-close"
        >
          <Text
            aria-hidden
            style={{
              color: theme.colors.fg.primary,
              fontSize: 24,
              lineHeight: 24,
            }}
          >
            ‹
          </Text>
        </IconButton>
        <Text
          testID="review-progress-text"
          accessibilityLabel={`${total} 単語中 ${index + 1} 単語目`}
          style={{
            color: theme.colors.fg.muted,
            fontSize: theme.typography.caption.size,
            lineHeight: theme.typography.caption.lineHeight,
          }}
        >
          {index + 1} / {total}
        </Text>
      </View>

      {/* 進捗バー */}
      <View
        accessibilityRole="progressbar"
        accessibilityValue={{ now: Math.round(progressRatio * 100), min: 0, max: 100 }}
        testID="review-progress-bar"
        style={[
          styles.progressTrack,
          {
            backgroundColor: theme.colors.border.subtle,
            marginHorizontal: theme.spacing.lg,
            marginBottom: theme.spacing.lg,
          },
        ]}
      >
        <View
          style={[
            styles.progressFill,
            {
              width: `${Math.round(progressRatio * 100)}%`,
              backgroundColor: theme.colors.accent.primary,
            },
          ]}
        />
      </View>

      <ScrollView
        contentContainerStyle={[
          styles.scroll,
          { paddingHorizontal: theme.spacing.lg, paddingBottom: theme.spacing.lg },
        ]}
        showsVerticalScrollIndicator={false}
      >
        {/* 単語カード */}
        <View
          testID="review-word-card"
          style={[
            styles.card,
            {
              backgroundColor: theme.colors.surface.primary,
              borderRadius: theme.radius.lg,
              borderColor: theme.colors.border.subtle,
              padding: theme.spacing.lg,
              marginBottom: theme.spacing.lg,
            },
          ]}
        >
          <View style={styles.cardHeader}>
            <View style={{ flex: 1 }}>
              <Text
                testID="review-word-en"
                style={{
                  color: theme.colors.fg.primary,
                  fontSize: theme.typography.h1.size,
                  lineHeight: theme.typography.h1.lineHeight,
                  fontWeight: theme.typography.h1.weight,
                  letterSpacing: -0.3,
                }}
              >
                {current.en}
              </Text>
              <Text
                testID="review-word-pos"
                style={{
                  color: theme.colors.fg.muted,
                  fontSize: theme.typography.caption.size,
                  lineHeight: theme.typography.caption.lineHeight,
                  marginTop: 4,
                }}
              >
                {current.partOfSpeech}
              </Text>
              <Text
                testID="review-word-ja"
                style={{
                  color: theme.colors.fg.primary,
                  fontSize: theme.typography.body.size,
                  lineHeight: theme.typography.body.lineHeight,
                  marginTop: theme.spacing.sm,
                }}
              >
                {current.ja}
              </Text>
            </View>
            <PronounceButton
              text={current.en}
              adapter={speakAdapter}
              testID="review-pronounce"
            />
          </View>

          {current.examples && current.examples.length > 0 ? (
            <View
              style={{
                borderTopWidth: 1,
                borderTopColor: theme.colors.border.subtle,
                marginTop: theme.spacing.sm,
                paddingTop: theme.spacing.sm,
              }}
              testID="review-word-example"
            >
              <Text
                style={{
                  color: theme.colors.fg.secondary,
                  fontSize: theme.typography.caption.size,
                  lineHeight: theme.typography.caption.lineHeight,
                  fontStyle: 'italic',
                }}
              >
                {current.examples[0]?.en}
              </Text>
            </View>
          ) : null}
        </View>

        {/* 3 択ボタン */}
        <WordReviewChoice
          onSelect={handleSelect}
          testIDPrefix="review-choice"
        />

        {/* 「あとで」（残りスキップ） */}
        <View style={[styles.skipWrap, { marginTop: theme.spacing.lg }]}>
          <Button
            label="あとで（残りスキップ）"
            variant="ghost"
            size="md"
            onPress={handleSkip}
            testID="review-skip"
            accessibilityHint="単語のレビューをスキップしてサマリー画面に進みます"
          />
        </View>
      </ScrollView>
    </SafeAreaContainer>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    height: 56,
  },
  progressTrack: {
    height: 4,
    borderRadius: 2,
    overflow: 'hidden',
  },
  progressFill: {
    height: 4,
    borderRadius: 2,
  },
  scroll: {
    flexGrow: 1,
  },
  card: {
    borderWidth: 1,
    width: '100%',
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
  },
  skipWrap: {
    alignItems: 'center',
  },
});
