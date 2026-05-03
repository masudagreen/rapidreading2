import { Tabs } from 'expo-router';
import React from 'react';
import { Platform, StyleSheet, Text } from 'react-native';

import { useTheme } from '@/theme';

/**
 * Tabs レイアウト — components.md 13 のボトムナビ
 *
 * 3 タブ：ホーム / 進捗 / 設定（screens.md 1.2 / 1.3 / 1.4）
 *
 * Sprint 1 ではアイコンを emoji フォールバックで表現（外部依存を増やさない）。
 * Sprint 7 で `@expo/vector-icons` 導入時に Ionicons へ置換可能。
 */

function TabIcon({
  symbol,
  color,
  testID,
}: {
  symbol: string;
  color: string;
  testID?: string;
}): React.ReactElement {
  return (
    <Text
      testID={testID}
      style={[styles.icon, { color }]}
      accessible={false}
      aria-hidden
    >
      {symbol}
    </Text>
  );
}

export default function TabsLayout(): React.ReactElement {
  const { theme } = useTheme();
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: theme.colors.accent.primary,
        tabBarInactiveTintColor: theme.colors.fg.secondary,
        tabBarStyle: {
          backgroundColor: theme.colors.surface.primary,
          borderTopColor: theme.colors.border.subtle,
          borderTopWidth: StyleSheet.hairlineWidth,
          // Web ではタブバー高さを揃えやすいよう min height を明示
          ...(Platform.OS === 'web' ? { height: 64 } : null),
        },
        tabBarLabelStyle: {
          fontSize: theme.typography.caption.size,
          lineHeight: theme.typography.caption.lineHeight,
        },
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: 'ホーム',
          tabBarAccessibilityLabel: 'ホームタブ',
          tabBarIcon: ({ color }) => (
            <TabIcon symbol="🏠" color={color} testID="tab-icon-home" />
          ),
        }}
      />
      <Tabs.Screen
        name="progress"
        options={{
          title: '進捗',
          tabBarAccessibilityLabel: '進捗タブ',
          tabBarIcon: ({ color }) => (
            <TabIcon symbol="📊" color={color} testID="tab-icon-progress" />
          ),
        }}
      />
      <Tabs.Screen
        name="settings"
        options={{
          title: '設定',
          tabBarAccessibilityLabel: '設定タブ',
          tabBarIcon: ({ color }) => (
            <TabIcon symbol="⚙" color={color} testID="tab-icon-settings" />
          ),
        }}
      />
    </Tabs>
  );
}

const styles = StyleSheet.create({
  icon: {
    fontSize: 22,
    lineHeight: 24,
    textAlign: 'center',
  },
});
