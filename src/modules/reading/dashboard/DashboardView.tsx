/**
 * 進捗ダッシュボード View（screens.md 7.6 / 機能 15）
 *
 * - 連続日数バッジ
 * - CPM 折れ線（直近 30 セッションの平均 CPM）
 * - 単語進捗（4 値カウント）
 * - TOEIC レベル別「知ってる」率（任意）
 *
 * データは props 経由（テストしやすさを最大化、IO は親側）。
 */

import React from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';

import { AppHeader, EmptyState, SafeAreaContainer } from '@/components';
import type { Progress } from '@/modules/vocabulary';
import { useTheme } from '@/theme';

import { CpmChart, type CpmChartPoint } from './CpmChart';
import { StreakBadge } from './StreakBadge';
import { WordCounters } from './WordCounters';

export interface DashboardViewProps {
  /** 直近 30 件の CPM 系列（古い順、avgCpm > 0 のみ）。 */
  cpmSeries: readonly CpmChartPoint[];
  /** 直近 30 件の平均 CPM（呼び出し側で計算）。 */
  averageCpm: number;
  /** 全セッション数（CPM 系列に含まれない眼筋なども含む）。 */
  totalSessions: number;
  /** 連続日数。 */
  streakDays: number;
  /** vocabulary 進捗（4 値カウントとレベル別の元データ）。 */
  progress: Progress;
}

const TOEIC_LABELS: Record<string, string> = {
  '<=500': '〜500',
  '500-700': '500-700',
  '700-900': '700-900',
  '900+': '900〜',
};

