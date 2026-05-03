/**
 * reading モジュールの公開型（Sprint 5）。
 *
 * Sprint 5 で「訓練文の中に英単語を混ぜる」ためにチャンクが拡張型になる。
 * 既存の RSVP / チャンク読みは「日本語の文字列だけ」を扱っていたが、
 * Sprint 5 以降は「日本語チャンク」と「英単語チャンク（ハイライト対象）」
 * の判別共用体として表現する。
 *
 * View 側は kind で分岐してレンダーする。エンジン（engine.ts）は
 * `length`（表示時間計算用）が取れる薄いアダプタを介して扱う。
 *
 * フレームワーク非依存（react-native / DOM API に依存しない）。
 * vocabulary モジュール側に依存するのは許容（一方向：reading → vocabulary）。
 */

import type { Word } from '@/modules/vocabulary';

/** 日本語の文節チャンク。従来の string チャンクと等価。 */
export interface JapaneseChunk {
  kind: 'japanese';
  text: string;
}

/** 訓練中に挟まれる英単語チャンク（ハイライト表示）。 */
export interface VocabChunk {
  kind: 'vocab';
  word: Word;
}

/** 訓練エンジンが扱うチャンクの判別共用体。 */
export type Chunk = JapaneseChunk | VocabChunk;

/**
 * View 側で表示する文字列を取り出す。
 * - japanese: そのまま text
 * - vocab: word.en（中央に英単語そのものを表示）
 */
export function chunkText(chunk: Chunk): string {
  if (chunk.kind === 'vocab') return chunk.word.en;
  return chunk.text;
}

/**
 * エンジンの「文字数 → 表示時間」計算用の長さ。
 * - 英単語は短い文字列でも認知負荷が高いため、最低限「日本語 4 文字相当」の長さで扱う。
 * - 仕様書では CPM = Characters Per Minute。日本語想定だが、英単語混入時に
 *   表示時間が極端に短くならないようバイアスを掛ける（screens.md 5.1 のミニマル原則）。
 */
export function chunkLength(chunk: Chunk): number {
  if (chunk.kind === 'vocab') {
    // 英単語の文字数 vs 「日本語 4 文字相当」の大きい方
    return Math.max(4, chunk.word.en.length);
  }
  return chunk.text.length;
}

/**
 * 既存の string[] チャンク列を JapaneseChunk[] に持ち上げる薄いヘルパー。
 *
 * 既存の chunkJapanese / chunkJapaneseGrouped の戻り値（string[]）を
 * Sprint 5 のミニマム変更で扱えるようにする。
 */
export function liftJapaneseChunks(chunks: readonly string[]): JapaneseChunk[] {
  return chunks.map((text) => ({ kind: 'japanese', text }));
}
