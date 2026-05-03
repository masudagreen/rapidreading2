import { Stack } from 'expo-router';
import React from 'react';

import { useTheme } from '@/theme';

/**
 * 訓練ルート群のレイアウト。
 * Sprint 3：RSVP。Sprint 4：チャンク読み + プリセットセッションを追加。
 *
 * すべての訓練画面はミニマル原則のため Stack のヘッダーを表示しない。
 */
export default function TrainingLayout(): React.ReactElement {
  const { theme } = useTheme();
  return (
    <Stack
      screenOptions={{
        headerStyle: { backgroundColor: theme.colors.bg.primary },
        headerTintColor: theme.colors.fg.primary,
        headerShadowVisible: false,
        headerShown: false,
        contentStyle: { backgroundColor: theme.colors.bg.primary },
      }}
    >
      <Stack.Screen name="rsvp" options={{ headerShown: false }} />
      <Stack.Screen name="chunk" options={{ headerShown: false }} />
      <Stack.Screen name="preset/[id]" options={{ headerShown: false }} />
      <Stack.Screen name="eye" options={{ headerShown: false }} />
      <Stack.Screen name="tachist" options={{ headerShown: false }} />
      <Stack.Screen name="meta" options={{ headerShown: false }} />
      <Stack.Screen name="peripheral" options={{ headerShown: false }} />
      <Stack.Screen name="z-reading" options={{ headerShown: false }} />
      <Stack.Screen name="custom" options={{ headerShown: false }} />
      <Stack.Screen name="eye-trace" options={{ headerShown: false }} />
    </Stack>
  );
}
