import React from 'react';
import { Platform, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useTheme } from '@/theme';

import { IconButton } from './IconButton';

/**
 * AppHeader — components.md セクション 12
 *
 * - 高さ 56（content）+ SafeArea top
 * - タイトル h2 20sp（screens.md では h1 24sp 指定の画面もあるので prop で上書き可）
 * - 戻るボタン（任意） / 右側アクション（任意）
 */

export interface AppHeaderProps {
  title: string;
  onBack?: () => void;
  /** 右端に置く要素（IconButton 等を 1〜2 個）。 */
  rightSlot?: React.ReactNode;
  /** タイトルレベル（既定: h2）。screens.md でホームを h1 にする等の上書き用。 */
  titleVariant?: 'h1' | 'h2';
  testID?: string;
}

export function AppHeader(props: AppHeaderProps): React.ReactElement {
  const { title, onBack, rightSlot, titleVariant = 'h2', testID } = props;
  const { theme } = useTheme();
  const insets = useSafeAreaInsets();

  const typeToken =
    titleVariant === 'h1' ? theme.typography.h1 : theme.typography.h2;

  return (
    <View
      testID={testID}
      style={[
        styles.container,
        {
          backgroundColor: theme.colors.bg.primary,
          paddingTop: insets.top,
        },
      ]}
    >
      <View style={styles.row}>
        <View style={styles.side}>
          {onBack ? (
            <IconButton
              accessibilityLabel="戻る"
              onPress={onBack}
              testID={testID ? `${testID}-back` : 'app-header-back'}
            >
              <Text
                aria-hidden
                style={{ color: theme.colors.fg.primary, fontSize: 24, lineHeight: 24 }}
              >
                {Platform.OS === 'ios' ? '‹' : '←'}
              </Text>
            </IconButton>
          ) : null}
        </View>
        <View style={styles.titleWrap}>
          <Text
            accessibilityRole="header"
            numberOfLines={1}
            style={{
              color: theme.colors.fg.primary,
              fontSize: typeToken.size,
              lineHeight: typeToken.lineHeight,
              fontWeight: typeToken.weight,
            }}
          >
            {title}
          </Text>
        </View>
        <View style={[styles.side, styles.right]}>{rightSlot}</View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    width: '100%',
  },
  row: {
    height: 56,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
  },
  side: {
    minWidth: 44,
    alignItems: 'flex-start',
    justifyContent: 'center',
  },
  right: {
    alignItems: 'flex-end',
    flexDirection: 'row',
    justifyContent: 'flex-end',
  },
  titleWrap: {
    flex: 1,
    alignItems: 'flex-start',
    paddingHorizontal: 8,
  },
});
