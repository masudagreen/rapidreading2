/**
 * 視幅拡大訓練 エンジン（仕様書 機能 4 / screens.md 6.8, 6.9）
 *
 * 仕様：
 * - 中央固定点を凝視したまま、左右に N 文節をシンメトリックに表示
 * - 視幅 N = 2 / 3 / 4 / 5（左右の文節数）
 * - 速度 CPM 連動。1 ペア（左右ぶんの文節）の表示時間 = 文字数比例
 *
 * 純粋ロジック：
 *  - 文節列を「左右ペア」に分割（chunks → pairs）
 *  - 各ペアの表示時間 = 文字数 / cpm × 60 × 1000
 *  - 時刻 ms から「現在のペアインデックス」と「left/right の文字列」を返す
 */

export type PeripheralWidth = 2 | 3 | 4 | 5;

export const PERIPHERAL_WIDTH_OPTIONS: readonly PeripheralWidth[] = [
  2, 3, 4, 5,
] as const;

export interface PeripheralPair {
  /** 左側の文節列。配列の長さは widthHalf。 */
  left: string[];
  /** 右側の文節列。配列の長さは widthHalf。 */
  right: string[];
}

/**
 * 文節列を「左右ペア」に分割する。
 *
 * 視幅 N の場合、左 N/2 文節 + 右 N/2 文節（または `Math.ceil(N/2)` と
 * `Math.floor(N/2)`）。screens.md 6.9：
 *  - 視幅 2 のとき：左 1 + 中央 + 右 1
 *  - 視幅 5 のとき：左 2 + 中央 + 右 2（折り返し可）→ 左右非対称になるが「文節数の半分」を採用
 *
 * 末尾で文節が足りない場合は左右どちらかが短くなる（pad しない）。
 */
export function splitToPairs(
  chunks: readonly string[],
  width: PeripheralWidth,
): PeripheralPair[] {
  if (chunks.length === 0) return [];
  // 視幅 = 左右両方の合計文節数。半分を左、半分を右に。
  const halfLeft = Math.ceil(width / 2);
  const halfRight = Math.floor(width / 2);
  const groupSize = halfLeft + halfRight;
  const pairs: PeripheralPair[] = [];
  for (let i = 0; i < chunks.length; i += groupSize) {
    const slice = chunks.slice(i, i + groupSize);
    const left = slice.slice(0, halfLeft);
    const right = slice.slice(halfLeft, halfLeft + halfRight);
    if (left.length === 0 && right.length === 0) continue;
    pairs.push({ left, right });
  }
  return pairs;
}

/** ペアの「文字数」（左右合計、空白除去）。 */
export function pairLength(pair: PeripheralPair): number {
  let n = 0;
  for (const c of pair.left) n += c.length;
  for (const c of pair.right) n += c.length;
  return Math.max(1, n);
}

export function pairDurationMs(pair: PeripheralPair, cpm: number): number {
  if (cpm <= 0) return 600;
  const ms = (pairLength(pair) / cpm) * 60_000;
  // 視幅拡大は瞬間性より「視野で捉える」訓練のため、最低 350ms は確保
  return Math.max(350, Math.round(ms));
}

export function totalDurationMs(
  pairs: readonly PeripheralPair[],
  cpm: number,
): number {
  let s = 0;
  for (const p of pairs) s += pairDurationMs(p, cpm);
  return s;
}

// ------------------------------------------------------------
// 状態遷移
// ------------------------------------------------------------

export interface PeripheralState {
  pairs: readonly PeripheralPair[];
  cpm: number;
  /** 現在表示中のペアインデックス（finished 時は pairs.length）。 */
  index: number;
  /** 現在ペアの表示開始時刻（仮想 ms）。 */
  startedAtMs: number;
  finished: boolean;
}

export interface CreatePeripheralArgs {
  chunks: readonly string[];
  cpm: number;
  width: PeripheralWidth;
  startedAtMs?: number;
}

export function createPeripheral(args: CreatePeripheralArgs): PeripheralState {
  const pairs = splitToPairs(args.chunks, args.width);
  return {
    pairs,
    cpm: args.cpm,
    index: 0,
    startedAtMs: args.startedAtMs ?? 0,
    finished: pairs.length === 0,
  };
}

export function currentPair(state: PeripheralState): PeripheralPair | undefined {
  if (state.finished) return undefined;
  return state.pairs[state.index];
}

export function tickPeripheral(
  state: PeripheralState,
  nowMs: number,
): PeripheralState {
  if (state.finished) return state;
  let nextIndex = state.index;
  let nextStart = state.startedAtMs;
  // 1 フレームで複数ペア進む可能性に対応
  while (nextIndex < state.pairs.length) {
    const p = state.pairs[nextIndex];
    if (!p) break;
    const dur = pairDurationMs(p, state.cpm);
    if (nowMs - nextStart < dur) {
      if (nextIndex === state.index) return state;
      return { ...state, index: nextIndex, startedAtMs: nextStart };
    }
    nextStart += dur;
    nextIndex += 1;
  }
  return { ...state, finished: true, index: state.pairs.length };
}

export function abortPeripheral(state: PeripheralState): PeripheralState {
  return { ...state, finished: true, index: state.pairs.length };
}

export function progressRatio(
  state: PeripheralState,
  nowMs: number,
): number {
  if (state.pairs.length === 0) return 1;
  if (state.finished) return 1;
  // 完了済みペアの時間 / 全時間
  const total = totalDurationMs(state.pairs, state.cpm);
  if (total <= 0) return 0;
  let acc = 0;
  for (let i = 0; i < state.index; i += 1) {
    const p = state.pairs[i];
    if (!p) continue;
    acc += pairDurationMs(p, state.cpm);
  }
  const cur = state.pairs[state.index];
  if (cur) {
    const dur = pairDurationMs(cur, state.cpm);
    const elapsed = Math.max(0, nowMs - state.startedAtMs);
    acc += Math.min(dur, elapsed);
  }
  return Math.min(1, acc / total);
}

export function remainingMs(state: PeripheralState, nowMs: number): number {
  if (state.finished) return 0;
  const total = totalDurationMs(state.pairs, state.cpm);
  let acc = 0;
  for (let i = 0; i < state.index; i += 1) {
    const p = state.pairs[i];
    if (!p) continue;
    acc += pairDurationMs(p, state.cpm);
  }
  const cur = state.pairs[state.index];
  if (cur) {
    const dur = pairDurationMs(cur, state.cpm);
    const elapsed = Math.max(0, nowMs - state.startedAtMs);
    acc += Math.min(dur, elapsed);
  }
  return Math.max(0, total - acc);
}
