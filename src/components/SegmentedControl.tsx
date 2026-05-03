import React from 'react';
import {
  Platform,
  Pressable,
  type PressableStateCallbackType,
  StyleSheet,
  Text,
  View,
  type StyleProp,
  type ViewStyle,
} from 'react-native';

import { elevationStyle, useTheme } from '@/theme';

/**
 * SegmentedControl — components.md セクション 7
 *
 * 「ダーク / ライト / システム連動」のような択一切替に使う。
 *
 * ジェネリックの代わりに value: string で受け、呼び出し側で as キャストする方針。
 * （実装シンプル化と Web/Native 共通動作のため）
 */

export interface SegmentedOption {
  value: string;
  label: string;
  accessibilityLabel?: string;
  accessibilityHint?: string;
}

export interface SegmentedControlProps {
  options: readonly SegmentedOption[];
  value: string;
  onChange: (value: string) => void;
  testID?: string;
  /** 親要素で幅を制限したいとき。 */
  style?: StyleProp<ViewStyle>;
}

export function SegmentedControl(props: SegmentedControlProps): React.ReactElement {
  const { options, value, onChange, testID, style } = props;
  const { theme, mode } = useTheme();

  return (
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
        style,
      ]}
    >
      {options.map((opt) => {
        const selected = opt.value === value;
        const segStyle = (state: PressableStateCallbackType): StyleProp<ViewStyle> => [
          styles.segment,
          {
            backgroundColor: selected ? theme.colors.surface.primary : 'transparent',
            borderRadius: theme.radius.md - 2,
            opacity: state.pressed ? 0.85 : 1,
          },
          selected && mode === 'light' ? elevationStyle(theme.elevation['1']) : null,
        ];

        return (
          <Pressable
            key={opt.value}
            accessibilityRole={Platform.OS === 'web' ? 'tab' : 'button'}
            accessibilityLabel={opt.accessibilityLabel ?? opt.label}
            accessibilityHint={opt.accessibilityHint}
            accessibilityState={{ selected }}
            onPress={() => onChange(opt.value)}
            testID={`${testID ?? 'segmented'}-${opt.value}`}
            style={segStyle}
          >
            <Text
              style={{
                color: selected
                  ? theme.colors.fg.primary
                  : theme.colors.fg.secondary,
                fontSize: theme.typography.bodyStrong.size,
                lineHeight: theme.typography.bodyStrong.lineHeight,
                fontWeight: selected ? '600' : '400',
                textAlign: 'center',
              }}
            >
              {opt.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    height: 36,
    width: '100%',
  },
  segment: {
    flex: 1,
    height: 32,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 8,
  },
});
