/**
 * 連続日数バッジ（screens.md 7.6 / 機能 15）
 *
 * 火🔥 + 数値 + サブメッセージ。
 */

import React from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { useTheme } from '@/theme';

export interface StreakBadgeProps {
  days: number;
  testID?: string;
}

export function StreakBadge(props: StreakBadgeProps): React.ReactElement {
  const { days, testID } = props;
  const { theme } = useTheme();
  const message =
    days === 0
      ? '今日から始めよう！'
      : days === 1
        ? '今日のセッション完了！'
        : '今日も訓練しよう！';
  return (
    <View
      testID={testID}
      accessibilityLabel={`連続 ${days} 日、${message}`}
      style={[
        styles.card,
        {
          backgroundColor: theme.colors.surface.primary,
          borderColor: theme.colors.border.subtle,
          borderRadius: theme.radius.lg,
          padding: theme.spacing.lg,
        },
      ]}
    >
      <View style={styles.row}>
        <Text
          aria-hidden
          style={{
            fontSize: 28,
            lineHeight: 32,
            marginRight: theme.spacing.md,
          }}
        >
          🔥
        </Text>
        <View style={{ flex: 1 }}>
          <Text
            style={{
              color: theme.colors.fg.muted,
              fontSize: theme.typography.caption.size,
              lineHeight: theme.typography.caption.lineHeight,
            }}
          >
            連続日数
          </Text>
          <Text
            testID={testID ? `${testID}-value` : undefined}
            style={{
              color: theme.colors.accent.primary,
              fontSize: theme.typography.h1.size,
              lineHeight: theme.typography.h1.lineHeight,
              fontWeight: theme.typography.h1.weight,
            }}
          >
            {days} 日
          </Text>
          <Text
            style={{
              color: theme.colors.fg.secondary,
              fontSize: theme.typography.caption.size,
              lineHeight: theme.typography.caption.lineHeight,
              marginTop: 2,
            }}
          >
            {message}
          </Text>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderWidth: 1,
    width: '100%',
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
  },
});
