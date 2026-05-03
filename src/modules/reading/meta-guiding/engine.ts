/**
 * メタガイディング（ペーサー法）エンジン（仕様書 機能 3 / screens.md 6.6, 6.7）
 *
 * 仕様：
 * - 文章全体を画面に表示しつつ、ハイライト帯が等速で進む
 * - 速度は CPM 連動：1 文字あたりの時間 = 60 / CPM 秒
 * - ハイライト幅 = 1〜3 行（widthLines）
 *
 * 純粋ロジック：時刻 ms から「ハイライトすべき文字インデックス（先頭/末尾）」を返す。
 * 文章を文字単位ではなく「文節」単位で扱う（chunker 由来の文節列を入力）。
 */

export type HighlightWidthLines = 1 | 2 | 3;

export interface MetaGuidingArgs {
  /** 文章を文節単位に分割した結果。 */
  chunks: readonly string[];
  /** Characters Per Minute。150〜900。 */
  cpm: number;
  /** ハイライトする文節数（widthLines に応じて変動）。デフォルト 3。 */
  highlightChunkCount?: number;
}

export interface MetaGuidingState {
  chunks: readonly string[];
  cpm: number;
  highlightChunkCount: number;
  /** 訓練開始の仮想 ms。 */
  startedAtMs: number;
  /** 中断されたか。 */
  finished: boolean;
}

/** widthLines（行数）→ ハイライト対象の文節数。1 行 ≒ 3 文節 を経験則で。 */
export function chunkCountForWidthLines(widthLines: HighlightWidthLines): number {
  return widthLines * 3;
}

export function createMetaGuiding(args: MetaGuidingArgs): MetaGuidingState {
  return {
    chunks: args.chunks,
    cpm: args.cpm,
    highlightChunkCount: Math.max(1, args.highlightChunkCount ?? 3),
    startedAtMs: 0,
    finished: false,
  };
}

/** ガイドの「現在位置」（先頭文節インデックス、float）。 */
export function guidePosition(state: MetaGuidingState, nowMs: number): number {
  if (state.finished) return state.chunks.length;
  if (state.cpm <= 0) return 0;
  const elapsed = Math.max(0, nowMs - state.startedAtMs);
  // ms あたり進む文字数 = cpm / 60000
  const charsAdvanced = (state.cpm / 60_000) * elapsed;
  // 各文節の文字数を累積し、charsAdvanced を超える地点を返す
  let acc = 0;
  for (let i = 0; i < state.chunks.length; i += 1) {
    const len = (state.chunks[i] ?? '').length;
    if (acc + len > charsAdvanced) {
      // i 文節目の途中。割合 = (charsAdvanced - acc) / len
      return i + (charsAdvanced - acc) / Math.max(1, len);
    }
    acc += len;
  }
  return state.chunks.length;
}

/** ハイライト範囲：{ start, end }（半開区間）。end は inclusive ではない。 */
export interface HighlightRange {
  start: number;
  end: number;
}

export function highlightRange(
  state: MetaGuidingState,
  nowMs: number,
): HighlightRange {
  const pos = Math.floor(guidePosition(state, nowMs));
  const start = Math.max(0, Math.min(state.chunks.length, pos));
  const end = Math.min(state.chunks.length, start + state.highlightChunkCount);
  return { start, end };
}

/** 残時間（ms）。全文を読み終えるまでの推定。 */
export function remainingMs(state: MetaGuidingState, nowMs: number): number {
  if (state.finished) return 0;
  if (state.cpm <= 0) return 0;
  const totalChars = state.chunks.reduce((s, c) => s + c.length, 0);
  const totalMs = (totalChars / state.cpm) * 60_000;
  const elapsed = Math.max(0, nowMs - state.startedAtMs);
  return Math.max(0, totalMs - elapsed);
}

export function totalDurationMs(state: MetaGuidingState): number {
  if (state.cpm <= 0) return 0;
  const totalChars = state.chunks.reduce((s, c) => s + c.length, 0);
  return (totalChars / state.cpm) * 60_000;
}

export function progressRatio(state: MetaGuidingState, nowMs: number): number {
  if (state.chunks.length === 0) return 1;
  const pos = guidePosition(state, nowMs);
  return Math.min(1, pos / state.chunks.length);
}

/** 完走判定（純粋）。 */
export function isCompleted(state: MetaGuidingState, nowMs: number): boolean {
  if (state.finished) return true;
  return guidePosition(state, nowMs) >= state.chunks.length;
}

export function start(state: MetaGuidingState, nowMs: number): MetaGuidingState {
  return { ...state, startedAtMs: nowMs };
}

export function abort(state: MetaGuidingState): MetaGuidingState {
  return { ...state, finished: true };
}
