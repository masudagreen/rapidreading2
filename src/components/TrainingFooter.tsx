/**
 * TrainingFooter — 全トレーニング Runner の共通フッター（v1.3）。
 *
 * 仕様：
 *   - 1 行目：残り秒数（数字のみ、大）
 *   - 2 行目：Sound ON / OFF（タップでメトロノーム ON/OFF）
 *   - 一番下：残り時間バー（プログレスバー）
 *
 * 「残り秒数」「進捗率」は呼び出し側が計算して渡す。Runner ごとの仕様
 * （CPM ベース / 固定 duration / chunk-based）に合わせて柔軟に。
 */

import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { useTheme } from '@/theme';

export interface TrainingFooterProps {
  /** 残り秒数（整数、>=0）。 */
  remainingSec: number;
  /** 進捗 0..1（0 開始、1 終了）。 */
  progressRatio: number;
  /** メトロノーム有効か。 */
  soundEnabled: boolean;
  /** Sound ラベルタップで呼ばれる（無指定なら表示のみ）。 */
  onToggleSound?: () => void;
  /** ルート View の testID。子要素は `${testID}-progress` 等で派生。 */
  testID?: string;
}

export function TrainingFooter(props: TrainingFooterProps): React.ReactElement {
  const { remainingSec, progressRatio, soundEnabled, onToggleSound, testID } =
    props;
  const { theme } = useTheme();
  const idBase = testID ?? 'training-footer';
  const safeRatio = Math.max(0, Math.min(1, progressRatio));
  const remain = Math.max(0, Math.round(remainingSec));

  return (
    <View
      testID={idBase}
      style={[styles.footer, { paddingHorizontal: theme.spacing.xl }]}
      pointerEvents="box-none"
    >
      <Text
        testID={`${idBase}-remaining`}
        accessibilityRole="progressbar"
        accessibilityLabel={`残り ${remain} 秒`}
        style={{
          color: theme.colors.training.fgDim,
          fontSize: theme.typography.h2.size,
          lineHeight: theme.typography.h2.lineHeight,
          fontWeight: theme.typography.h2.weight,
          textAlign: 'center',
          letterSpacing: 0.5,
        }}
      >
        {remain}
      </Text>
      <View style={styles.soundRow} pointerEvents="box-none">
        {onToggleSound ? (
          <Pressable
            accessibilityRole="switch"
            accessibilityLabel={`メトロノーム、現在 ${soundEnabled ? 'ON' : 'OFF'}`}
            accessibilityState={{ checked: soundEnabled }}
            onPress={onToggleSound}
            testID={`${idBase}-sound-toggle`}
            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
            style={styles.soundPress}
          >
            <Text
              testID={`${idBase}-sound-label`}
              style={{
                color: theme.colors.training.fgDim,
                fontSize: theme.typography.micro.size,
                lineHeight: theme.typography.micro.lineHeight,
                fontWeight: theme.typography.micro.weight,
              }}
            >
              {soundEnabled ? 'Sound ON' : 'Sound OFF'}
            </Text>
          </Pressable>
        ) : (
          <Text
            testID={`${idBase}-sound-label`}
            style={{
              color: theme.colors.training.fgDim,
              fontSize: theme.typography.micro.size,
              lineHeight: theme.typography.micro.lineHeight,
              fontWeight: theme.typography.micro.weight,
            }}
          >
            {soundEnabled ? 'Sound ON' : 'Sound OFF'}
          </Text>
        )}
      </View>
      <View
        accessibilityElementsHidden
        aria-hidden
        testID={`${idBase}-progress-bar`}
        style={[
          styles.progressBarBg,
          {
            backgroundColor: theme.colors.border.subtle,
            marginTop: theme.spacing.md,
          },
        ]}
      >
        <View
          style={[
            styles.progressBarFill,
            {
              width: `${Math.round(safeRatio * 100)}%`,
              backgroundColor: theme.colors.accent.primary,
            },
          ]}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  footer: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    paddingBottom: 24,
  },
  soundRow: {
    alignItems: 'center',
    marginTop: 6,
    minHeight: 44,
    justifyContent: 'center',
  },
  soundPress: {
    minHeight: 44,
    minWidth: 44,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 8,
  },
  progressBarBg: {
    width: '100%',
    height: 4,
    borderRadius: 2,
    overflow: 'hidden',
  },
  progressBarFill: {
    height: '100%',
  },
});
