/**
 * ToggleSwitch — components.md（ON / OFF 切替）
 *
 * RN の標準 Switch はプラットフォーム毎に見た目が大きく違うため、
 * カスタム実装で system.md のトークンに合わせる（ダークモードで馴染む）。
 */

import React from 'react';
import { Pressable, type PressableStateCallbackType, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

import { useTheme } from '@/theme';

export interface ToggleSwitchProps {
  value: boolean;
  onChange: (next: boolean) => void;
  accessibilityLabel: string;
  accessibilityHint?: string;
  testID?: string;
  disabled?: boolean;
  style?: StyleProp<ViewStyle>;
}

const TRACK_W = 48;
const TRACK_H = 28;
const KNOB = 22;
const PADDING = 3;

export function ToggleSwitch(props: ToggleSwitchProps): React.ReactElement {
  const {
    value,
    onChange,
    accessibilityLabel,
    accessibilityHint,
    testID,
    disabled = false,
    style,
  } = props;
  const { theme } = useTheme();

  const trackStyle = (state: PressableStateCallbackType): StyleProp<ViewStyle> => [
    styles.track,
    {
      backgroundColor: value ? theme.colors.accent.primary : theme.colors.border.default,
      opacity: disabled ? 0.4 : state.pressed ? 0.85 : 1,
    },
    style,
  ];

  return (
    <Pressable
      accessibilityRole="switch"
      accessibilityLabel={accessibilityLabel}
      accessibilityHint={accessibilityHint}
      accessibilityState={{ checked: value, disabled }}
      onPress={disabled ? undefined : () => onChange(!value)}
      disabled={disabled}
      testID={testID}
      style={trackStyle}
      hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
    >
      <View
        pointerEvents="none"
        style={[
          styles.knob,
          {
            backgroundColor: value ? theme.colors.fg.inverse : theme.colors.surface.primary,
            transform: [{ translateX: value ? TRACK_W - KNOB - PADDING : PADDING }],
          },
        ]}
      />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  track: {
    width: TRACK_W,
    height: TRACK_H,
    borderRadius: TRACK_H / 2,
    justifyContent: 'center',
  },
  knob: {
    position: 'absolute',
    top: PADDING,
    width: KNOB,
    height: KNOB,
    borderRadius: KNOB / 2,
  },
});
