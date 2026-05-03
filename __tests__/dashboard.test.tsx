/**
 * Dashboard コンポーネント群のテスト（Sprint 7 / 機能 15）。
 */

import { render, screen } from '@testing-library/react-native';
import React from 'react';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import {
  CpmChart,
  DashboardView,
  StreakBadge,
  WordCounters,
} from '@/modules/reading/dashboard';
import type { Progress } from '@/modules/vocabulary';
import { ThemeProvider } from '@/theme';

const insets = { top: 0, left: 0, right: 0, bottom: 0 };
const metrics = { frame: { x: 0, y: 0, width: 375, height: 800 }, insets };

function renderWith(node: React.ReactElement): void {
  render(
    <SafeAreaProvider initialMetrics={metrics}>
      <ThemeProvider initialPreference="dark" systemColorScheme="dark">
        {node}
      </ThemeProvider>
    </SafeAreaProvider>,
  );
}

const opts = { includeHiddenElements: true } as const;

const emptyProgress: Progress = {
  totalEncountered: 0,
  totalKnown: 0,
  totalUnknown: 0,
  totalUnseen: 0,
  byLevel: [
    { level: '<=500', encountered: 0, known: 0, unknown: 0, unseen: 0 },
    { level: '500-700', encountered: 0, known: 0, unknown: 0, unseen: 0 },
    { level: '700-900', encountered: 0, known: 0, unknown: 0, unseen: 0 },
    { level: '900+', encountered: 0, known: 0, unknown: 0, unseen: 0 },
  ],
};

describe('CpmChart', () => {
  test('データ 0 件は描画されない（呼び出し側で empty 表示）', () => {
    renderWith(<CpmChart data={[]} testID="chart" />);
    expect(screen.queryByTestId('chart-canvas', opts)).toBeNull();
  });

  test('1 件のみの点描画', () => {
    renderWith(
      <CpmChart
        data={[{ sessionId: 's1', avgCpm: 300, endedAt: '2026-05-01T10:00:00Z' }]}
        testID="chart"
      />,
    );
    expect(screen.getByTestId('chart-point-s1')).toBeTruthy();
  });

  test('複数件で全点が描画される', () => {
    renderWith(
      <CpmChart
        data={[
          { sessionId: 'a', avgCpm: 250, endedAt: '2026-05-01T10:00:00Z' },
          { sessionId: 'b', avgCpm: 320, endedAt: '2026-05-02T10:00:00Z' },
          { sessionId: 'c', avgCpm: 380, endedAt: '2026-05-03T10:00:00Z' },
        ]}
        testID="chart"
      />,
    );
    expect(screen.getByTestId('chart-point-a')).toBeTruthy();
    expect(screen.getByTestId('chart-point-b')).toBeTruthy();
    expect(screen.getByTestId('chart-point-c')).toBeTruthy();
  });

  test('30 件超でも canvas が描画される（呼び出し側で slice 想定だが頑健性確認）', () => {
    const data = [];
    for (let i = 0; i < 35; i++) {
      data.push({
        sessionId: `s${i}`,
        avgCpm: 250 + i * 5,
        endedAt: `2026-05-${String((i % 28) + 1).padStart(2, '0')}T10:00:00Z`,
      });
    }
    renderWith(<CpmChart data={data} testID="chart" />);
    expect(screen.getByTestId('chart-canvas')).toBeTruthy();
  });
});

describe('WordCounters', () => {
  test('4 値の数値が表示される', () => {
    renderWith(
      <WordCounters
        encountered={100}
        known={50}
        unknown={30}
        unseen={20}
        testID="wc"
      />,
    );
    expect(screen.getByTestId('wc-encountered-count').props.children).toBe(100);
    expect(screen.getByTestId('wc-known-count').props.children).toBe(50);
    expect(screen.getByTestId('wc-unknown-count').props.children).toBe(30);
    expect(screen.getByTestId('wc-unseen-count').props.children).toBe(20);
  });

  test('全 0 でも描画できる', () => {
    renderWith(
      <WordCounters encountered={0} known={0} unknown={0} unseen={0} testID="wc" />,
    );
    expect(screen.getByTestId('wc')).toBeTruthy();
  });

  test('a11y ラベルに 4 値が含まれる', () => {
    renderWith(
      <WordCounters encountered={100} known={50} unknown={30} unseen={20} testID="wc" />,
    );
    const root = screen.getByTestId('wc');
    expect(root.props.accessibilityLabel).toContain('100');
    expect(root.props.accessibilityLabel).toContain('50');
    expect(root.props.accessibilityLabel).toContain('30');
    expect(root.props.accessibilityLabel).toContain('20');
  });
});

