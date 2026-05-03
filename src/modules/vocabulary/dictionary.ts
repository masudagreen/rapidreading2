/**
 * プリセット辞書のロード・フィルタ。
 *
 * - 純粋ロジック層（フレームワーク非依存）。
 * - 辞書 JSON はビルド時にバンドルへ取り込まれる（`resolveJsonModule: true`）。
 * - 同梱辞書は src/data/dictionary/preset.json（≥1500 語、TOEIC 4 帯ラベル）。
 *
 * 仕様書 機能 9 / 機能 10。
 */

import type { TOEICLevel, Word, WordKindFilter } from './types';

import presetJson from '@/data/dictionary/preset.json';

interface PresetFile {
  meta: {
    version: string;
    generatedAt: string;
    license: string;
    licenseUrl: string;
    source: string;
    note: string;
    totalWords: number;
    distribution: Record<TOEICLevel, number>;
    /** v1.1: 熟語数（参考表示）。古いビルドの JSON を読む際は undefined のことがある。 */
    idiomCount?: number;
    /** v1.1: 単語数（参考表示）。 */
    wordCount?: number;
    /** v1.1: 熟語のみの帯分布。 */
    idiomDistribution?: Record<TOEICLevel, number>;
  };
  /**
   * 各 Word は v1.1 では `kind: "word" | "idiom"` を持つ。
   * v1.0 形式の preset.json を読んだ場合は kind が undefined のことがあるため、
   * `loadPresetWords` 側で `'word'` 補完する（後方互換）。
   */
  words: (Omit<Word, 'kind'> & { kind?: Word['kind'] })[];
}

const preset = presetJson as PresetFile;

/** 内蔵辞書のメタ情報（ライセンス表示・デバッグ画面で使う）。 */
export interface DictionaryMeta {
  version: string;
  generatedAt: string;
  license: string;
  licenseUrl: string;
  source: string;
  totalWords: number;
  distribution: Record<TOEICLevel, number>;
}

export function getPresetMeta(): DictionaryMeta {
  return {
    version: preset.meta.version,
    generatedAt: preset.meta.generatedAt,
    license: preset.meta.license,
    licenseUrl: preset.meta.licenseUrl,
    source: preset.meta.source,
    totalWords: preset.meta.totalWords,
    distribution: preset.meta.distribution,
  };
}

/**
 * 同梱辞書の全語を返す。新しい配列を返す（呼び出し側の変更で内部状態が壊れないように）。
 *
 * v1.1：`kind` フィールドが無いエントリ（v1.0 形式の JSON）は `'word'` で補完する。
 * 仕様書 11.0.1（マイグレーション方針）に従う。
 */
export function loadPresetWords(): Word[] {
  return preset.words.map((w) => ({
    ...w,
    kind: w.kind ?? 'word',
  }));
}

/** TOEIC 帯の優先順序（累積式）。下位帯が選ばれたとき、それより低い帯も含む。 */
const TOEIC_ORDER: TOEICLevel[] = ['<=500', '500-700', '700-900', '900+'];

/**
 * 仕様書 機能 10：累積式フィルタ。
 *
 * - level 未指定 / 'all' → 全語
 * - level 指定 → その帯**以下**を含むすべて
 *   （例：`500-700` を選んだら `<=500` と `500-700` の語が対象）
 */
export function filterByLevel(
  words: Word[],
  level?: TOEICLevel | 'all',
): Word[] {
  if (!level || level === 'all') return words;
  const idx = TOEIC_ORDER.indexOf(level);
  if (idx < 0) return words;
  const allowed = new Set(TOEIC_ORDER.slice(0, idx + 1));
  return words.filter((w) => allowed.has(w.toeicLevel));
}

/** 単語 id 一覧から除外する。`excludeIds` が空のときは元配列を返す。 */
export function excludeByIds(words: Word[], excludeIds?: string[]): Word[] {
  if (!excludeIds || excludeIds.length === 0) return words;
  const ex = new Set(excludeIds);
  return words.filter((w) => !ex.has(w.id));
}

/**
 * 仕様書 機能 9 V5：Word.kind フィルタ。
 *
 * - undefined / 'any' → 全て返す（後方互換）
 * - 'word' → kind === 'word' のみ
 * - 'idiom' → kind === 'idiom' のみ
 */
export function filterByKind(
  words: Word[],
  kind?: WordKindFilter,
): Word[] {
  if (!kind || kind === 'any') return words;
  return words.filter((w) => w.kind === kind);
}

export const ALL_TOEIC_LEVELS: readonly TOEICLevel[] = TOEIC_ORDER;
