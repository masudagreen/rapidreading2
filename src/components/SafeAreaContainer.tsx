import React from 'react';
import { StyleSheet, type StyleProp, type ViewStyle } from 'react-native';
import { type Edge, SafeAreaView } from 'react-native-safe-area-context';

import { useTheme } from '@/theme';

/**
 * SafeAreaContainer — components.md セクション 25.1
 *
 * 画面全体を bg.primary で塗りつつ SafeArea を確保する基本ラッパー。
 */

export interface SafeAreaContainerProps {
  children: React.ReactNode;
  edges?: readonly Edge[];
  testID?: string;
  /** 背景色を上書きしたい場合（訓練画面では training.bg を使う等）。 */
  background?: string;
  style?: StyleProp<ViewStyle>;
}

export function SafeAreaContainer(props: SafeAreaContainerProps): React.ReactElement {
  const {
    children,
    edges = ['top', 'bottom', 'left', 'right'],
    testID,
    background,
    style,
  } = props;
  const { theme } = useTheme();

  return (
    <SafeAreaView
      edges={edges as Edge[]}
      testID={testID}
      style={[
        styles.flex,
        { backgroundColor: background ?? theme.colors.bg.primary },
        style,
      ]}
    >
      {children}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
});
