/**
 * Session 履歴の store / 集計テスト（Sprint 7 / 機能 15）。
 */

import { InMemoryStorageAdapter } from '@/modules/vocabulary/adapters/storage';
import {
  buildCpmSeries,
  CHART_WINDOW,
  clearSessions,
  computeStreakDays,
  getSessions,
  getSessionStats,
  loadSessions,
  MAX_SESSIONS,
  recordSession,
  SESSIONS_KEY,
  type Session,
} from '@/modules/reading/sessions';

function makeSession(overrides: Partial<Session> = {}): Session {
  const start = new Date('2026-04-01T10:00:00.000Z');
  const end = new Date('2026-04-01T10:03:00.000Z');
  return {
    id: 'sess-1',
    startedAt: start.toISOString(),
    endedAt: end.toISOString(),
    methods: ['rsvp'],
    avgCpm: 300,
    wordsEncountered: 5,
    responses: { known: 2, unknown: 2, unseen: 1 },
    ...overrides,
  };
}

describe('recordSession / loadSessions', () => {
  test('追加した順に保存される', async () => {
    const storage = new InMemoryStorageAdapter();
    await recordSession(storage, makeSession({ id: 's1' }));
    await recordSession(storage, makeSession({ id: 's2' }));
    const all = await loadSessions(storage);
    expect(all.map((s) => s.id)).toEqual(['s1', 's2']);
  });

  test('100 件を超えたら古いものから削除される', async () => {
    const storage = new InMemoryStorageAdapter();
    for (let i = 0; i < MAX_SESSIONS + 5; i++) {
      await recordSession(storage, makeSession({ id: `s${i}` }));
    }
    const all = await loadSessions(storage);
    expect(all.length).toBe(MAX_SESSIONS);
    expect(all[0]?.id).toBe('s5'); // 最初の 5 件が消える
    expect(all[all.length - 1]?.id).toBe(`s${MAX_SESSIONS + 4}`);
  });

  test('壊れた JSON は [] を返す', async () => {
    const storage = new InMemoryStorageAdapter();
    await storage.setItem(SESSIONS_KEY, '{not json');
    expect(await loadSessions(storage)).toEqual([]);
  });

  test('バージョン違いの保存データは [] を返す', async () => {
    const storage = new InMemoryStorageAdapter();
    await storage.setItem(
      SESSIONS_KEY,
      JSON.stringify({ version: '0.9', sessions: [makeSession()] }),
    );
    expect(await loadSessions(storage)).toEqual([]);
  });

  test('未保存なら []', async () => {
    const storage = new InMemoryStorageAdapter();
    expect(await loadSessions(storage)).toEqual([]);
  });
});

describe('getSessions', () => {
  test('新しい順で返す', async () => {
    const storage = new InMemoryStorageAdapter();
    for (let i = 0; i < 5; i++) {
      await recordSession(storage, makeSession({ id: `s${i}` }));
    }
    const list = await getSessions(storage);
    expect(list.map((s) => s.id)).toEqual(['s4', 's3', 's2', 's1', 's0']);
  });

  test('limit で件数制限', async () => {
    const storage = new InMemoryStorageAdapter();
    for (let i = 0; i < 5; i++) {
      await recordSession(storage, makeSession({ id: `s${i}` }));
    }
    const list = await getSessions(storage, { limit: 2 });
    expect(list.map((s) => s.id)).toEqual(['s4', 's3']);
  });
});

describe('clearSessions', () => {
  test('全削除して [] になる', async () => {
    const storage = new InMemoryStorageAdapter();
    await recordSession(storage, makeSession());
    await clearSessions(storage);
    expect(await loadSessions(storage)).toEqual([]);
  });
});

describe('buildCpmSeries', () => {
  test('avgCpm > 0 のセッションだけ古い順', () => {
    const sessions: Session[] = [
      makeSession({ id: 'a', avgCpm: 300 }),
      makeSession({ id: 'b', avgCpm: 0 }), // 眼筋など除外
      makeSession({ id: 'c', avgCpm: 320 }),
    ];
    const series = buildCpmSeries(sessions);
    expect(series.map((s) => s.sessionId)).toEqual(['a', 'c']);
  });

  test(`30 件を超える場合は末尾 ${CHART_WINDOW} 件のみ`, () => {
    const sessions: Session[] = [];
    for (let i = 0; i < CHART_WINDOW + 5; i++) {
      sessions.push(makeSession({ id: `s${i}`, avgCpm: 200 + i }));
    }
    const series = buildCpmSeries(sessions);
    expect(series.length).toBe(CHART_WINDOW);
    expect(series[0]?.sessionId).toBe('s5');
    expect(series[series.length - 1]?.sessionId).toBe(`s${CHART_WINDOW + 4}`);
  });

  test('0 件は []', () => {
    expect(buildCpmSeries([])).toEqual([]);
  });
});

