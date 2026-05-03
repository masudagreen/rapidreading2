import React from 'react';
import {
  Pressable,
  type PressableStateCallbackType,
  StyleSheet,
  Text,
  View,
  type StyleProp,
  type ViewStyle,
} from 'react-native';

import { useTheme } from '@/theme';

/**
 * ListItem — components.md セクション 3
 *
 * 設定画面・進捗画面などで使うリスト 1 行。
 */

export interface ListItemProps {
  title: string;
  subtitle?: string;
  /** 右端のスロット（chevron / トグル / バッジ）。 */
  rightSlot?: React.ReactNode;
  onPress?: () => void;
  disabled?: boolean;
  accessibilityLabel?: string;
  accessibilityHint?: string;
  testID?: string;
  /** 区切り線を描画するか（既定 true）。 */
  divider?: boolean;
  style?: StyleProp<ViewStyle>;
}

export function ListItem(props: ListItemProps): React.ReactElement {
  const {
    title,
    subtitle,
    rightSlot,
    onPress,
    disabled = false,
    accessibilityLabel,
    accessibilityHint,
    testID,
    divider = true,
    style,
  } = props;
  const { theme } = useTheme();

  const isInteractive = typeof onPress === 'function';

  const containerStyle = (state: PressableStateCallbackType): StyleProp<ViewStyle> => [
    styles.container,
    {
      paddingHorizontal: theme.spacing.lg,
      paddingVertical: theme.spacing.md,
      borderBottomWidth: divider ? StyleSheet.hairlineWidth : 0,
      borderBottomColor: theme.colors.border.subtle,
      backgroundColor:
        isInteractive && state.pressed
          ? theme.colors.bg.secondary
          : 'transparent',
      opacity: disabled ? 0.4 : 1,
    },
    style,
  ];

  const content = (
    <View style={styles.row}>
      <View style={styles.textBlock}>
        <Text
          numberOfLines={1}
          style={{
            color: theme.colors.fg.primary,
            fontSize: theme.typography.body.size,
            lineHeight: theme.typography.body.lineHeight,
            fontWeight: '500',
          }}
        >
          {title}
        </Text>
        {subtitle ? (
          <Text
            numberOfLines={1}
            style={{
              color: theme.colors.fg.muted,
              fontSize: theme.typography.caption.size,
              lineHeight: theme.typography.caption.lineHeight,
              marginTop: 2,
            }}
          >
            {subtitle}
          </Text>
        ) : null}
      </View>
      {rightSlot ? <View style={styles.right}>{rightSlot}</View> : null}
    </View>
  );

  if (isInteractive) {
    return (
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={accessibilityLabel ?? title}
        accessibilityHint={accessibilityHint}
        accessibilityState={{ disabled }}
        onPress={disabled ? undefined : onPress}
        disabled={disabled}
        testID={testID}
        style={containerStyle}
      >
        {content}
      </Pressable>
    );
  }

  return (
    <View
      accessibilityLabel={accessibilityLabel}
      testID={testID}
      style={containerStyle({ pressed: false } as PressableStateCallbackType)}
    >
      {content}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    minHeight: 56,
    justifyContent: 'center',
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  textBlock: {
    flex: 1,
    paddingRight: 12,
  },
  right: {
    alignItems: 'flex-end',
    justifyContent: 'center',
  },
});
