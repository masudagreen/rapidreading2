import React from 'react';
import {
  Pressable,
  type PressableStateCallbackType,
  StyleSheet,
  View,
  type StyleProp,
  type ViewStyle,
} from 'react-native';

import { elevationStyle, useTheme } from '@/theme';

/**
 * Card — components.md セクション 2
 *
 * - 背景：surface.primary
 * - 角丸：radius.lg
 * - パディング：space.lg
 * - シャドウ：ライトは elev.1 / ダークは border.subtle 1px
 * - interactive=true なら pressed 状態（scale 0.99 / opacity 0.95）
 * - selected=true なら左 4px の accent.primary バー
 */

export interface CardProps {
  children: React.ReactNode;
  interactive?: boolean;
  onPress?: () => void;
  selected?: boolean;
  accessibilityLabel?: string;
  accessibilityHint?: string;
  accessibilityRole?: 'button' | 'summary' | 'none';
  testID?: string;
  style?: StyleProp<ViewStyle>;
}

export function Card(props: CardProps): React.ReactElement {
  const {
    children,
    interactive = false,
    onPress,
    selected = false,
    accessibilityLabel,
    accessibilityHint,
    accessibilityRole,
    testID,
    style,
  } = props;

  const { theme, mode } = useTheme();

  const baseStyle: StyleProp<ViewStyle> = [
    styles.base,
    {
      backgroundColor: theme.colors.surface.primary,
      borderRadius: theme.radius.lg,
      padding: theme.spacing.lg,
    },
    mode === 'dark'
      ? { borderWidth: 1, borderColor: theme.colors.border.subtle }
      : elevationStyle(theme.elevation['1']),
    selected
      ? {
          borderLeftWidth: 4,
          borderLeftColor: theme.colors.accent.primary,
        }
      : null,
    style,
  ];

  if (interactive) {
    const pressableStyle = (state: PressableStateCallbackType): StyleProp<ViewStyle> => [
      baseStyle,
      state.pressed
        ? ({
            opacity: 0.95,
            transform: [{ scale: 0.99 }],
          } as ViewStyle)
        : null,
    ];
    return (
      <Pressable
        onPress={onPress}
        accessibilityRole={accessibilityRole ?? 'button'}
        accessibilityLabel={accessibilityLabel}
        accessibilityHint={accessibilityHint}
        testID={testID}
        style={pressableStyle}
      >
        {children}
      </Pressable>
    );
  }

  return (
    <View
      accessibilityLabel={accessibilityLabel}
      accessibilityHint={accessibilityHint}
      accessibilityRole={accessibilityRole}
      testID={testID}
      style={baseStyle}
    >
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  base: {
    // 細部はインライン側に寄せている（テーマ依存値が多いため）。
  },
});
