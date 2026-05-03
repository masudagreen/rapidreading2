/**
 * タキストスコープ（瞬間表示）訓練エンジン（仕様書 機能 5 / screens.md 6.5）
 *
 * 仕様：
 * - 1 つの語または短文を中央に瞬間表示
 * - 表示時間 0.1 / 0.2 / 0.3 / 0.5 秒から選択
 * - 表示と表示の間に 0.5〜1 秒のブランク（既定 0.7 秒）
 * - 出題回数 10 / 20 / 30 から選択
 * - 日本語モード / 英単語モードを切替（語の供給は呼び出し側）
 *
 * 純粋ロジック：「現在は flash か blank か / 何問目か / 完走したか」を時刻 ms で計算する。
 * 実際の語列は呼び出し側で生成して props で渡す（vocabulary との依存はアプリ層で結線）。
 */

export type TachistFlashMs = 100 | 200 | 300 | 500;
export type TachistRoundCount = 10 | 20 | 30;
export type TachistMode = 'ja' | 'en';

export const FLASH_MS_OPTIONS: readonly TachistFlashMs[] = [100, 200, 300, 500];
export const ROUND_COUNT_OPTIONS: readonly TachistRoundCount[] = [10, 20, 30];
/** ブランク（フラッシュ間）の長さ。screens.md は 0.5〜1 秒、中央値 700ms。 */
export const DEFAULT_BLANK_MS = 700;

export type TachistPhase = 'blank' | 'flash' | 'finished';

export interface TachistState {
  /** 現在の出題インデックス（0-based、finished 時は items.length）。 */
  index: number;
  /** 出題語の配列。 */
  items: readonly string[];
  /** 1 フラッシュの長さ（ms）。 */
  flashMs: TachistFlashMs;
  /** ブランクの長さ（ms）。 */
  blankMs: number;
  /** 現フェーズの開始時刻（仮想 ms）。 */
  phaseStartedAtMs: number;
  /** 現フェーズの種別。 */
  phase: TachistPhase;
}

export interface CreateTachistArgs {
  items: readonly string[];
  flashMs: TachistFlashMs;
  blankMs?: number;
  startedAtMs?: number;
}

export function createTachist(args: CreateTachistArgs): TachistState {
  const items = args.items;
  const startedAtMs = args.startedAtMs ?? 0;
  return {
    items,
    flashMs: args.flashMs,
    blankMs: args.blankMs ?? DEFAULT_BLANK_MS,
    index: 0,
    phaseStartedAtMs: startedAtMs,
    // 開始は blank（最初のフラッシュ前にひと息おく）
    phase: items.length === 0 ? 'finished' : 'blank',
  };
}

/** 現在表示中の語（flash 中のみ）。blank / finished では undefined。 */
export function currentItem(state: TachistState): string | undefined {
  if (state.phase !== 'flash') return undefined;
  return state.items[state.index];
}

/** 残り出題数（現在含む）。 */
export function remaining(state: TachistState): number {
  if (state.phase === 'finished') return 0;
  return Math.max(0, state.items.length - state.index);
}

/** 進捗率（0..1）：完了済み出題 / 全出題。 */
export function progressRatio(state: TachistState): number {
  if (state.items.length === 0) return 1;
  if (state.phase === 'finished') return 1;
  return Math.min(1, state.index / state.items.length);
}

/**
 * 時刻を進めて次状態を返す（純関数）。
 *
 * - blank → flashMs 経過 → flash
 * - flash → blankMs 経過 → blank（次の語）または finished
 * - 1 フレームで複数遷移する可能性あり（フレームが飛んだ場合）
 */
export function tickTachist(state: TachistState, nowMs: number): TachistState {
  if (state.phase === 'finished') return state;
  let next = state;
  // 安全弁：最大 1000 回ループ（理論上ありえない）
  for (let i = 0; i < 1000; i += 1) {
    const elapsed = nowMs - next.phaseStartedAtMs;
    const dur = next.phase === 'blank' ? next.blankMs : next.flashMs;
    if (elapsed < dur) return next;
    if (next.phase === 'blank') {
      // blank → flash（同じ index の語を表示）
      next = {
        ...next,
        phase: 'flash',
        phaseStartedAtMs: next.phaseStartedAtMs + dur,
      };
    } else {
      // flash → 次の語、もしくは finished
      const nextIndex = next.index + 1;
      if (nextIndex >= next.items.length) {
        return { ...next, phase: 'finished', index: nextIndex };
      }
      next = {
        ...next,
        phase: 'blank',
        index: nextIndex,
        phaseStartedAtMs: next.phaseStartedAtMs + dur,
      };
    }
  }
  return next;
}

/** ユーザー操作で中断。 */
export function abortTachist(state: TachistState): TachistState {
  return { ...state, phase: 'finished', index: state.items.length };
}

// ------------------------------------------------------------
// 日本語モード用の語抽出
// ------------------------------------------------------------

/**
 * 日本語の文章から「短い語」を抽出する。
 *
 * - 仕様書 機能 5：5 文字以内
 * - 句読点（。、！？）で文を分け、各文をさらに短い語に分割
 * - 既存 chunker と独立した薄いヒューリスティック（タキストスコープは「瞬間認知」のため
 *   塊で意味が取りにくい長語は使わない）
 */
const HARD_PUNCT = new Set<string>(['。', '、', '！', '？', '!', '?', '「', '」', '『', '』', '（', '）', '・']);

export function extractShortWordsFromJapanese(text: string, maxLength = 5): string[] {
  if (!text) return [];
  const out: string[] = [];
  let buf = '';
  for (const ch of text) {
    if (HARD_PUNCT.has(ch) || /\s/.test(ch)) {
      if (buf.length > 0 && buf.length <= maxLength) {
        out.push(buf);
      }
      // maxLength を超える長語は更に切り分ける
      if (buf.length > maxLength) {
        for (let i = 0; i < buf.length; i += maxLength) {
          out.push(buf.slice(i, i + maxLength));
        }
      }
      buf = '';
    } else {
      buf += ch;
      if (buf.length === maxLength) {
        out.push(buf);
        buf = '';
      }
    }
  }
  if (buf.length > 0 && buf.length <= maxLength) {
    out.push(buf);
  } else if (buf.length > maxLength) {
    for (let i = 0; i < buf.length; i += maxLength) {
      out.push(buf.slice(i, i + maxLength));
    }
  }
  return out.filter((w) => w.length > 0);
}

/**
 * 出題用の語列を作る。重複が出ないように Fisher–Yates シャッフルしてから先頭 N 件。
 */
export function pickTachistItems(
  pool: readonly string[],
  count: number,
  random: () => number = Math.random,
): string[] {
  const arr = pool.slice();
  const n = Math.min(count, arr.length);
  for (let i = 0; i < n; i += 1) {
    const j = i + Math.floor(random() * (arr.length - i));
    const tmp = arr[i] as string;
    arr[i] = arr[j] as string;
    arr[j] = tmp;
  }
  return arr.slice(0, n);
}
