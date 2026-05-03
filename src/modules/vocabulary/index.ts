/**
 * vocabulary モジュール — Public API（Sprint 2 本実装）。
 *
 * モジュール独立性原則（仕様書 機能 9 R1）：
 * - 本ファイルおよび同階層配下は `react-native` / `expo-*` / `react` / DOM API
 *   のいずれにも import 依存しない。純粋 TypeScript で動作する。
 * - StorageAdapter / SpeakAdapter は呼び出し側が DI する。
 *   未注入の場合はインメモリフォールバック（テスト・SSR 用）が使われる。
 *
 * 状態は単一のモジュールスコープに保持される（複数 import しても同じ状態を共有）。
 * テスト時は `__resetForTests()` で初期化できる。
 */

import { InMemoryStorageAdapter } from './adapters/storage';
import { NoopSpeakAdapter } from './adapters/speak';
import {
  excludeByIds,
  filterByKind,
  filterByLevel,
  loadPresetWords,
  getPresetMeta,
  type DictionaryMeta,
} from './dictionary';
import {
  computeProgress,
  createEmptyState,
  deserializeState,
  indexWords,
  isSerializedState,
  markEncountered,
  recordResponseInState,
  serializeState,
  type VocabularyState,
} from './state';
import {
  loadSettingsFromStorage,
  loadStateFromStorage,
  saveSettingsToStorage,
  saveStateToStorage,
  type VocabularySettings,
} from './storage';
import type {
  GetNextWordOptions,
  ImportResult,
  Progress,
  ResponseValue,
  SpeakAdapter,
  StorageAdapter,
  TOEICLevel,
  Word,
} from './types';

export type {
  GetNextWordOptions,
  ImportResult,
  Progress,
  ProgressByLevel,
  Response,
  ResponseValue,
  SpeakAdapter,
  StorageAdapter,
  TOEICLevel,
  Word,
  WordExample,
  WordKind,
  WordKindFilter,
} from './types';

export type { DictionaryMeta } from './dictionary';
export { ALL_TOEIC_LEVELS } from './dictionary';
export { VOCAB_STATE_KEY, VOCAB_SETTINGS_KEY } from './storage';

// ------------------------------------------------------------
// モジュール内部状態
// ------------------------------------------------------------

const presetWords: Word[] = loadPresetWords();
let dictionaryWords: Word[] = presetWords.slice();
let dictionaryIndex = indexWords(dictionaryWords);
let state: VocabularyState = createEmptyState();
let storage: StorageAdapter = new InMemoryStorageAdapter();
let speak: SpeakAdapter = new NoopSpeakAdapter();
let currentLevel: TOEICLevel | 'all' | undefined;

// ------------------------------------------------------------
// DI セッター
// ------------------------------------------------------------

export function setStorageAdapter(adapter: StorageAdapter): void {
  storage = adapter;
}

export function setSpeakAdapter(adapter: SpeakAdapter): void {
  speak = adapter;
}

/** 現在の SpeakAdapter を取得（UI 層が発音再生で使う）。 */
export function getSpeakAdapter(): SpeakAdapter {
  return speak;
}

// ------------------------------------------------------------
// レベル設定（仕様 機能 10）
// ------------------------------------------------------------

export function getCurrentLevel(): TOEICLevel | 'all' | undefined {
  return currentLevel;
}

/**
 * TOEIC レベルを設定し、storage に永続化する。
 * fire-and-forget でなく Promise を返す（呼び出し側で await 可能）。
 */
export async function setCurrentLevel(
  level: TOEICLevel | 'all',
): Promise<void> {
  currentLevel = level;
  const settings: VocabularySettings = { toeicLevel: level };
  await saveSettingsToStorage(storage, settings);
}

/** 起動時に storage から状態と設定を読み込む。 */
export async function hydrate(): Promise<void> {
  const [savedState, savedSettings] = await Promise.all([
    loadStateFromStorage(storage),
    loadSettingsFromStorage(storage),
  ]);
  if (savedState) {
    state = deserializeState(savedState);
  }
  if (savedSettings?.toeicLevel) {
    currentLevel = savedSettings.toeicLevel;
  }
  // ユーザー語が含まれていれば辞書を再インデックス
  rebuildDictionary();
}

function rebuildDictionary(): void {
  dictionaryWords = [...presetWords, ...state.userWords];
  dictionaryIndex = indexWords(dictionaryWords);
}

// ------------------------------------------------------------
// 出題系
// ------------------------------------------------------------

