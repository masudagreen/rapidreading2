/**
 * Stepper — components.md（数値の増減）
 *
 * - [-] 値 [+] のシンプルなステッパー
 * - 単位は外側で表示
 */

import React from 'react';
import { Pressable, type PressableStateCallbackType, StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';

import { useTheme } from '@/theme';

export interface StepperProps {
  value: number;
  /** 最小値・最大値を超えたら disabled。 */
  min?: number;
  max?: number;
  step?: number;
  /** 表示用フォーマッタ。例：(v) => `${v} CPM` */
  format?: (value: number) => string;
  onChange: (next: number) => void;
  /** スクリーンリーダー読み上げ用。例：'CPM' */
  unitLabel?: string;
  testID?: string;
  style?: StyleProp<ViewStyle>;
}

export function Stepper(props: StepperProps): React.ReactElement {
  const {
    value,
    min = -Infinity,
    max = Infinity,
    step = 1,
    format,
    onChange,
    unitLabel,
    testID,
    style,
  } = props;
  const { theme } = useTheme();

  const decDisabled = value - step < min;
  const incDisabled = value + step > max;

  const buttonStyle =
    (disabled: boolean) =>
    (state: PressableStateCallbackType): StyleProp<ViewStyle> => [
      styles.button,
      {
        width: 44,
        height: 44,
        borderRadius: theme.radius.md,
        backgroundColor: theme.colors.surface.primary,
        borderWidth: 1,
        borderColor: theme.colors.border.default,
        opacity: disabled ? 0.4 : state.pressed ? 0.7 : 1,
      },
    ];

  const display = format ? format(value) : String(value);

  return (
    <View testID={testID} style={[styles.row, style]}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${unitLabel ?? '値'} を ${step} 減らす`}
        accessibilityState={{ disabled: decDisabled }}
        disabled={decDisabled}
        onPress={() => onChange(value - step)}
        testID={testID ? `${testID}-dec` : undefined}
        style={buttonStyle(decDisabled)}
      >
        <Text style={[styles.symbol, { color: theme.colors.fg.primary }]}>−</Text>
      </Pressable>
      <View style={styles.valueWrap}>
        <Text
          accessibilityRole="text"
          accessibilityLabel={`現在値 ${display}`}
          style={{
            color: theme.colors.fg.primary,
            fontSize: theme.typography.h2.size,
            lineHeight: theme.typography.h2.lineHeight,
            fontWeight: theme.typography.h2.weight,
            textAlign: 'center',
          }}
          testID={testID ? `${testID}-value` : undefined}
        >
          {display}
        </Text>
      </View>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${unitLabel ?? '値'} を ${step} 増やす`}
        accessibilityState={{ disabled: incDisabled }}
        disabled={incDisabled}
        onPress={() => onChange(value + step)}
        testID={testID ? `${testID}-inc` : undefined}
        style={buttonStyle(incDisabled)}
      >
        <Text style={[styles.symbol, { color: theme.colors.fg.primary }]}>＋</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  button: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  symbol: {
    fontSize: 24,
    lineHeight: 24,
    fontWeight: '600',
  },
  valueWrap: {
    minWidth: 120,
    paddingHorizontal: 16,
    alignItems: 'center',
  },
});
