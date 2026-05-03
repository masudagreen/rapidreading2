/**
 * 訓練文（日本語チャンク列）に英単語チャンクを差し込む純粋関数。
 *
 * 仕様書 US-03 / 機能 11 / Sprint 5 の「訓練中ハイライト統合」。
 * - 既存の chunker 出力（string[]）を JapaneseChunk[] に持ち上げ、
 *   `every` 文節おきに 1 つ英単語を挿入する。
 * - 元の日本語チャンク列の順序は保たれる（途中に vocab チャンクが追加されるだけ）。
 *
 * 設計原則：
 * - **純関数**：入力（chunks, words, every, options）から決定論的に同じ出力を返す
 * - **vocabulary モジュール側を変えない**（一方向依存）
 * - 単語が足りない場合は不足分はスキップ（無理に重複出題しない）
 * - words が空・every<=0 の場合は元の chunks を全部 japanese チャンクとして返すだけ
 *
 * --------------------------------------------------------------
 * 【v1.1 Sprint 9】機能 1（RSVP）/ 機能 2（チャンク読み）経由では呼ばれない
 * --------------------------------------------------------------
 *
 * v1.1 仕様書「V1: 機能 1 / 機能 2 のハイライト無効化」により、
 * RSVP と チャンク読みの訓練本体ではこの関数を呼ばなくなった
 * （`app/training/{rsvp,chunk}.tsx` から呼び出しを削除）。
 *
 * 本関数は v2 以降の「ハイライト再導入」「機能 20（視点追従）」など
 * 別モードで使われる余地があるためコード自体は残置する。pure 関数として
 * 単体テストも `__tests__/interleave.test.ts` で引き続き動作確認する。
 */

import {
  liftJapaneseChunks,
  type Chunk,
  type JapaneseChunk,
  type VocabChunk,
} from './types';
import type { Word } from '@/modules/vocabulary';

export interface InterleaveOptions {
  /** N 文節ごとに 1 つ vocab チャンクを挟む。既定 4。最低 1。 */
  every?: number;
  /** 先頭から何文節後に最初の vocab を出すか。既定は `every`。 */
  startOffset?: number;
}

export interface InterleaveResult {
  /** 差し込み後のチャンク列。 */
  chunks: Chunk[];
  /** 実際に挟み込まれた単語の id 順序リスト（レビュー画面の出題順）。 */
  insertedWordIds: string[];
}

/**
 * 日本語チャンク列に英単語を every ごとに差し込む。
 *
 * 例：
 *   chunks = ["親譲りの", "無鉄砲で", "小供の", "時から", "損ばかり", "している。"]
 *   words  = [W("stubborn"), W("childhood")]
 *   every  = 3
 *
 *   → ["親譲りの", "無鉄砲で", "小供の", VOCAB(stubborn), "時から", "損ばかり", "している。", VOCAB(childhood)]
 *
 *   （3 文節ごとに 1 個。先頭から 3 文節進んだ位置 = index 3 の前に挿入）
 */
export function interleaveVocabulary(
  baseChunks: readonly string[],
  words: readonly Word[],
  options: InterleaveOptions = {},
): InterleaveResult {
  const every = Math.max(1, Math.floor(options.every ?? 4));
  const startOffset =
    options.startOffset !== undefined ? Math.max(0, Math.floor(options.startOffset)) : every;

  const lifted: JapaneseChunk[] = liftJapaneseChunks(baseChunks);

  if (words.length === 0 || lifted.length === 0) {
    return { chunks: lifted, insertedWordIds: [] };
  }

  const out: Chunk[] = [];
  const insertedWordIds: string[] = [];
  let wordPtr = 0;

  for (let i = 0; i < lifted.length; i += 1) {
    // i は「これから push する日本語チャンクの index」
    // 「i 個 push 済み」の状態。「startOffset, startOffset+every, startOffset+2*every, ...」の
    // 位置の直前に vocab を挿入する。
    if (
      i >= startOffset &&
      (i - startOffset) % every === 0 &&
      wordPtr < words.length
    ) {
      const word = words[wordPtr] as Word;
      const vocabChunk: VocabChunk = { kind: 'vocab', word };
      out.push(vocabChunk);
      insertedWordIds.push(word.id);
      wordPtr += 1;
    }
    out.push(lifted[i] as JapaneseChunk);
  }

  // 末尾にもまだ単語が残っていて、末尾位置がちょうど挿入位置に当たるなら 1 つ追加する。
  if (
    wordPtr < words.length &&
    lifted.length >= startOffset &&
    (lifted.length - startOffset) % every === 0
  ) {
    const word = words[wordPtr] as Word;
    out.push({ kind: 'vocab', word });
    insertedWordIds.push(word.id);
  }

  return { chunks: out, insertedWordIds };
}

/**
 * 入力 chunks のサイズに対して、every 間隔で挿入できる英単語の最大個数を返す。
 *
 * 「N 文節の訓練に対して何単語まで挟めるか」の見積もりに使う（getWordsBatch の引数）。
 */
export function maxInsertableWordCount(
  baseChunkCount: number,
  options: InterleaveOptions = {},
): number {
  if (baseChunkCount <= 0) return 0;
  const every = Math.max(1, Math.floor(options.every ?? 4));
  const startOffset =
    options.startOffset !== undefined ? Math.max(0, Math.floor(options.startOffset)) : every;
  if (baseChunkCount <= startOffset) return 0;
  return Math.floor((baseChunkCount - startOffset) / every) + 1;
}
