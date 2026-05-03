/**
 * 高頻度英単語コアリスト（頻度順）。
 *
 * - 形式: [英単語, 日本語訳（簡易）, 品詞]
 * - 重複なし（en 列でユニーク）
 * - 頻度順（よく使うほど先頭、TOEIC <=500 帯から始まり 900+ 帯へ）
 * - 単語自体は事実データ。訳・並びは本プロジェクトの編集。MIT。
 *
 * 詳細出典・ライセンスは src/data/dictionary/LICENSE.md を参照。
 */

export type CoreWordRow = readonly [en: string, ja: string, pos: string];

import { TIER_1 } from './core-words/tier-1';
import { TIER_2 } from './core-words/tier-2';
import { TIER_3 } from './core-words/tier-3';
import { TIER_4 } from './core-words/tier-4';

export const CORE_WORDS: readonly CoreWordRow[] = [
  ...TIER_1,
  ...TIER_2,
  ...TIER_3,
  ...TIER_4,
];
