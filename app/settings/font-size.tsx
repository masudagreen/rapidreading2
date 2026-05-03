/**
 * フォントサイズ設定（screens.md 3.6）
 *
 * S / M / L のラジオ選択 + 各サイズのプレビュー。
 */

import { router } from 'expo-router';
import React, { useEffect, useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { AppHeader, Button, SafeAreaContainer } from '@/components';
import {
  DEFAULT_READING_SETTINGS,
  loadReadingSettings,
  saveReadingSettings,
  type FontSize,
} from '@/modules/reading/settings';
import { getDefaultStorageAdapter } from '@/platform/storage';
import { trainingFontSize, useTheme } from '@/theme';

const OPTIONS: { value: FontSize; label: string }[] = [
  { value: 'S', label: 'S（小）' },
  { value: 'M', label: 'M（中）' },
  { value: 'L', label: 'L（大）' },
];

export default function FontSizeScreen(): React.ReactElement {
  const { theme } = useTheme();
  const storage = useMemo(() => getDefaultStorageAdapter(), []);
  const [value, setValue] = useState<FontSize>(DEFAULT_READING_SETTINGS.fontSize);

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      const settings = await loadReadingSettings(storage);
      if (!cancelled) setValue(settings.fontSize);
    })();
    return () => {
      cancelled = true;
    };
  }, [storage]);

  const handleSelect = (next: FontSize): void => {
    setValue(next);
    void (async () => {
      const settings = await loadReadingSettings(storage);
      await saveReadingSettings(storage, { ...settings, fontSize: next });
    })();
  };

  const handleDone = (): void => {
    if (router.canGoBack()) router.back();
    else router.replace('/(tabs)/settings' as never);
  };

  return (
    <SafeAreaContainer edges={['top', 'left', 'right']} testID="font-size-root">
      <AppHeader title="フォントサイズ" onBack={handleDone} testID="font-size-header" />
      <ScrollView
        contentContainerStyle={[styles.scroll, { padding: theme.spacing.lg, paddingBottom: theme.spacing['3xl'] }]}
      >
        <Text
          style={{
            color: theme.colors.fg.secondary,
            fontSize: theme.typography.body.size,
            lineHeight: theme.typography.body.lineHeight,
            marginBottom: theme.spacing.lg,
          }}
        >
          訓練画面の文節サイズです。実際の表示で確認できます。
        </Text>

        {OPTIONS.map((opt) => (
          <Pressable
            key={opt.value}
            accessibilityRole="radio"
            accessibilityLabel={`フォントサイズ ${opt.label}、訓練文が ${trainingFontSize.rsvp[opt.value]} ポイントで表示されます`}
            accessibilityState={{ selected: value === opt.value }}
            onPress={() => handleSelect(opt.value)}
            testID={`font-size-row-${opt.value}`}
            style={({ pressed }) => [
              styles.row,
              {
                paddingVertical: theme.spacing.md,
                paddingHorizontal: theme.spacing.md,
                borderRadius: theme.radius.md,
                backgroundColor: pressed ? theme.colors.bg.secondary : 'transparent',
                borderBottomWidth: StyleSheet.hairlineWidth,
                borderBottomColor: theme.colors.border.subtle,
              },
            ]}
          >
            <View style={styles.radioOuter}>
              <View
                style={[
                  styles.radioInner,
                  {
                    borderColor:
                      value === opt.value
                        ? theme.colors.accent.primary
                        : theme.colors.border.default,
                  },
                ]}
              >
                {value === opt.value ? (
                  <View
                    style={[
                      styles.radioDot,
                      { backgroundColor: theme.colors.accent.primary },
                    ]}
                  />
                ) : null}
              </View>
            </View>
            <View style={{ flex: 1 }}>
              <Text
                style={{
                  color: theme.colors.fg.primary,
                  fontSize: theme.typography.body.size,
                  lineHeight: theme.typography.body.lineHeight,
                  fontWeight: '500',
                }}
              >
                {opt.label}
              </Text>
              <Text
                aria-hidden
                style={{
                  color: theme.colors.fg.secondary,
                  fontSize: trainingFontSize.rsvp[opt.value],
                  lineHeight: trainingFontSize.rsvp[opt.value] * 1.4,
                  marginTop: 6,
                  fontWeight: '700',
                }}
              >
                これは見本です
              </Text>
            </View>
          </Pressable>
        ))}

        <View style={{ height: theme.spacing['2xl'] }} />
        <Button label="完了" variant="primary" size="lg" fullWidth onPress={handleDone} testID="font-size-done" />
      </ScrollView>
    </SafeAreaContainer>
  );
}

const styles = StyleSheet.create({
  scroll: { flexGrow: 1 },
  row: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    minHeight: 56,
  },
  radioOuter: {
    width: 32,
    height: 32,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 8,
    marginTop: 4,
  },
  radioInner: {
    width: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  radioDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
  },
});
