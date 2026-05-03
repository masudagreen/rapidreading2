/**
 * MiniProgressBar — components.md セクション 28（v1.1 新規）
 *
 * ResumeFromCard / サンプル文 Sheet などで使う、小さな既読率インジケータ。
 * 通常の ProgressBar の縮小版（高さ 4px、両端丸）。
 */

import React from 'react';
import { StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';

import { useTheme } from '@/theme';

export interface MiniProgressBarProps {
  /** 進捗率（0..1）。0 未満や 1 超は自動でクランプされる。 */
  value: number;
  /** 右端に「13%」テキストを表示するか（既定 true）。 */
  showPercent?: boolean;
  /** カスタム幅。未指定なら親いっぱい。 */
  style?: StyleProp<ViewStyle>;
  /** スクリーンリーダー用ラベル。親で説明済みなら明示無効化したい場合は空文字を渡す。 */
  accessibilityLabel?: string;
  testID?: string;
}

/** ratio を 0..1 にクランプ。 */
function clampRatio(value: number): number {
  if (!Number.isFinite(value)) return 0;
  if (value <= 0) return 0;
  if (value >= 1) return 1;
  return value;
}

export function MiniProgressBar(props: MiniProgressBarProps): React.ReactElement {
  const { value, showPercent = true, style, accessibilityLabel, testID } = props;
  const { theme } = useTheme();

  const ratio = clampRatio(value);
  const percent = Math.round(ratio * 100);
  const widthStr = `${percent}%` as `${number}%`;

  // accessibilityLabel を空文字で渡された場合は SR 読み上げを抑止
  const srLabel =
    accessibilityLabel === undefined
      ? `${percent} パーセント完了`
      : accessibilityLabel;

  return (
    <View
      accessibilityRole={srLabel ? 'progressbar' : undefined}
      accessibilityValue={
        srLabel
          ? { now: percent, min: 0, max: 100, text: srLabel }
          : undefined
      }
      accessibilityLabel={srLabel || undefined}
      testID={testID}
      style={[styles.row, style]}
    >
      <View
        style={[
          styles.track,
          { backgroundColor: theme.colors.border.subtle, borderRadius: theme.radius.pill },
        ]}
        testID={testID ? `${testID}-track` : undefined}
      >
        <View
          style={[
            styles.bar,
            {
              width: widthStr,
              backgroundColor: theme.colors.accent.primary,
              borderRadius: theme.radius.pill,
            },
          ]}
          testID={testID ? `${testID}-fill` : undefined}
        />
      </View>
      {showPercent ? (
        <Text
          accessibilityElementsHidden
          importantForAccessibility="no"
          style={{
            color: theme.colors.fg.secondary,
            fontSize: theme.typography.caption.size,
            lineHeight: theme.typography.caption.lineHeight,
            marginLeft: theme.spacing.sm,
            minWidth: 36,
            textAlign: 'right',
          }}
          testID={testID ? `${testID}-percent` : undefined}
        >
          {percent}%
        </Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    width: '100%',
  },
  track: {
    flex: 1,
    height: 4,
    overflow: 'hidden',
  },
  bar: {
    height: 4,
  },
});
