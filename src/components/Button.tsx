import React, { useMemo } from 'react';
import {
  ActivityIndicator,
  Pressable,
  type PressableStateCallbackType,
  StyleSheet,
  Text,
  View,
  type ViewStyle,
  type TextStyle,
  type StyleProp,
} from 'react-native';

import { useTheme } from '@/theme';
import type { ColorTokens, ThemeTokens } from '@/theme';

/**
 * Button — components.md セクション 1
 *
 * variant / size / disabled / loading をサポート。
 * 色はすべて theme トークンから引き、ハードコードしない。
 */

export type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'danger' | 'success';
export type ButtonSize = 'sm' | 'md' | 'lg';

export interface ButtonProps {
  label: string;
  onPress?: () => void;
  variant?: ButtonVariant;
  size?: ButtonSize;
  disabled?: boolean;
  loading?: boolean;
  /** アクセシビリティ用ラベル（label と異なる文を読ませたい場合）。 */
  accessibilityLabel?: string;
  accessibilityHint?: string;
  testID?: string;
  /** 左に置くアイコン（ReactElement で受ける、外部依存を持たないため）。 */
  leftIcon?: React.ReactNode;
  /** 親で幅を伸ばしたいとき。 */
  fullWidth?: boolean;
  style?: StyleProp<ViewStyle>;
}

interface VariantPalette {
  bg: string;
  fg: string;
  border?: string;
}

function variantPalette(variant: ButtonVariant, colors: ColorTokens): VariantPalette {
  switch (variant) {
    case 'primary':
      return { bg: colors.accent.primary, fg: colors.fg.inverse };
    case 'secondary':
      return {
        bg: colors.surface.primary,
        fg: colors.accent.primary,
        border: colors.border.default,
      };
    case 'ghost':
      return { bg: 'transparent', fg: colors.accent.primary };
    case 'danger':
      return { bg: colors.danger, fg: colors.fg.inverse };
    case 'success':
      return { bg: colors.success, fg: colors.fg.inverse };
  }
}

interface SizeSpec {
  height: number;
  paddingH: number;
  fontSize: number;
}

function sizeSpec(size: ButtonSize, theme: ThemeTokens): SizeSpec {
  switch (size) {
    case 'sm':
      return { height: 36, paddingH: 12, fontSize: 13 };
    case 'md':
      return { height: 44, paddingH: 16, fontSize: theme.typography.bodyStrong.size };
    case 'lg':
      return { height: 52, paddingH: 20, fontSize: theme.typography.h3.size };
  }
}

export function Button(props: ButtonProps): React.ReactElement {
  const {
    label,
    onPress,
    variant = 'primary',
    size = 'md',
    disabled = false,
    loading = false,
    accessibilityLabel,
    accessibilityHint,
    testID,
    leftIcon,
    fullWidth,
    style,
  } = props;
  const { theme } = useTheme();

  const palette = useMemo(() => variantPalette(variant, theme.colors), [variant, theme.colors]);
  const spec = useMemo(() => sizeSpec(size, theme), [size, theme]);

  const isInactive = disabled || loading;

  const containerStyle = (state: PressableStateCallbackType): StyleProp<ViewStyle> => [
    styles.container,
    {
      backgroundColor: palette.bg,
      borderColor: palette.border ?? 'transparent',
      borderWidth: palette.border ? 1 : 0,
      borderRadius: theme.radius.md,
      height: spec.height,
      paddingHorizontal: spec.paddingH,
      opacity: isInactive ? 0.4 : 1,
    },
    // RN 0.81 (Fabric) では style.transform に undefined を渡すと null 化されて
    // _validateTransforms が落ちる。押下時のみ transform キーを含むサブスタイルを差し込む。
    state.pressed && !isInactive ? styles.pressed : null,
    fullWidth ? styles.fullWidth : null,
    style,
  ];

  const textStyle: StyleProp<TextStyle> = [
    styles.label,
    {
      color: palette.fg,
      fontSize: spec.fontSize,
      fontWeight: '600',
    },
  ];

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? label}
      accessibilityHint={accessibilityHint}
      accessibilityState={{ disabled: isInactive, busy: loading }}
      onPress={isInactive ? undefined : onPress}
      disabled={isInactive}
      testID={testID}
      hitSlop={{ top: 4, bottom: 4, left: 4, right: 4 }}
      style={containerStyle}
    >
      <View style={styles.row} pointerEvents="none">
        {leftIcon ? <View style={styles.icon}>{leftIcon}</View> : null}
        <Text style={textStyle} numberOfLines={1}>
          {label}
        </Text>
        {loading ? (
          <ActivityIndicator
            testID={testID ? `${testID}-spinner` : undefined}
            color={palette.fg}
            style={styles.spinner}
            size="small"
          />
        ) : null}
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    justifyContent: 'center',
    minWidth: 64,
  },
  fullWidth: {
    alignSelf: 'stretch',
  },
  pressed: {
    transform: [{ scale: 0.98 }],
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  label: {
    textAlign: 'center',
  },
  icon: {
    marginRight: 8,
  },
  spinner: {
    marginLeft: 8,
  },
});
