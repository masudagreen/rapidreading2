/**
 * vocabulary モジュールの内部状態（progress / responses）。
 *
 * 純粋ロジック層（フレームワーク非依存）。
 * 永続化は StorageAdapter 経由で外側の storage.ts が担当。
 */

import type {
  Progress,
  ProgressByLevel,
  Response,
  ResponseValue,
  TOEICLevel,
  Word,
} from './types';

export interface VocabularyState {
  /** wordId → 最後に記録したレスポンス（往復のための簡易キャッシュ）。 */
  lastResponse: Record<string, ResponseValue>;
  /** 全レスポンスの履歴。export/import で往復できる。 */
  responses: Response[];
  /** 出題済み wordId（重複出題回避や `getProgress.totalEncountered` の根拠）。 */
  encounteredIds: Set<string>;
  /** ユーザーが追加した語（A1 仕様の "user" source 用、Sprint 2 では未使用枠）。 */
  userWords: Word[];
}

export function createEmptyState(): VocabularyState {
  return {
    lastResponse: {},
    responses: [],
    encounteredIds: new Set<string>(),
    userWords: [],
  };
}

/** wordId 単位の出題記録（`getNextWord` が呼ばれた時点で記録される）。 */
export function markEncountered(state: VocabularyState, wordId: string): void {
  state.encounteredIds.add(wordId);
}

/**
 * 1 件のレスポンスを記録。
 * - lastResponse を上書き
 * - responses 履歴に append
 * - 出題されていなくとも encounteredIds に加える（recordResponse は出題確認の代替になる）
 */
export function recordResponseInState(
  state: VocabularyState,
  wordId: string,
  response: ResponseValue,
  options: { sessionId?: string; at?: string } = {},
): void {
  state.lastResponse[wordId] = response;
  state.encounteredIds.add(wordId);
  state.responses.push({
    wordId,
    response,
    at: options.at ?? new Date().toISOString(),
    sessionId: options.sessionId ?? 'default',
  });
}

interface WordIndex {
  byId: Map<string, Word>;
}

export function indexWords(words: Word[]): WordIndex {
  const byId = new Map<string, Word>();
  for (const w of words) byId.set(w.id, w);
  return { byId };
}

/**
 * 累計集計を返す。
 *
 * - totalKnown / totalUnknown / totalUnseen は **lastResponse** ベースで算出
 *   （同じ単語に複数回 known→unknown のように上書きした場合、最後の値で計上）
 * - totalEncountered は encounteredIds.size（ユニーク数）
 * - byLevel は TOEIC 4 帯それぞれで同様の集計
 */
export function computeProgress(
  state: VocabularyState,
  index: WordIndex,
): Progress {
  const levels: TOEICLevel[] = ['<=500', '500-700', '700-900', '900+'];
  const byLevelMap = new Map<TOEICLevel, ProgressByLevel>(
    levels.map((lv) => [
      lv,
      { level: lv, encountered: 0, known: 0, unknown: 0, unseen: 0 },
    ]),
  );

  let totalKnown = 0;
  let totalUnknown = 0;
  let totalUnseen = 0;

  // encountered のカウント（lastResponse とは独立に、出題されたものすべて）
  for (const id of state.encounteredIds) {
    const word = index.byId.get(id);
    if (!word) continue;
    const bucket = byLevelMap.get(word.toeicLevel);
    if (bucket) bucket.encountered += 1;
  }

  // lastResponse ベースで known/unknown/unseen 集計
  for (const [id, resp] of Object.entries(state.lastResponse)) {
    const word = index.byId.get(id);
    const bucket = word ? byLevelMap.get(word.toeicLevel) : undefined;
    if (resp === 'known') {
      totalKnown += 1;
      if (bucket) bucket.known += 1;
    } else if (resp === 'unknown') {
      totalUnknown += 1;
      if (bucket) bucket.unknown += 1;
    } else if (resp === 'unseen') {
      totalUnseen += 1;
      if (bucket) bucket.unseen += 1;
    }
  }

  return {
    totalEncountered: state.encounteredIds.size,
    totalKnown,
    totalUnknown,
    totalUnseen,
    byLevel: levels.map((lv) => byLevelMap.get(lv) as ProgressByLevel),
  };
}

/**
 * 状態のシリアライズ。
 * - encounteredIds は Set のため配列化
 * - 形式は `version: '1.0'` 互換で固定。`userWords` の中身は v1.1 で `kind` を持つようになるが、
 *   バージョン番号は変えずに `kind` は省略可能とする（古いビルドが新しいバックアップを読めるように）
 */
export interface SerializedState {
  version: '1.0';
  exportedAt: string;
  encounteredIds: string[];
  responses: Response[];
  lastResponse: Record<string, ResponseValue>;
  /**
   * v1.1: userWords は `Word[]`（kind を含む）。
   * v1.0 形式のシリアライズ済みデータをロードするときは `kind` が undefined のことがあり、
   * `deserializeState` で `'word'` 補完する（後方互換）。
   */
  userWords: (Omit<Word, 'kind'> & { kind?: Word['kind'] })[];
}

export function serializeState(state: VocabularyState): SerializedState {
  return {
    version: '1.0',
    exportedAt: new Date().toISOString(),
    encounteredIds: Array.from(state.encounteredIds),
    responses: state.responses.slice(),
    lastResponse: { ...state.lastResponse },
    userWords: state.userWords.slice(),
  };
}

export function isSerializedState(value: unknown): value is SerializedState {
  if (!value || typeof value !== 'object') return false;
  const v = value as Partial<SerializedState>;
  if (v.version !== '1.0') return false;
  if (!Array.isArray(v.encounteredIds)) return false;
  if (!Array.isArray(v.responses)) return false;
  if (typeof v.lastResponse !== 'object' || v.lastResponse === null) return false;
  if (!Array.isArray(v.userWords)) return false;
  return true;
}

export function deserializeState(serialized: SerializedState): VocabularyState {
  return {
    lastResponse: { ...serialized.lastResponse },
    responses: serialized.responses.slice(),
    encounteredIds: new Set(serialized.encounteredIds),
    // v1.1 マイグレーション：kind が無い古い userWords は 'word' 補完
    userWords: serialized.userWords.map((w) => ({
      ...w,
      kind: w.kind ?? 'word',
    })),
  };
}
