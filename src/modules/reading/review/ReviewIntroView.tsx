/**
 * ReviewIntroView — screens.md 5.2
 *
 * 訓練終了後、レビューを開始するか「あとで」スキップするかを選ばせる導入画面。
 *
 * - 単語数 0 のときは呼び出し側がこの画面をスキップしてサマリー直行する想定
 *   （フォールバックとしてここでも 0 件を扱う）
 * - reviewAutoDismiss=true（仕様書 機能 11 受け入れ基準）：
 *   10 秒操作なしで自動的に「あとで」と同等動作
 */

import React, { useEffect, useRef, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { Button, IconButton, SafeAreaContainer } from '@/components';
import { useTheme } from '@/theme';

export interface ReviewIntroViewProps {
  /** 出会った単語数（0 でも呼ばれることがある）。 */
  wordCount: number;
  onStart: () => void;
  onSkip: () => void;
  /** true の場合 10 秒で自動的に onSkip を呼ぶ（仕様書 機能 11 自動消去）。 */
  autoDismiss?: boolean;
  /** 自動消去のタイムアウト秒（既定 10、テスト用に短く渡せる）。 */
  autoDismissSeconds?: number;
}

export function ReviewIntroView(props: ReviewIntroViewProps): React.ReactElement {
  const {
    wordCount,
    onStart,
    onSkip,
    autoDismiss = false,
    autoDismissSeconds = 10,
  } = props;
  const { theme } = useTheme();

  const [remainingSec, setRemainingSec] = useState(autoDismissSeconds);
  const fired = useRef(false);

  useEffect(() => {
    if (!autoDismiss) return undefined;
    const id = setInterval(() => {
      setRemainingSec((prev) => {
        const next = prev - 1;
        if (next <= 0 && !fired.current) {
          fired.current = true;
          // setInterval のコールバック内で onSkip を呼ぶ
          onSkip();
        }
        return Math.max(0, next);
      });
    }, 1000);
    return () => clearInterval(id);
  }, [autoDismiss, onSkip]);

  return (
    <SafeAreaContainer
      edges={['top', 'left', 'right', 'bottom']}
      testID="review-intro-root"
    >
      <View style={[styles.header, { paddingHorizontal: theme.spacing.lg }]}>
        <View style={{ flex: 1 }} />
        <IconButton
          accessibilityLabel="閉じる"
          accessibilityHint="レビューをスキップしてサマリー画面に進みます"
          onPress={onSkip}
          testID="review-intro-close"
        >
          <Text
            aria-hidden
            style={{
              color: theme.colors.fg.muted,
              fontSize: 24,
              lineHeight: 24,
              fontWeight: '300',
            }}
          >
            ✕
          </Text>
        </IconButton>
      </View>

      <View style={[styles.center, { paddingHorizontal: theme.spacing.xl }]}>
        <View
          accessibilityElementsHidden
          aria-hidden
          style={[
            styles.iconWrap,
            {
              backgroundColor: theme.colors.surface.primary,
              borderRadius: theme.radius.xl,
              borderWidth: 1,
              borderColor: theme.colors.border.subtle,
            },
          ]}
        >
          <Text style={{ fontSize: 32, lineHeight: 36 }}>📝</Text>
        </View>

        <Text
          accessibilityRole="header"
          style={{
            color: theme.colors.fg.primary,
            fontSize: theme.typography.h1.size,
            lineHeight: theme.typography.h1.lineHeight,
            fontWeight: theme.typography.h1.weight,
            textAlign: 'center',
            marginTop: theme.spacing.xl,
          }}
        >
          振り返りますか？
        </Text>

        <Text
          testID="review-intro-count"
          style={{
            color: theme.colors.fg.secondary,
            fontSize: theme.typography.body.size,
            lineHeight: theme.typography.body.lineHeight,
            textAlign: 'center',
            marginTop: theme.spacing.lg,
          }}
        >
          訓練中に出てきた英単語{'\n'}
          <Text style={{ fontWeight: '600' }}>{wordCount} 個</Text> を 3 択で振り返ります。
        </Text>

        <Text
          style={{
            color: theme.colors.fg.muted,
            fontSize: theme.typography.caption.size,
            lineHeight: theme.typography.caption.lineHeight,
            textAlign: 'center',
            marginTop: theme.spacing.sm,
          }}
        >
          1 単語あたり 5 秒程度。
        </Text>

        {autoDismiss ? (
          <Text
            testID="review-intro-autodismiss"
            accessibilityLiveRegion="polite"
            style={{
              color: theme.colors.fg.muted,
              fontSize: theme.typography.caption.size,
              lineHeight: theme.typography.caption.lineHeight,
              textAlign: 'center',
              marginTop: theme.spacing.lg,
            }}
          >
            {remainingSec} 秒後に自動的にスキップ
          </Text>
        ) : null}
      </View>

      <View style={[styles.footer, { paddingHorizontal: theme.spacing.lg }]}>
        <Button
          label="はじめる"
          variant="primary"
          size="lg"
          fullWidth
          onPress={onStart}
          testID="review-intro-start"
        />
        <View style={{ height: 12 }} />
        <Button
          label="あとで（スキップ）"
          variant="ghost"
          size="lg"
          fullWidth
          onPress={onSkip}
          testID="review-intro-skip"
          accessibilityHint="単語のレビューをスキップしてサマリー画面に進みます"
        />
      </View>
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
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconWrap: {
    width: 64,
    height: 64,
    alignItems: 'center',
    justifyContent: 'center',
  },
  footer: {
    paddingBottom: 16,
  },
});
