/**
 * TargetModeSelector — components.md セクション 25（v1.1 新規）
 *
 * 機能 6（眼筋トレ）/ 機能 20（視点追従）の Setup で使う「ターゲット種別」3 択。
 * SegmentedControl ベースだが、各セグメントにアイコン + ラベルを含む拡張版。
 *
 *   [ ●  マーク ][ Aa  英単語 ][ Aa+  英熟語 ]
 *
 * 機能 20 で `disabledModes: ["mark"]` を渡すとマークセグメントが無効化される。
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

export type TargetMode = 'mark' | 'word' | 'idiom';

export interface TargetModeSelectorProps {
  value: TargetMode;
  onChange: (value: TargetMode) => void;
  /** 機能 20 など、特定モードを無効化したい場合。 */
  disabledModes?: readonly TargetMode[];
  testID?: string;
  style?: StyleProp<ViewStyle>;
}

interface ModeMeta {
  value: TargetMode;
  label: string;
  /** ASCII グリフ（小さめ）。a11y には読ませない。 */
  glyph: string;
  accessibilityLabel: string;
  accessibilityHint?: string;
}

const MODE_META: readonly ModeMeta[] = [
  {
    value: 'mark',
    label: 'マーク',
    glyph: '●',
    accessibilityLabel: 'マーク、ターゲットを丸印で表示',
    accessibilityHint: '眼筋を動かす基本モード。訓練後にレビュー画面は表示されません',
  },
  {
    value: 'word',
    label: '英単語',
    glyph: 'Aa',
    accessibilityLabel: '英単語、TOEIC レベル別の英単語をターゲットに表示',
    accessibilityHint: 'このモードでは訓練後にレビュー画面が表示されます',
  },
  {
    value: 'idiom',
    label: '英熟語',
    glyph: 'Aa+',
    accessibilityLabel: '英熟語、TOEIC レベル別の英熟語をターゲットに表示',
    accessibilityHint: 'このモードでは訓練後にレビュー画面が表示されます',
  },
];

export function TargetModeSelector(
  props: TargetModeSelectorProps,
): React.ReactElement {
  const { value, onChange, disabledModes, testID, style } = props;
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
      {MODE_META.map((meta) => {
        const selected = meta.value === value;
        const isDisabled = disabledModes?.includes(meta.value) === true;
        const segTestId = `${testID ?? 'target-mode'}-${meta.value}`;
        return (
          <Pressable
            key={meta.value}
            accessibilityRole={Platform.OS === 'web' ? 'tab' : 'button'}
            accessibilityLabel={meta.accessibilityLabel}
            accessibilityHint={meta.accessibilityHint}
            accessibilityState={{ selected, disabled: isDisabled }}
            disabled={isDisabled}
            onPress={() => onChange(meta.value)}
            testID={segTestId}
            style={({ pressed }) => [
              styles.segment,
              {
                backgroundColor: selected
                  ? theme.colors.surface.primary
                  : 'transparent',
                borderRadius: theme.radius.md - 2,
                opacity: isDisabled ? 0.4 : pressed ? 0.85 : 1,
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
                  fontSize: 16,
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