/**
 * 仕様書 機能 9：単語を 1 つ返す。
 *
 * - level 未指定 → モジュール状態 `currentLevel`（設定）→ 'all'
 * - excludeIds で出題を除外
 * - kind 未指定 → 'any'（単語と熟語が混在、後方互換）
 * - 候補なし時は `Error('vocabulary: no words available')` を投げる
 *   （UI 層で空状態に切替）
 *
 * 副作用：返却した語の id を encounteredIds に追加する。
 */
export function getNextWord(options: GetNextWordOptions = {}): Word {
  const level = options.level ?? currentLevel;
  const filtered = filterByLevel(dictionaryWords, level);
  const byKind = filterByKind(filtered, options.kind);
  const candidates = excludeByIds(byKind, options.excludeIds);
  if (candidates.length === 0) {
    throw new Error('vocabulary: no words available for given options');
  }
  // ランダム選択（Math.random はテスト時の決定論性を保ちたいため UI 層で seed しても良い）
  const idx = Math.floor(Math.random() * candidates.length);
  // noUncheckedIndexedAccess に対応するためフォールバック
  const word = candidates[idx] ?? candidates[0];
  if (!word) {
    throw new Error('vocabulary: no words available for given options');
  }
  markEncountered(state, word.id);
  return word;
}

/**
 * count 個の単語を重複なしで返す。
 * 候補が不足する場合は可能な範囲で返す（呼び出し側に上限が伝わるよう短くなる）。
 *
 * v1.1: kind オプションで単語/熟語フィルタが可能（省略時は両方）。
 */
export function getWordsBatch(
  count: number,
  options: GetNextWordOptions = {},
): Word[] {
  if (count <= 0) return [];
  const level = options.level ?? currentLevel;
  const filtered = filterByLevel(dictionaryWords, level);
  const byKind = filterByKind(filtered, options.kind);
  const pool = excludeByIds(byKind, options.excludeIds);
  if (pool.length === 0) return [];

  // Fisher-Yates シャッフルから先頭 count 件を取り出す
  const arr = pool.slice();
  const n = Math.min(count, arr.length);
  for (let i = 0; i < n; i += 1) {
    const j = i + Math.floor(Math.random() * (arr.length - i));
    const tmp = arr[i] as Word;
    arr[i] = arr[j] as Word;
    arr[j] = tmp;
  }
  const picked = arr.slice(0, n);
  for (const w of picked) markEncountered(state, w.id);
  return picked;
}

// ------------------------------------------------------------
// 進捗系
// ------------------------------------------------------------

export function recordResponse(
  wordId: string,
  response: ResponseValue,
  meta: { sessionId?: string; at?: string } = {},
): void {
  recordResponseInState(state, wordId, response, meta);
  // fire-and-forget でストレージに反映（テスト時は InMemory なので即時）
  void saveStateToStorage(storage, serializeState(state));
}

export function getProgress(): Progress {
  return computeProgress(state, dictionaryIndex);
}

// ------------------------------------------------------------
// JSON 往復
// ------------------------------------------------------------

export function exportProgress(): string {
  return JSON.stringify(serializeState(state));
}

export function importProgress(json: string): ImportResult {
  let parsed: unknown;
  try {
    parsed = JSON.parse(json);
  } catch {
    return { ok: false, error: 'Invalid JSON' };
  }
  if (!isSerializedState(parsed)) {
    return {
      ok: false,
      error: 'Invalid format or unsupported version',
    };
  }
  state = deserializeState(parsed);
  rebuildDictionary();
  void saveStateToStorage(storage, serializeState(state));
  return { ok: true };
}

// ------------------------------------------------------------
// 辞書メタ・デバッグ用
// ------------------------------------------------------------

export function getDictionaryMeta(): DictionaryMeta {
  return getPresetMeta();
}

/** 現在のレベル設定で出題候補となる語数。デバッグ画面 + テスト用。 */
export function countAvailableWords(level?: TOEICLevel | 'all'): number {
  const filtered = filterByLevel(dictionaryWords, level ?? currentLevel);
  return filtered.length;
}

/**
 * v1.1: kind 別の候補数（デバッグ画面用）。
 *
 * `vocabulary.countAvailableWords({ level: 'all', kind: 'idiom' })` のような呼び出しを想定。
 */
export function countAvailableWordsBy(
  options: { level?: TOEICLevel | 'all'; kind?: import('./types').WordKindFilter } = {},
): number {
  const filtered = filterByLevel(dictionaryWords, options.level ?? currentLevel);
  const byKind = filterByKind(filtered, options.kind);
  return byKind.length;
}

/** 内部状態を完全リセット（テスト用 / 設定の「データクリア」用）。 */
export function __resetForTests(): void {
  state = createEmptyState();
  storage = new InMemoryStorageAdapter();
  speak = new NoopSpeakAdapter();
  currentLevel = undefined;
  rebuildDictionary();
}