export function DashboardView(props: DashboardViewProps): React.ReactElement {
  const { cpmSeries, averageCpm, totalSessions, streakDays, progress } = props;
  const { theme } = useTheme();

  if (totalSessions === 0 && progress.totalEncountered === 0) {
    return (
      <SafeAreaContainer edges={['top', 'left', 'right']} testID="progress-root">
        <AppHeader title="進捗" />
        <EmptyState
          iconText="📊"
          title="まだデータがありません"
          description="セッションを始めるとここに記録されます"
          testID="progress-empty"
        />
      </SafeAreaContainer>
    );
  }

  return (
    <SafeAreaContainer edges={['top', 'left', 'right']} testID="progress-root">
      <AppHeader title="進捗" />
      <ScrollView
        contentContainerStyle={[
          styles.scroll,
          { padding: theme.spacing.lg, paddingBottom: theme.spacing['3xl'] },
        ]}
      >
        <StreakBadge days={streakDays} testID="dashboard-streak" />

        {/* CPM の推移 */}
        <Text
          accessibilityRole="header"
          style={{
            color: theme.colors.fg.primary,
            fontSize: theme.typography.h3.size,
            lineHeight: theme.typography.h3.lineHeight,
            fontWeight: theme.typography.h3.weight,
            marginTop: theme.spacing.xl,
            marginBottom: theme.spacing.sm,
          }}
        >
          CPM の推移
        </Text>
        <View
          style={[
            styles.card,
            {
              backgroundColor: theme.colors.surface.primary,
              borderColor: theme.colors.border.subtle,
              borderRadius: theme.radius.lg,
              padding: theme.spacing.lg,
            },
          ]}
          testID="dashboard-cpm-card"
        >
          {cpmSeries.length === 0 ? (
            <Text
              testID="dashboard-cpm-empty"
              style={{
                color: theme.colors.fg.secondary,
                fontSize: theme.typography.body.size,
                lineHeight: theme.typography.body.lineHeight,
                textAlign: 'center',
                paddingVertical: theme.spacing.xl,
              }}
            >
              まだ CPM データがありません
            </Text>
          ) : (
            <>
              <CpmChart data={cpmSeries} testID="dashboard-cpm-chart" />
              <Text
                testID="dashboard-cpm-caption"
                style={{
                  color: theme.colors.fg.muted,
                  fontSize: theme.typography.caption.size,
                  lineHeight: theme.typography.caption.lineHeight,
                  marginTop: theme.spacing.sm,
                  textAlign: 'right',
                }}
              >
                直近 {cpmSeries.length} セッション、平均 {averageCpm}
              </Text>
              {cpmSeries.length < 3 ? (
                <Text
                  testID="dashboard-cpm-hint"
                  style={{
                    color: theme.colors.fg.muted,
                    fontSize: theme.typography.caption.size,
                    lineHeight: theme.typography.caption.lineHeight,
                    marginTop: 4,
                  }}
                >
                  もう少し続けると推移が見えます
                </Text>
              ) : null}
            </>
          )}
        </View>

        {/* 単語の進捗 */}
        <Text
          accessibilityRole="header"
          style={{
            color: theme.colors.fg.primary,
            fontSize: theme.typography.h3.size,
            lineHeight: theme.typography.h3.lineHeight,
            fontWeight: theme.typography.h3.weight,
            marginTop: theme.spacing.xl,
            marginBottom: theme.spacing.sm,
          }}
        >
          単語の進捗
        </Text>
        <WordCounters
          encountered={progress.totalEncountered}
          known={progress.totalKnown}
          unknown={progress.totalUnknown}
          unseen={progress.totalUnseen}
          testID="dashboard-word-counters"
        />

        {/* TOEIC レベル別「知ってる」率（任意） */}
        {progress.byLevel.some((l) => l.encountered > 0) ? (
          <>
            <Text
              accessibilityRole="header"
              style={{
                color: theme.colors.fg.primary,
                fontSize: theme.typography.h3.size,
                lineHeight: theme.typography.h3.lineHeight,
                fontWeight: theme.typography.h3.weight,
                marginTop: theme.spacing.xl,
                marginBottom: theme.spacing.sm,
              }}
            >
              TOEIC レベル別「知ってる」率
            </Text>
            <View
              style={[
                styles.card,
                {
                  backgroundColor: theme.colors.surface.primary,
                  borderColor: theme.colors.border.subtle,
                  borderRadius: theme.radius.lg,
                  padding: theme.spacing.lg,
                },
              ]}
              testID="dashboard-toeic-card"
            >
              {progress.byLevel.map((row) => {
                const total = row.known + row.unknown + row.unseen;
                const ratio = total > 0 ? row.known / total : 0;
                const pct = Math.round(ratio * 100);
                return (
                  <View
                    key={row.level}
                    testID={`dashboard-toeic-${row.level}`}
                    style={[styles.toeicRow, { marginTop: theme.spacing.sm }]}
                  >
                    <Text
                      style={{
                        color: theme.colors.fg.primary,
                        fontSize: theme.typography.body.size,
                        lineHeight: theme.typography.body.lineHeight,
                        width: 90,
                      }}
                    >
                      {TOEIC_LABELS[row.level] ?? row.level}
                    </Text>
                    <View
                      style={[
                        styles.toeicTrack,
                        { backgroundColor: theme.colors.border.subtle },
                      ]}
                    >
                      <View
                        style={[
                          styles.toeicFill,
                          {
                            backgroundColor: theme.colors.success,
                            width: `${pct}%`,
                          },
                        ]}
                      />
                    </View>
                    <Text
                      style={{
                        color: theme.colors.fg.primary,
                        fontSize: theme.typography.bodyStrong.size,
                        lineHeight: theme.typography.bodyStrong.lineHeight,
                        fontWeight: '600',
                        minWidth: 44,
                        textAlign: 'right',
                      }}
                    >
                      {pct}%
                    </Text>
                  </View>
                );
              })}
            </View>
          </>
        ) : null}

        <Text
          style={{
            color: theme.colors.fg.muted,
            fontSize: theme.typography.caption.size,
            lineHeight: theme.typography.caption.lineHeight,
            marginTop: theme.spacing.xl,
            textAlign: 'center',
          }}
        >
          総セッション数 {totalSessions}
        </Text>
      </ScrollView>
    </SafeAreaContainer>
  );
}

const styles = StyleSheet.create({
  scroll: {
    flexGrow: 1,
  },
  card: {
    borderWidth: 1,
    width: '100%',
  },
  toeicRow: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: 28,
  },
  toeicTrack: {
    flex: 1,
    height: 8,
    borderRadius: 4,
    overflow: 'hidden',
    marginHorizontal: 8,
  },
  toeicFill: {
    height: 8,
    borderRadius: 4,
  },
});
