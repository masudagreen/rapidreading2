import React from 'react';
import {
  Pressable,
  type PressableStateCallbackType,
  StyleSheet,
  type StyleProp,
  type ViewStyle,
} from 'react-native';

import { useTheme } from '@/theme';

/**
 * IconButton — components.md セクション 1.5
 *
 * - 常に 44×44 のヒットエリアを確保
 * - children に Icon コンポーネントを渡す（@expo/vector-icons や自前 SVG）
 * - accessibilityLabel 必須
 */

export interface IconButtonProps {
  /** Icon を子要素として受ける（外部依存を避けるため）。 */
  children: React.ReactNode;
  onPress?: () => void;
  /** 必須。スクリーンリーダー用。 */
  accessibilityLabel: string;
  accessibilityHint?: string;
  disabled?: boolean;
  testID?: string;
  /** タップ領域内側に背景を出す（toolbar 等）。既定 false。 */
  withBackground?: boolean;
  size?: 'sm' | 'md';
  style?: StyleProp<ViewStyle>;
}

export function IconButton(props: IconButtonProps): React.ReactElement {
  const {
    children,
    onPress,
    accessibilityLabel,
    accessibilityHint,
    disabled = false,
    testID,
    withBackground = false,
    size = 'md',
    style,
  } = props;

  const { theme } = useTheme();
  const dim = size === 'sm' ? 36 : 44;

  const containerStyle = (state: PressableStateCallbackType): StyleProp<ViewStyle> => [
    styles.base,
    {
      width: dim,
      height: dim,
      borderRadius: theme.radius.md,
      backgroundColor: withBackground ? theme.colors.surface.primary : 'transparent',
      opacity: disabled ? 0.4 : state.pressed ? 0.6 : 1,
    },
    style,
  ];

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      accessibilityHint={accessibilityHint}
      accessibilityState={{ disabled }}
      onPress={disabled ? undefined : onPress}
      disabled={disabled}
      testID={testID}
      hitSlop={{ top: 6, bottom: 6, left: 6, right: 6 }}
      style={containerStyle}
    >
      {children}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: {
    alignItems: 'center',
    justifyContent: 'center',
  },
});
