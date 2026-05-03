/**
 * CPM 折れ線グラフ（screens.md 7.6 / 機能 15）
 *
 * 軽量な自前実装：react-native-svg / victory 等の重量依存は使わず、
 * <View> の絶対配置で点と線を描く。
 *
 * - 直近 30 セッションが入る前提（呼び出し側で .slice(-30)）
 * - データ 0 件 → 「まだデータがありません」を呼び出し側で出す（ここでは null を返す）
 * - データ 1 件 → 1 つの点だけ描画
 * - データ 2 件以上 → 折れ線
 *
 * Web では <View> で全部描くので、horizontal ScrollView と組み合わせて
 * 30 件超えたら横スクロールできる構造にする。
 */

import React from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';

import { useTheme } from '@/theme';

export interface CpmChartPoint {
  sessionId: string;
  avgCpm: number;
  endedAt: string;
}

export interface CpmChartProps {
  data: readonly CpmChartPoint[];
  /** チャートの高さ（px）。 */
  height?: number;
  /** 1 点の横幅（px）。30 点が画面に収まる想定で 12 をデフォルト。 */
  pointSpacing?: number;
  testID?: string;
}

export function CpmChart(props: CpmChartProps): React.ReactElement | null {
  const { data, height = 160, pointSpacing = 12, testID } = props;
  const { theme } = useTheme();

  if (data.length === 0) return null;

  const cpms = data.map((d) => d.avgCpm);
  const minCpm = Math.min(...cpms);
  const maxCpm = Math.max(...cpms);
  // 縦スケールは min-50 〜 max+50 で正規化（1 件のみは固定 100 幅）
  const span = Math.max(50, maxCpm - minCpm);
  const yMin = Math.max(0, minCpm - 25);
  const yMax = yMin + span + 50;

  const chartHeight = height - 40; // 上下余白 / ラベル
  const chartWidth = Math.max(60, data.length * pointSpacing);

  function yToPx(cpm: number): number {
    if (yMax === yMin) return chartHeight / 2;
    const ratio = (cpm - yMin) / (yMax - yMin);
    return chartHeight - ratio * chartHeight;
  }

  const points = data.map((d, i) => ({
    x: i * pointSpacing + pointSpacing / 2,
    y: yToPx(d.avgCpm),
    cpm: d.avgCpm,
    sessionId: d.sessionId,
  }));

  const minLabel = Math.round(yMin);
  const maxLabel = Math.round(yMax);
  const accessibilityLabel =
    data.length === 1
      ? `直近 1 セッションの平均 CPM ${data[0]?.avgCpm}`
      : `直近 ${data.length} セッションの平均 CPM の推移、最新 ${data[data.length - 1]?.avgCpm}、初回 ${data[0]?.avgCpm}`;

  return (
    <View
      testID={testID}
      accessibilityLabel={accessibilityLabel}
      style={[styles.root, { height }]}
    >
      <View style={[styles.yAxis]}>
        <Text
          style={{
            color: theme.colors.fg.muted,
            fontSize: theme.typography.micro.size,
            lineHeight: theme.typography.micro.lineHeight,
          }}
        >
          {maxLabel}
        </Text>
        <View style={{ flex: 1 }} />
        <Text
          style={{
            color: theme.colors.fg.muted,
            fontSize: theme.typography.micro.size,
            lineHeight: theme.typography.micro.lineHeight,
          }}
        >
          {minLabel}
        </Text>
      </View>
      <View style={{ flex: 1 }}>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          testID={testID ? `${testID}-scroll` : undefined}
        >
          <View
            style={{
              width: chartWidth,
              height: chartHeight,
              position: 'relative',
            }}
            testID={testID ? `${testID}-canvas` : undefined}
          >
            {/* グリッド：上中下の 3 本 */}
            {[0, 0.5, 1].map((r) => (
              <View
                key={r}
                style={[
                  styles.gridLine,
                  {
                    top: r * chartHeight,
                    width: chartWidth,
                    backgroundColor: theme.colors.border.subtle,
                  },
                ]}
              />
            ))}

            {/* 折れ線セグメント */}
            {points.slice(1).map((p, i) => {
              const prev = points[i];
              if (!prev) return null;
              return (
                <Segment
                  key={`seg-${prev.sessionId}-${p.sessionId}`}
                  x1={prev.x}
                  y1={prev.y}
                  x2={p.x}
                  y2={p.y}
                  color={theme.colors.accent.primary}
                />
              );
            })}

            {/* 点 */}
            {points.map((p) => (
              <View
                key={p.sessionId}
                testID={testID ? `${testID}-point-${p.sessionId}` : undefined}
                style={[
                  styles.point,
                  {
                    left: p.x - 4,
                    top: p.y - 4,
                    backgroundColor: theme.colors.accent.primary,
                  },
                ]}
              />
            ))}
          </View>
        </ScrollView>

        <View style={styles.xAxis}>
          <Text
            style={{
              color: theme.colors.fg.muted,
              fontSize: theme.typography.micro.size,
              lineHeight: theme.typography.micro.lineHeight,
            }}
          >
            1
          </Text>
          <Text
            style={{
              color: theme.colors.fg.muted,
              fontSize: theme.typography.micro.size,
              lineHeight: theme.typography.micro.lineHeight,
            }}
          >
            {data.length} (セッション)
          </Text>
        </View>
      </View>
    </View>
  );
}

interface SegmentProps {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  color: string;
}

/**
 * 2 点間を細長い View（高さ 2px）で結ぶ。
 * 回転変換で「線」を表現。<svg /> や Canvas を使わない軽量実装。
 */
function Segment(props: SegmentProps): React.ReactElement {
  const { x1, y1, x2, y2, color } = props;
  const dx = x2 - x1;
  const dy = y2 - y1;
  const length = Math.sqrt(dx * dx + dy * dy);
  const angleRad = Math.atan2(dy, dx);
  const angleDeg = (angleRad * 180) / Math.PI;
  return (
    <View
      style={{
        position: 'absolute',
        left: x1,
        top: y1 - 1,
        width: length,
        height: 2,
        backgroundColor: color,
        transform: [
          { translateX: 0 },
          { translateY: 0 },
          { rotateZ: `${angleDeg}deg` },
        ],
        transformOrigin: 'left center',
      }}
    />
  );
}

const styles = StyleSheet.create({
  root: {
    flexDirection: 'row',
    width: '100%',
  },
  yAxis: {
    width: 32,
    paddingTop: 4,
    paddingBottom: 24,
    alignItems: 'flex-end',
    paddingRight: 4,
  },
  xAxis: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingTop: 4,
  },
  gridLine: {
    position: 'absolute',
    left: 0,
    height: StyleSheet.hairlineWidth,
  },
  point: {
    position: 'absolute',
    width: 8,
    height: 8,
    borderRadius: 4,
  },
});