describe('StreakBadge', () => {
  test('日数 0 は「今日から始めよう」', () => {
    renderWith(<StreakBadge days={0} testID="sb" />);
    expect(screen.getByTestId('sb-value').props.children).toEqual([0, ' 日']);
    expect(screen.getByTestId('sb').props.accessibilityLabel).toContain('連続 0 日');
  });

  test('日数 7 は「7 日」', () => {
    renderWith(<StreakBadge days={7} testID="sb" />);
    expect(screen.getByTestId('sb-value').props.children).toEqual([7, ' 日']);
  });
});

describe('DashboardView — empty', () => {
  test('セッション 0 件 + 進捗 0 → EmptyState', () => {
    renderWith(
      <DashboardView
        cpmSeries={[]}
        averageCpm={0}
        totalSessions={0}
        streakDays={0}
        progress={emptyProgress}
      />,
    );
    expect(screen.getByTestId('progress-empty')).toBeTruthy();
  });
});

describe('DashboardView — with data', () => {
  test('streak / cpm chart / word counters が表示される', () => {
    renderWith(
      <DashboardView
        cpmSeries={[
          { sessionId: 'a', avgCpm: 300, endedAt: '2026-05-01T10:00:00Z' },
          { sessionId: 'b', avgCpm: 350, endedAt: '2026-05-02T10:00:00Z' },
          { sessionId: 'c', avgCpm: 400, endedAt: '2026-05-03T10:00:00Z' },
        ]}
        averageCpm={350}
        totalSessions={5}
        streakDays={3}
        progress={{
          ...emptyProgress,
          totalEncountered: 25,
          totalKnown: 10,
          totalUnknown: 8,
          totalUnseen: 7,
        }}
      />,
    );
    expect(screen.getByTestId('dashboard-streak')).toBeTruthy();
    expect(screen.getByTestId('dashboard-cpm-chart')).toBeTruthy();
    expect(screen.getByTestId('dashboard-cpm-caption')).toBeTruthy();
    expect(screen.getByTestId('dashboard-word-counters')).toBeTruthy();
  });

  test('CPM 系列 0 件だが他データありの場合は CPM empty メッセージ', () => {
    renderWith(
      <DashboardView
        cpmSeries={[]}
        averageCpm={0}
        totalSessions={1}
        streakDays={1}
        progress={{
          ...emptyProgress,
          totalEncountered: 5,
        }}
      />,
    );
    expect(screen.getByTestId('dashboard-cpm-empty')).toBeTruthy();
    expect(screen.queryByTestId('progress-empty', opts)).toBeNull();
  });

  test('CPM 系列 1〜2 件のときは「もう少し続けると...」ヒント', () => {
    renderWith(
      <DashboardView
        cpmSeries={[{ sessionId: 'a', avgCpm: 300, endedAt: '2026-05-01T10:00:00Z' }]}
        averageCpm={300}
        totalSessions={1}
        streakDays={1}
        progress={emptyProgress}
      />,
    );
    expect(screen.getByTestId('dashboard-cpm-hint')).toBeTruthy();
  });

  test('TOEIC レベル別カードは encountered > 0 がいずれかにあれば表示', () => {
    renderWith(
      <DashboardView
        cpmSeries={[]}
        averageCpm={0}
        totalSessions={1}
        streakDays={1}
        progress={{
          ...emptyProgress,
          totalEncountered: 1,
          byLevel: [
            { level: '<=500', encountered: 5, known: 3, unknown: 1, unseen: 1 },
            { level: '500-700', encountered: 0, known: 0, unknown: 0, unseen: 0 },
            { level: '700-900', encountered: 0, known: 0, unknown: 0, unseen: 0 },
            { level: '900+', encountered: 0, known: 0, unknown: 0, unseen: 0 },
          ],
        }}
      />,
    );
    expect(screen.getByTestId('dashboard-toeic-card')).toBeTruthy();
    expect(screen.getByTestId('dashboard-toeic-<=500')).toBeTruthy();
  });

  test('TOEIC レベル全 0 の時は TOEIC カード非表示', () => {
    renderWith(
      <DashboardView
        cpmSeries={[
          { sessionId: 'a', avgCpm: 300, endedAt: '2026-05-01T10:00:00Z' },
        ]}
        averageCpm={300}
        totalSessions={1}
        streakDays={1}
        progress={emptyProgress}
      />,
    );
    expect(screen.queryByTestId('dashboard-toeic-card', opts)).toBeNull();
  });
});
