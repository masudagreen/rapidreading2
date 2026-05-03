/**
 * VocabKindSelector — components.md セクション 27（v1.1 新規）
 *
 * 機能 20 視点追従訓練 Setup の「出題対象」3 択（単語 / 熟語 / 両方）。
 * 値は vocabulary Public API の `WordKindFilter` と一致。
 *
 *   [ Aa  単語 ][ Aa+  熟語 ][ Aa Aa+  両方 ]
 *
 * Sprint 9 ではコンポーネントだけ用意し、機能 20 の実装は Sprint 10。
 */

import React from 'react';
import {
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
  type StyleProp,
  type ViewStyle,
} from 'react-native';

import { elevationStyle, useTheme } from '@/theme';

export type VocabKindValue = 'word' | 'idiom' | 'any';

export interface VocabKindSelectorProps {
  value: VocabKindValue;
  onChange: (value: VocabKindValue) => void;
  /** 補助テキスト（条件説明など、画面側で別途表示する場合は省略可）。 */
  helperText?: string;
  testID?: string;
  style?: StyleProp<ViewStyle>;
}

interface KindMeta {
  value: VocabKindValue;
  label: string;
  glyph: string;
  accessibilityLabel: string;
  accessibilityHint?: string;
}

const KIND_META: readonly KindMeta[] = [
  {
    value: 'word',
    label: '単語',
    glyph: 'Aa',
    accessibilityLabel: '単語のみを出題対象',
    accessibilityHint: '設定中の TOEIC レベルから、単語のみが出題されます',
  },
  {
    value: 'idiom',
    label: '熟語',
    glyph: 'Aa+',
    accessibilityLabel: '熟語のみを出題対象',
    accessibilityHint: '設定中の TOEIC レベルから、熟語のみが出題されます',
  },
  {
    value: 'any',
    label: '両方',
    glyph: 'Aa Aa+',
    accessibilityLabel: '両方を出題対象、単語と熟語をミックスで出題',
    accessibilityHint: '設定中の TOEIC レベルから、単語と熟語の両方が出題されます',
  },
];

export function VocabKindSelector(
  props: VocabKindSelectorProps,
): React.ReactElement {
  const { value, onChange, helperText, testID, style } = props;
  const { theme, mode } = useTheme();

  return (
    <View style={style}>
      <View
        accessibilityRole={Platform.OS === 'web' ? 'tablist' : undefined}
        testID={testID}
        style={[
          styles.container,
          {
            backgroundColor: theme.colors.bg.secondary,
            borderRadius: theme.radius.md,
            padding: 2,
          },
        ]}
      >
        {KIND_META.map((meta) => {
          const selected = meta.value === value;
          const segTestId = `${testID ?? 'vocab-kind'}-${meta.value}`;
          return (
            <Pressable
              key={meta.value}
              accessibilityRole={Platform.OS === 'web' ? 'tab' : 'button'}
              accessibilityLabel={meta.accessibilityLabel}
              accessibilityHint={meta.accessibilityHint}
              accessibilityState={{ selected }}
              onPress={() => onChange(meta.value)}
              testID={segTestId}
              style={({ pressed }) => [
                styles.segment,
                {
                  backgroundColor: selected
                    ? theme.colors.surface.primary
                    : 'transparent',
                  borderRadius: theme.radius.md - 2,
                  opacity: pressed ? 0.85 : 1,
                },
                selected && mode === 'light' ? elevationStyle(theme.elevation['1']) : null,
              ]}
            >
              <View style={styles.row}>
                <Text
                  aria-hidden
                  accessibilityElementsHidden
                  importantForAccessibility="no"
                  style={{
                    color: selected
                      ? theme.colors.accent.primary
                      : theme.colors.fg.secondary,
                    fontSize: 14,
                    lineHeight: 18,
                    fontWeight: '700',
                    marginRight: 6,
                  }}
                >
                  {meta.glyph}
                </Text>
                <Text
                  style={{
                    color: selected
                      ? theme.colors.accent.primary
                      : theme.colors.fg.secondary,
                    fontSize: theme.typography.bodyStrong.size,
                    lineHeight: theme.typography.bodyStrong.lineHeight,
                    fontWeight: selected ? '600' : '400',
                    textAlign: 'center',
                  }}
                >
                  {meta.label}
                </Text>
              </View>
            </Pressable>
          );
        })}
      </View>
      {helperText ? (
        <Text
          accessibilityLiveRegion="polite"
          testID={testID ? `${testID}-helper` : undefined}
          style={{
            color: theme.colors.fg.muted,
            fontSize: theme.typography.caption.size,
            lineHeight: theme.typography.caption.lineHeight,
            marginTop: theme.spacing.xs,
          }}
        >
          {helperText}
        </Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    height: 48,
    width: '100%',
  },
  segment: {
    flex: 1,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 6,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
});