describe('computeStreakDays', () => {
  function dayAt(year: number, month: number, day: number): string {
    return new Date(year, month - 1, day, 12, 0, 0).toISOString();
  }

  test('セッション 0 件は 0', () => {
    expect(computeStreakDays([])).toBe(0);
  });

  test('今日のみ → 1', () => {
    const now = new Date(2026, 4, 3, 18, 0, 0);
    const sessions: Session[] = [
      makeSession({ endedAt: dayAt(2026, 5, 3) }),
    ];
    expect(computeStreakDays(sessions, now)).toBe(1);
  });

  test('今日 + 昨日 + 一昨日 → 3', () => {
    const now = new Date(2026, 4, 3, 18, 0, 0);
    const sessions: Session[] = [
      makeSession({ id: '1', endedAt: dayAt(2026, 5, 1) }),
      makeSession({ id: '2', endedAt: dayAt(2026, 5, 2) }),
      makeSession({ id: '3', endedAt: dayAt(2026, 5, 3) }),
    ];
    expect(computeStreakDays(sessions, now)).toBe(3);
  });

  test('途中の日を飛ばすとそこで切れる', () => {
    const now = new Date(2026, 4, 3, 18, 0, 0);
    const sessions: Session[] = [
      makeSession({ id: 'a', endedAt: dayAt(2026, 4, 30) }),
      // 5/1 が空く
      makeSession({ id: 'b', endedAt: dayAt(2026, 5, 2) }),
      makeSession({ id: 'c', endedAt: dayAt(2026, 5, 3) }),
    ];
    expect(computeStreakDays(sessions, now)).toBe(2);
  });

  test('今日も昨日も無ければ 0（2 日以上空いた）', () => {
    const now = new Date(2026, 4, 3, 18, 0, 0);
    const sessions: Session[] = [
      makeSession({ endedAt: dayAt(2026, 4, 25) }),
    ];
    expect(computeStreakDays(sessions, now)).toBe(0);
  });

  test('昨日まで続いていれば今日が無くても 1 以上', () => {
    const now = new Date(2026, 4, 3, 9, 0, 0);
    const sessions: Session[] = [
      makeSession({ id: '1', endedAt: dayAt(2026, 5, 1) }),
      makeSession({ id: '2', endedAt: dayAt(2026, 5, 2) }),
    ];
    expect(computeStreakDays(sessions, now)).toBe(2);
  });

  test('同じ日に複数セッションあっても 1 日扱い', () => {
    const now = new Date(2026, 4, 3, 18, 0, 0);
    const sessions: Session[] = [
      makeSession({ id: '1', endedAt: dayAt(2026, 5, 3) }),
      makeSession({ id: '2', endedAt: dayAt(2026, 5, 3) }),
      makeSession({ id: '3', endedAt: dayAt(2026, 5, 3) }),
    ];
    expect(computeStreakDays(sessions, now)).toBe(1);
  });
});

describe('getSessionStats', () => {
  test('0 件時はゼロ値', async () => {
    const storage = new InMemoryStorageAdapter();
    const stats = await getSessionStats(storage);
    expect(stats.totalSessions).toBe(0);
    expect(stats.cpmSeries).toEqual([]);
    expect(stats.averageCpm).toBe(0);
    expect(stats.totalWordsEncountered).toBe(0);
    expect(stats.totalResponses).toEqual({ known: 0, unknown: 0, unseen: 0 });
    expect(stats.streakDays).toBe(0);
  });

  test('複数セッション集計', async () => {
    const storage = new InMemoryStorageAdapter();
    const now = new Date(2026, 4, 3, 18, 0, 0);
    await recordSession(
      storage,
      makeSession({
        id: 's1',
        avgCpm: 300,
        wordsEncountered: 5,
        responses: { known: 2, unknown: 2, unseen: 1 },
        endedAt: new Date(2026, 4, 3, 10, 0, 0).toISOString(),
      }),
    );
    await recordSession(
      storage,
      makeSession({
        id: 's2',
        avgCpm: 400,
        wordsEncountered: 10,
        responses: { known: 5, unknown: 3, unseen: 2 },
        endedAt: new Date(2026, 4, 3, 11, 0, 0).toISOString(),
      }),
    );
    const stats = await getSessionStats(storage, now);
    expect(stats.totalSessions).toBe(2);
    expect(stats.averageCpm).toBe(350);
    expect(stats.totalWordsEncountered).toBe(15);
    expect(stats.totalResponses).toEqual({ known: 7, unknown: 5, unseen: 3 });
    expect(stats.streakDays).toBe(1);
    expect(stats.cpmSeries.length).toBe(2);
  });

  test('avgCpm = 0 のセッション（眼筋）は cpmSeries には入らないが totalSessions には入る', async () => {
    const storage = new InMemoryStorageAdapter();
    await recordSession(
      storage,
      makeSession({ id: 'eye-1', avgCpm: 0, methods: ['eye'] }),
    );
    await recordSession(storage, makeSession({ id: 'rsvp-1', avgCpm: 320 }));
    const stats = await getSessionStats(storage);
    expect(stats.totalSessions).toBe(2);
    expect(stats.cpmSeries.length).toBe(1);
    expect(stats.averageCpm).toBe(320);
  });
});
