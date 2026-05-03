/**
 * 単語進捗カウンタ（screens.md 7.6 / 機能 15）
 *
 * 4 値を横棒グラフで表示：
 *   - 出会った（accent）
 *   - 知ってる（success）
 *   - 知らない（warning）
 *   - 気づかなかった（unseen）
 *
 * vocabulary.getProgress() の値を表示する純粋表示コンポーネント。
 */

import React from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { useTheme } from '@/theme';

export interface WordCountersProps {
  encountered: number;
  known: number;
  unknown: number;
  unseen: number;
  testID?: string;
}

export function WordCounters(props: WordCountersProps): React.ReactElement {
  const { encountered, known, unknown, unseen, testID } = props;
  const { theme } = useTheme();
  const max = Math.max(encountered, known, unknown, unseen, 1);

  const accessibilityLabel = `出会った単語 ${encountered}、知ってる ${known}、知らない ${unknown}、気づかなかった ${unseen}`;

  return (
    <View
      testID={testID}
      accessibilityLabel={accessibilityLabel}
      style={[
        styles.card,
        {
          backgroundColor: theme.colors.surface.primary,
          borderColor: theme.colors.border.subtle,
          borderRadius: theme.radius.lg,
          padding: theme.spacing.lg,
        },
      ]}
    >
      <Row
        symbol=""
        label="出会った"
        count={encountered}
        ratio={encountered / max}
        color={theme.colors.accent.primary}
        testID={testID ? `${testID}-encountered` : undefined}
      />
      <Row
        symbol="✓"
        label="知ってる"
        count={known}
        ratio={known / max}
        color={theme.colors.success}
        testID={testID ? `${testID}-known` : undefined}
      />
      <Row
        symbol="?"
        label="知らない"
        count={unknown}
        ratio={unknown / max}
        color={theme.colors.warning}
        testID={testID ? `${testID}-unknown` : undefined}
      />
      <Row
        symbol="◎"
        label="気づかなかった"
        count={unseen}
        ratio={unseen / max}
        color={theme.colors.unseen}
        testID={testID ? `${testID}-unseen` : undefined}
      />
    </View>
  );
}

interface RowProps {
  symbol: string;
  label: string;
  count: number;
  ratio: number;
  color: string;
  testID?: string;
}

function Row(props: RowProps): React.ReactElement {
  const { symbol, label, count, ratio, color, testID } = props;
  const { theme } = useTheme();
  return (
    <View testID={testID} style={[styles.row, { marginTop: theme.spacing.sm }]}>
      {symbol ? (
        <Text aria-hidden style={[styles.symbol, { color }]}>
          {symbol}
        </Text>
      ) : (
        <View style={{ width: 18 }} />
      )}
      <Text
        style={{
          color: theme.colors.fg.primary,
          fontSize: theme.typography.body.size,
          lineHeight: theme.typography.body.lineHeight,
          width: 130,
        }}
      >
        {label}
      </Text>
      <View style={[styles.track, { backgroundColor: theme.colors.border.subtle }]}>
        <View
          style={[
            styles.fill,
            {
              backgroundColor: color,
              width: `${Math.round(Math.min(1, Math.max(0, ratio)) * 100)}%`,
            },
          ]}
        />
      </View>
      <Text
        testID={testID ? `${testID}-count` : undefined}
        style={{
          color: theme.colors.fg.primary,
          fontSize: theme.typography.bodyStrong.size,
          lineHeight: theme.typography.bodyStrong.lineHeight,
          fontWeight: '600',
          minWidth: 32,
          textAlign: 'right',
        }}
      >
        {count}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderWidth: 1,
    width: '100%',
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: 28,
  },
  symbol: {
    width: 18,
    textAlign: 'center',
    fontSize: 14,
    lineHeight: 18,
    fontWeight: '700',
    marginRight: 6,
  },
  track: {
    flex: 1,
    height: 8,
    borderRadius: 4,
    overflow: 'hidden',
    marginHorizontal: 8,
  },
  fill: {
    height: 8,
    borderRadius: 4,
  },
});
