/**
 * Session 履歴の永続化（Sprint 7）。
 *
 * - 直近 100 件を保持（仕様書 8.4：「直近 30〜100 件のみ保持」）
 * - 一方向依存：vocabulary に依存しない（共通の StorageAdapter インターフェースだけ流用）
 * - フレームワーク非依存（reading モジュールの純粋層）
 *
 * StorageAdapter 経由で I/O。アプリ層が getDefaultStorageAdapter() を渡す。
 *
 * 保存形式：JSON 配列（古い順 → 新しい順）。
 *   { version: '1.0', sessions: Session[] }
 */

import type { StorageAdapter } from '@/modules/vocabulary/types';

import type { Session, SessionResponses, SessionStats } from './types';

export const SESSIONS_KEY = 'rapidreading2:sessions:v1';
export const MAX_SESSIONS = 100;
export const CHART_WINDOW = 30;

interface StoredSessions {
  version: '1.0';
  sessions: Session[];
}

function isStoredSessions(value: unknown): value is StoredSessions {
  if (!value || typeof value !== 'object') return false;
  const v = value as Partial<StoredSessions>;
  if (v.version !== '1.0') return false;
  if (!Array.isArray(v.sessions)) return false;
  return true;
}

function isSession(value: unknown): value is Session {
  if (!value || typeof value !== 'object') return false;
  const s = value as Partial<Session>;
  return (
    typeof s.id === 'string' &&
    typeof s.startedAt === 'string' &&
    typeof s.endedAt === 'string' &&
    Array.isArray(s.methods) &&
    typeof s.avgCpm === 'number' &&
    typeof s.wordsEncountered === 'number' &&
    typeof s.responses === 'object' &&
    s.responses !== null
  );
}

/** 保存済みのセッション履歴を取得（古い順）。空 / 不正は []。 */
export async function loadSessions(storage: StorageAdapter): Promise<Session[]> {
  try {
    const raw = await storage.getItem(SESSIONS_KEY);
    if (raw === null) return [];
    const parsed = JSON.parse(raw);
    if (!isStoredSessions(parsed)) return [];
    return parsed.sessions.filter(isSession);
  } catch {
    return [];
  }
}

/** 全セッションを保存（古い順 → 新しい順）。 */
export async function saveSessions(
  storage: StorageAdapter,
  sessions: Session[],
): Promise<void> {
  try {
    const trimmed = sessions.slice(-MAX_SESSIONS);
    const payload: StoredSessions = { version: '1.0', sessions: trimmed };
    await storage.setItem(SESSIONS_KEY, JSON.stringify(payload));
  } catch {
    // 失敗は致命的ではない
  }
}

/** 1 件追加し、上限超過分を切り捨てて保存。 */
export async function recordSession(
  storage: StorageAdapter,
  session: Session,
): Promise<void> {
  const all = await loadSessions(storage);
  all.push(session);
  await saveSessions(storage, all);
}

export interface GetSessionsOptions {
  /** 直近 N 件のみ取り出す（指定しなければ全件、最大 MAX_SESSIONS）。 */
  limit?: number;
}

/** 直近 N 件を新しい順で返す（chart は別途古い順）。 */
export async function getSessions(
  storage: StorageAdapter,
  options: GetSessionsOptions = {},
): Promise<Session[]> {
  const all = await loadSessions(storage);
  const desc = all.slice().reverse();
  if (typeof options.limit === 'number' && options.limit >= 0) {
    return desc.slice(0, options.limit);
  }
  return desc;
}

/** 全削除。 */
export async function clearSessions(storage: StorageAdapter): Promise<void> {
  try {
    await storage.removeItem(SESSIONS_KEY);
  } catch {
    // ignore
  }
}

// ------------------------------------------------------------
// 集計
// ------------------------------------------------------------

function emptyResponses(): SessionResponses {
  return { known: 0, unknown: 0, unseen: 0 };
}

/** 折れ線グラフ用の系列（古い順、最大 CHART_WINDOW 件、avgCpm > 0 のみ）。 */
export function buildCpmSeries(
  sessions: readonly Session[],
): { sessionId: string; avgCpm: number; endedAt: string }[] {
  const tail = sessions.slice(-CHART_WINDOW);
  const out: { sessionId: string; avgCpm: number; endedAt: string }[] = [];
  for (const s of tail) {
    if (s.avgCpm > 0) {
      out.push({ sessionId: s.id, avgCpm: s.avgCpm, endedAt: s.endedAt });
    }
  }
  return out;
}

/**
 * 連続日数（streak）を計算。
 *
 * 「今日 / 昨日 / 一昨日 ...」と日次でセッションがあるかを後ろから辿る。
 * 今日のセッションがあれば 1 から始まり、昨日もあれば 2、...
 * 今日のセッションが無くても「昨日まで連続」だった場合は昨日基準の streak を返す。
 *   ただし「2 日以上空いた」場合は 0。
 *
 * @param now 基準日時（テスト時に注入可、未指定なら現在）
 */
export function computeStreakDays(
  sessions: readonly Session[],
  now: Date = new Date(),
): number {
  if (sessions.length === 0) return 0;
  const days = new Set<string>();
  for (const s of sessions) {
    const d = new Date(s.endedAt);
    if (Number.isNaN(d.getTime())) continue;
    days.add(toLocalDateKey(d));
  }
  if (days.size === 0) return 0;

  // 今日 / 昨日いずれかが含まれていれば streak 開始
  const today = toLocalDateKey(now);
  const yesterday = toLocalDateKey(addDays(now, -1));
  let cursor: Date;
  if (days.has(today)) {
    cursor = startOfDay(now);
  } else if (days.has(yesterday)) {
    cursor = addDays(startOfDay(now), -1);
  } else {
    return 0;
  }

  let streak = 0;
  while (days.has(toLocalDateKey(cursor))) {
    streak += 1;
    cursor = addDays(cursor, -1);
  }
  return streak;
}

function toLocalDateKey(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${dd}`;
}

function startOfDay(d: Date): Date {
  return new Date(d.getFullYear(), d.getMonth(), d.getDate());
}

function addDays(d: Date, days: number): Date {
  const next = new Date(d);
  next.setDate(next.getDate() + days);
  return next;
}

/** ダッシュボード用の集計を返す。 */
export async function getSessionStats(
  storage: StorageAdapter,
  now: Date = new Date(),
): Promise<SessionStats> {
  const all = await loadSessions(storage);
  const cpmSeries = buildCpmSeries(all);
  let cpmSum = 0;
  for (const c of cpmSeries) cpmSum += c.avgCpm;
  const averageCpm = cpmSeries.length > 0 ? Math.round(cpmSum / cpmSeries.length) : 0;

  let totalWords = 0;
  const totals = emptyResponses();
  for (const s of all) {
    totalWords += s.wordsEncountered;
    totals.known += s.responses.known;
    totals.unknown += s.responses.unknown;
    totals.unseen += s.responses.unseen;
  }

  return {
    totalSessions: all.length,
    cpmSeries,
    averageCpm,
    totalWordsEncountered: totalWords,
    totalResponses: totals,
    streakDays: computeStreakDays(all, now),
  };
}
