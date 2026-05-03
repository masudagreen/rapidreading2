import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import React from 'react';
import { useColorScheme } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import * as vocabulary from '@/modules/vocabulary';
import { getDefaultSpeakAdapter } from '@/platform/speak';
import { getDefaultStorageAdapter } from '@/platform/storage';
import { ThemeProvider, useTheme } from '@/theme';
import { ensureWebGlobalStyles } from '@/theme/webGlobalStyles';

/**
 * ルートレイアウト
 *
 * - SafeAreaProvider をアプリ最上位に置く（react-native-safe-area-context）
 * - ThemeProvider に永続化アダプタとシステムカラースキームを注入
 * - vocabulary モジュールへ StorageAdapter / SpeakAdapter を DI（Sprint 2）
 *   起動時に hydrate（保存された設定・進捗を復元）
 */

function ThemedStack(): React.ReactElement {
  const { theme, mode } = useTheme();
  return (
    <>
      <StatusBar style={mode === 'dark' ? 'light' : 'dark'} />
      <Stack
        screenOptions={{
          headerStyle: { backgroundColor: theme.colors.bg.primary },
          headerTintColor: theme.colors.fg.primary,
          headerTitleStyle: {
            fontWeight: '700',
            color: theme.colors.fg.primary,
          },
          headerShadowVisible: false,
          contentStyle: { backgroundColor: theme.colors.bg.primary },
        }}
      >
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        <Stack.Screen
          name="settings/toeic-level"
          options={{
            // 画面内に AppHeader を持つので Stack のデフォルトヘッダーは抑止
            headerShown: false,
            presentation: 'card',
          }}
        />
        <Stack.Screen
          name="settings/font-size"
          options={{
            headerShown: false,
            presentation: 'card',
          }}
        />
        <Stack.Screen
          name="settings/data"
          options={{
            headerShown: false,
            presentation: 'card',
          }}
        />
        <Stack.Screen
          name="settings/about"
          options={{
            headerShown: false,
            presentation: 'card',
          }}
        />
        <Stack.Screen
          name="session/build"
          options={{
            headerShown: false,
            presentation: 'card',
          }}
        />
        <Stack.Screen
          name="dev/vocab-debug"
          options={{
            headerShown: false,
            presentation: 'card',
          }}
        />
        <Stack.Screen
          name="training"
          options={{
            // 訓練グループ全体をミニマル化。配下のサブルートのヘッダー制御は
            // app/training/_layout.tsx に委譲する。
            headerShown: false,
            presentation: 'card',
          }}
        />
      </Stack>
    </>
  );
}

export default function RootLayout(): React.ReactElement {
  const systemScheme = useColorScheme();
  const storage = React.useMemo(() => getDefaultStorageAdapter(), []);
  const speak = React.useMemo(() => getDefaultSpeakAdapter(), []);

  // vocabulary モジュールへ DI して hydrate（一度だけ）
  const hydratedRef = React.useRef(false);
  React.useEffect(() => {
    if (hydratedRef.current) return;
    hydratedRef.current = true;
    ensureWebGlobalStyles();
    vocabulary.setStorageAdapter(storage);
    vocabulary.setSpeakAdapter(speak);
    void vocabulary.hydrate();
  }, [storage, speak]);

  return (
    <SafeAreaProvider>
      <ThemeProvider
        initialPreference="dark"
        systemColorScheme={systemScheme === 'light' ? 'light' : 'dark'}
        storage={storage}
      >
        <ThemedStack />
      </ThemeProvider>
    </SafeAreaProvider>
  );
}
