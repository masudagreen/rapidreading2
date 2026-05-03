import React, { useEffect, useMemo, useState } from 'react';

import { DashboardView } from '@/modules/reading/dashboard';
import { getSessionStats, type SessionStats } from '@/modules/reading/sessions';
import * as vocabulary from '@/modules/vocabulary';
import { getDefaultStorageAdapter } from '@/platform/storage';

/**
 * 進捗タブ — screens.md 7.6 / 機能 15
 *
 * Sprint 7：CPM グラフ・単語カウント・連続日数を実装。
 * Sprint 1 の EmptyState は DashboardView 側に内包（データ 0 件時に表示）。
 */
export default function ProgressTab(): React.ReactElement {
  const storage = useMemo(() => getDefaultStorageAdapter(), []);
  const [stats, setStats] = useState<SessionStats>({
    totalSessions: 0,
    cpmSeries: [],
    averageCpm: 0,
    totalWordsEncountered: 0,
    totalResponses: { known: 0, unknown: 0, unseen: 0 },
    streakDays: 0,
  });
  const [progress, setProgress] = useState<vocabulary.Progress>(() => ({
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
  }));

  // タブ表示の度に最新化（vocabulary は他画面で recordResponse される可能性がある）
  useEffect(() => {
    let cancelled = false;
    async function refresh(): Promise<void> {
      await vocabulary.hydrate();
      const [s, p] = await Promise.all([
        getSessionStats(storage),
        Promise.resolve(vocabulary.getProgress()),
      ]);
      if (!cancelled) {
        setStats(s);
        setProgress(p);
      }
    }
    void refresh();
    // 600ms ポーリング（タブ切替で焦点が戻るたび最新化したいが、useFocusEffect の
    // モック挙動を考慮して setInterval で十分）。
    const id = setInterval(() => {
      void refresh();
    }, 1500);
    return () => {
      cancelled = true;
      clearInterval(id);
    };
  }, [storage]);

  return (
    <DashboardView
      cpmSeries={stats.cpmSeries}
      averageCpm={stats.averageCpm}
      totalSessions={stats.totalSessions}
      streakDays={stats.streakDays}
      progress={progress}
    />
  );
}
