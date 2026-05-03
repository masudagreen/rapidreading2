/**
 * バックアップマージロジック（Sprint 7 / 機能 16）
 *
 * - overwrite: 既存データを完全置換
 * - merge: 既存と取り込みを結合（重複は ID で除外）
 *
 * 純粋関数（副作用なし）。実際の永続化は呼び出し側が行う。
 */

import type { Response, ResponseValue, Word } from '@/modules/vocabulary/types';

import type { Session } from '../sessions/types';

export type MergeStrategy = 'overwrite' | 'merge';

interface VocabState {
  userWords: Word[];
  responses: Response[];
  lastResponse: Record<string, ResponseValue>;
  encounteredIds: string[];
}

export function mergeVocabulary(
  current: VocabState,
  incoming: VocabState,
  strategy: MergeStrategy,
): VocabState {
  if (strategy === 'overwrite') {
    return {
      userWords: incoming.userWords.slice(),
      responses: incoming.responses.slice(),
      lastResponse: { ...incoming.lastResponse },
      encounteredIds: incoming.encounteredIds.slice(),
    };
  }
  // merge: 重複除外
  const wordIds = new Set(current.userWords.map((w) => w.id));
  const mergedWords = current.userWords.slice();
  for (const w of incoming.userWords) {
    if (!wordIds.has(w.id)) mergedWords.push(w);
  }

  // responses は (wordId, at, sessionId) の組で重複判定
  const respKeys = new Set<string>();
  for (const r of current.responses) {
    respKeys.add(`${r.wordId}|${r.at}|${r.sessionId}`);
  }
  const mergedResponses = current.responses.slice();
  for (const r of incoming.responses) {
    const k = `${r.wordId}|${r.at}|${r.sessionId}`;
    if (!respKeys.has(k)) mergedResponses.push(r);
  }

  // lastResponse は新しい値で上書き（incoming が優先）
  const mergedLast: Record<string, ResponseValue> = {
    ...current.lastResponse,
    ...incoming.lastResponse,
  };

  // encounteredIds は集合和
  const encSet = new Set<string>([
    ...current.encounteredIds,
    ...incoming.encounteredIds,
  ]);

  return {
    userWords: mergedWords,
    responses: mergedResponses,
    lastResponse: mergedLast,
    encounteredIds: Array.from(encSet),
  };
}

/** セッション履歴のマージ（ID 重複は incoming で上書きせず、既存を残す）。 */
export function mergeSessions(
  current: readonly Session[],
  incoming: readonly Session[],
  strategy: MergeStrategy,
): Session[] {
  if (strategy === 'overwrite') return incoming.slice();
  const ids = new Set(current.map((s) => s.id));
  const out = current.slice();
  for (const s of incoming) {
    if (!ids.has(s.id)) out.push(s);
  }
  // 時系列ソート（startedAt 昇順）
  out.sort((a, b) => {
    const da = new Date(a.startedAt).getTime();
    const db = new Date(b.startedAt).getTime();
    return da - db;
  });
  return out;
}
