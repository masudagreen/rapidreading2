import React from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { useTheme } from '@/theme';

/**
 * EmptyState — components.md セクション 16
 *
 * 進捗タブ等で「まだデータがありません」を表示するための共通コンポーネント。
 * Sprint 1 ではアイコン枠は emoji フォールバック（外部依存を増やさないため）。
 * Sprint 7 で `@expo/vector-icons` 導入時に SVG アイコンに置換可能。
 */

export interface EmptyStateProps {
  iconText?: string;
  title: string;
  description?: string;
  cta?: React.ReactNode;
  testID?: string;
}

export function EmptyState(props: EmptyStateProps): React.ReactElement {
  const { iconText = '📊', title, description, cta, testID } = props;
  const { theme } = useTheme();

  return (
    <View style={styles.container} testID={testID}>
      <View
        style={[
          styles.iconBox,
          {
            backgroundColor: theme.colors.bg.secondary,
            borderRadius: theme.radius.lg,
          },
        ]}
        accessible={false}
      >
        <Text style={styles.icon}>{iconText}</Text>
      </View>
      <Text
        style={{
          color: theme.colors.fg.primary,
          fontSize: theme.typography.h3.size,
          lineHeight: theme.typography.h3.lineHeight,
          fontWeight: theme.typography.h3.weight,
          marginTop: theme.spacing.xl,
          textAlign: 'center',
        }}
        accessibilityRole="header"
      >
        {title}
      </Text>
      {description ? (
        <Text
          style={{
            color: theme.colors.fg.secondary,
            fontSize: theme.typography.body.size,
            lineHeight: theme.typography.body.lineHeight,
            marginTop: theme.spacing.sm,
            textAlign: 'center',
            maxWidth: 320,
          }}
        >
          {description}
        </Text>
      ) : null}
      {cta ? <View style={{ marginTop: theme.spacing.xl }}>{cta}</View> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 48,
    paddingHorizontal: 16,
  },
  iconBox: {
    width: 64,
    height: 64,
    alignItems: 'center',
    justifyContent: 'center',
  },
  icon: {
    fontSize: 32,
    lineHeight: 40,
  },
});
