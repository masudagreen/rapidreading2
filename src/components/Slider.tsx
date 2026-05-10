/**
 * Slider — `@react-native-community/slider`（MIT）の薄いラッパー（v1.3）。
 *
 * 公式コミュニティ製。React Native Web もサポート。
 * テーマトークンと統合し、min / max ラベルと現在値を下に表示する。
 */

import RNCSlider from '@react-native-community/slider';
import React from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { useTheme } from '@/theme';

export interface SliderProps {
  /** 現在の値。 */
  value: number;
  /** 最小値。 */
  min: number;
  /** 最大値。 */
  max: number;
  /** 刻み（既定 1）。 */
  step?: number;
  /** 値変更時に呼ばれる。 */
  onChange: (next: number) => void;
  /** 値表示（既定: そのまま）。例：v => `${v}×`。 */
  format?: (value: number) => string;
  testID?: string;
  accessibilityLabel?: string;
}

export function Slider(props: SliderProps): React.ReactElement {
  const {
    value,
    min,
    max,
    step = 1,
    onChange,
    format,
    testID,
    accessibilityLabel,
  } = props;
  const { theme } = useTheme();

  const fmt = (v: number): string => (format ? format(v) : `${v}`);

  return (
    <View testID={testID} style={styles.wrap}>
      <RNCSlider
        accessibilityLabel={accessibilityLabel}
        value={value}
        minimumValue={min}
        maximumValue={max}
        step={step}
        onValueChange={onChange}
        minimumTrackTintColor={theme.colors.accent.primary}
        maximumTrackTintColor={theme.colors.border.subtle}
        thumbTintColor={theme.colors.accent.primary}
        style={styles.slider}
      />
      <View style={styles.labels}>
        <Text
          style={{
            color: theme.colors.fg.muted,
            fontSize: theme.typography.caption.size,
            lineHeight: theme.typography.caption.lineHeight,
          }}
        >
          {fmt(min)}
        </Text>
        <Text
          style={{
            color: theme.colors.fg.primary,
            fontSize: theme.typography.body.size,
            lineHeight: theme.typography.body.lineHeight,
            fontWeight: '600',
          }}
        >
          {fmt(value)}
        </Text>
        <Text
          style={{
            color: theme.colors.fg.muted,
            fontSize: theme.typography.caption.size,
            lineHeight: theme.typography.caption.lineHeight,
          }}
        >
          {fmt(max)}
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    width: '100%',
    paddingVertical: 4,
  },
  slider: {
    width: '100%',
    height: 40,
  },
  labels: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 2,
  },
});
