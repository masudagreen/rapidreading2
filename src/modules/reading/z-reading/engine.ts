/**
 * Z 字（スパイダー）読み訓練 エンジン（仕様書 機能 7 / screens.md 6.10, 6.11）
 *
 * 仕様：
 * - 文章全体を表示し、各「行」に 2 または 3 個の固定点（・）
 * - 順次ハイライトされる固定点に視線をジャンプ
 * - 速度は CPM 連動
 *
 * 純粋ロジック：
 *  - 文節列から「行」を構成（ロジック上は文節を行ごとに区切る）
 *  - 各行の文字数 / CPM × 60000 = 行ごとの所要時間
 *  - 行内の固定点数（2 or 3）で時間を等分してハイライト位置を進める
 *
 * View 側は「行 × 固定点」のグリッドとしてレンダーする。
 */

export type FixationCount = 2 | 3;
export const FIXATION_COUNT_OPTIONS: readonly FixationCount[] = [2, 3] as const;

export interface ZReadingLine {
  /** 元の文節列のうち、この行に属するインデックス（順序保持）。 */
  indices: number[];
  /** 行全体の文字数。 */
  totalChars: number;
}

/**
 * 文節列を「行」に分割。1 行あたり目安 chunksPerLine 文節。
 * 厳密な改行情報を持たないため、固定数で割る単純実装。
 */
export function chunksToLines(
  chunks: readonly string[],
  chunksPerLine = 4,
): ZReadingLine[] {
  if (chunks.length === 0) return [];
  const lines: ZReadingLine[] = [];
  for (let i = 0; i < chunks.length; i += chunksPerLine) {
    const indices: number[] = [];
    let total = 0;
    for (let j = 0; j < chunksPerLine && i + j < chunks.length; j += 1) {
      const idx = i + j;
      indices.push(idx);
      total += (chunks[idx] ?? '').length;
    }
    if (indices.length === 0) continue;
    lines.push({ indices, totalChars: total });
  }
  return lines;
}

export interface ZReadingState {
  lines: readonly ZReadingLine[];
  cpm: number;
  fixationsPerLine: FixationCount;
  startedAtMs: number;
  finished: boolean;
}

export interface CreateZReadingArgs {
  chunks: readonly string[];
  cpm: number;
  fixationsPerLine: FixationCount;
  /** 1 行あたりの文節数（行分割の粒度）。デフォルト 4。 */
  chunksPerLine?: number;
  startedAtMs?: number;
}

export function createZReading(args: CreateZReadingArgs): ZReadingState {
  const lines = chunksToLines(args.chunks, args.chunksPerLine ?? 4);
  return {
    lines,
    cpm: args.cpm,
    fixationsPerLine: args.fixationsPerLine,
    startedAtMs: args.startedAtMs ?? 0,
    finished: lines.length === 0,
  };
}

/** 行の表示時間（ms）。文字数比例。最低 600ms（行を読むのに最低限必要な時間）。 */
export function lineDurationMs(line: ZReadingLine, cpm: number): number {
  if (cpm <= 0) return 1200;
  const ms = (line.totalChars / cpm) * 60_000;
  return Math.max(600, Math.round(ms));
}

/** 全行の合計時間（ms）。 */
export function totalDurationMs(state: ZReadingState): number {
  let s = 0;
  for (const l of state.lines) s += lineDurationMs(l, state.cpm);
  return s;
}

/** 現在のハイライト位置 { lineIndex, fixationIndex }。finished では null。 */
export interface ZHighlightPos {
  lineIndex: number;
  fixationIndex: number;
}

export function highlightPosition(
  state: ZReadingState,
  nowMs: number,
): ZHighlightPos | null {
  if (state.finished) return null;
  if (state.lines.length === 0) return null;
  const elapsed = Math.max(0, nowMs - state.startedAtMs);
  // 累積でどの行にいるか
  let accumulated = 0;
  for (let li = 0; li < state.lines.length; li += 1) {
    const line = state.lines[li];
    if (!line) continue;
    const dur = lineDurationMs(line, state.cpm);
    if (elapsed < accumulated + dur) {
      const intra = elapsed - accumulated; // この行内の経過
      const fixIdx = Math.min(
        state.fixationsPerLine - 1,
        Math.floor((intra / dur) * state.fixationsPerLine),
      );
      return { lineIndex: li, fixationIndex: fixIdx };
    }
    accumulated += dur;
  }
  return null;
}

export function isCompleted(state: ZReadingState, nowMs: number): boolean {
  if (state.finished) return true;
  if (state.lines.length === 0) return true;
  return highlightPosition(state, nowMs) === null;
}

export function progressRatio(state: ZReadingState, nowMs: number): number {
  if (state.lines.length === 0) return 1;
  const total = totalDurationMs(state);
  if (total <= 0) return 0;
  const elapsed = Math.max(0, nowMs - state.startedAtMs);
  return Math.min(1, elapsed / total);
}

export function remainingMs(state: ZReadingState, nowMs: number): number {
  if (state.finished) return 0;
  const total = totalDurationMs(state);
  const elapsed = Math.max(0, nowMs - state.startedAtMs);
  return Math.max(0, total - elapsed);
}

export function start(state: ZReadingState, nowMs: number): ZReadingState {
  return { ...state, startedAtMs: nowMs };
}

export function abort(state: ZReadingState): ZReadingState {
  return { ...state, finished: true };
}
