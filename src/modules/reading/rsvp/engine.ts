/**
 * RSVP 訓練エンジン（純粋ロジック）
 *
 * 仕様書 機能 1：
 * - 画面中央に 1 文節ずつ高速フラッシュ表示
 * - CPM（Characters Per Minute）に応じて表示時間を変える
 * - 一時停止 / 再開 / 終了
 *
 * 設計：
 * - フレームワーク非依存（React / RN / DOM API に import 依存しない）
 * - 「何を表示するか」「どれくらい表示するか」「次に進むか」だけを決める
 * - 実際のタイマー（requestAnimationFrame / setTimeout）は呼び出し側に任せる
 *   → テスト時に時間を進めて検証しやすい
 */

export interface RsvpEngineState {
  /** 現在表示中のチャンクのインデックス（0-based）。end の場合は chunks.length と等しい。 */
  index: number;
  /** チャンク列。 */
  chunks: readonly string[];
  /** CPM（Characters Per Minute）。150〜900 を想定。 */
  cpm: number;
  /** 現在のチャンクを表示し始めた仮想時刻（エンジン内部の累積 ms）。 */
  startedAtMs: number;
  /** 一時停止中なら true。 */
  paused: boolean;
  /** 完走したら true。 */
  finished: boolean;
}

/**
 * 表示時間（ms）= 文字数 / CPM × 60 × 1000
 *
 * - 句読点の含まれるチャンクも文字数として数える（自然な読みリズム）
 * - 1 チャンクの最低表示時間は 120ms（あまりに速いとフラッシュが見えない）
 */
export function computeDurationMs(chunkLength: number, cpm: number): number {
  if (cpm <= 0) return 600; // 異常値はデフォルト
  const ms = (chunkLength / cpm) * 60 * 1000;
  return Math.max(120, Math.round(ms));
}

/** 訓練全体の予想所要時間（ms）。残時間表示・サマリー用。 */
export function totalDurationMs(chunks: readonly string[], cpm: number): number {
  let total = 0;
  for (const c of chunks) total += computeDurationMs(c.length, cpm);
  return total;
}

/** 現在のチャンクを取得（finished 時は undefined）。 */
export function currentChunk(state: RsvpEngineState): string | undefined {
  if (state.finished) return undefined;
  return state.chunks[state.index];
}

/** 進捗率（0..1）。表示中チャンクの完了分も加味する。 */
export function progressRatio(state: RsvpEngineState, nowMs: number): number {
  if (state.chunks.length === 0) return 0;
  if (state.finished) return 1;
  const completedChars = sumLengths(state.chunks, 0, state.index);
  const total = sumLengths(state.chunks, 0, state.chunks.length);
  if (total === 0) return 0;
  // 現在のチャンクの中での経過率（一時停止時は 0 として扱う）
  let intra = 0;
  if (!state.paused) {
    const cur = state.chunks[state.index];
    if (cur) {
      const elapsed = Math.max(0, nowMs - state.startedAtMs);
      const dur = computeDurationMs(cur.length, state.cpm);
      const ratio = Math.min(1, elapsed / dur);
      intra = cur.length * ratio;
    }
  }
  return Math.min(1, (completedChars + intra) / total);
}

function sumLengths(chunks: readonly string[], start: number, end: number): number {
  let s = 0;
  for (let i = start; i < end; i += 1) s += (chunks[i] ?? '').length;
  return s;
}

/** 残時間（ms）。一時停止時はその瞬間の残量。 */
export function remainingMs(state: RsvpEngineState, nowMs: number): number {
  if (state.finished) return 0;
  // 残りチャンクの合計
  let rest = 0;
  for (let i = state.index + 1; i < state.chunks.length; i += 1) {
    rest += computeDurationMs((state.chunks[i] ?? '').length, state.cpm);
  }
  // 現在のチャンクの残り時間
  const cur = state.chunks[state.index];
  if (cur) {
    const dur = computeDurationMs(cur.length, state.cpm);
    if (state.paused) {
      // 一時停止中は経過分は据え置き（再開時に startedAtMs を巻き戻す運用）
      rest += dur;
    } else {
      const elapsed = Math.max(0, nowMs - state.startedAtMs);
      rest += Math.max(0, dur - elapsed);
    }
  }
  return rest;
}

// ------------------------------------------------------------
// 状態遷移
// ------------------------------------------------------------

export interface CreateEngineArgs {
  chunks: readonly string[];
  cpm: number;
  /** 訓練開始の仮想時刻。テストで固定したい場合に渡す。 */
  startedAtMs?: number;
}

export function createEngine(args: CreateEngineArgs): RsvpEngineState {
  return {
    chunks: args.chunks,
    cpm: args.cpm,
    index: 0,
    startedAtMs: args.startedAtMs ?? 0,
    paused: false,
    finished: args.chunks.length === 0,
  };
}

/**
 * 時刻を進める。state を更新せずに次状態を返す（純関数）。
 *
 * - paused 中は何もしない（startedAtMs を巻き戻す責務は pause/resume 側）
 * - 現在のチャンクの表示時間を超えていたら次のチャンクへ
 * - 末尾を超えたら finished = true
 */
export function tick(state: RsvpEngineState, nowMs: number): RsvpEngineState {
  if (state.paused || state.finished) return state;
  const cur = state.chunks[state.index];
  if (!cur) {
    return { ...state, finished: true };
  }
  const dur = computeDurationMs(cur.length, state.cpm);
  const elapsed = nowMs - state.startedAtMs;
  if (elapsed < dur) return state;

  // 次のチャンクへ。複数進めるべきケース（重い JS でフレームが飛んだ）にも対応
  let nextIndex = state.index;
  let nextStart = state.startedAtMs;
  let remaining = elapsed;
  while (nextIndex < state.chunks.length) {
    const c = state.chunks[nextIndex];
    if (!c) break;
    const d = computeDurationMs(c.length, state.cpm);
    if (remaining < d) break;
    remaining -= d;
    nextIndex += 1;
    nextStart = nowMs - remaining;
  }
  if (nextIndex >= state.chunks.length) {
    return { ...state, finished: true, index: state.chunks.length };
  }
  return { ...state, index: nextIndex, startedAtMs: nextStart };
}

/**
 * 一時停止。
 * 経過時間を埋め込むため pause した時刻と startedAtMs の差分を保持する。
 */
export function pause(state: RsvpEngineState, nowMs: number): RsvpEngineState {
  if (state.paused || state.finished) return state;
  // 経過分を「マイナスのオフセット」として startedAtMs に埋め込む
  // 再開時に resume(state, newNow) で newNow - elapsedAtPause を新しい startedAtMs にする
  const elapsed = Math.max(0, nowMs - state.startedAtMs);
  // 一時停止中は startedAtMs に「すでにこれだけ経過していた」を残しておく
  return { ...state, paused: true, startedAtMs: -elapsed };
}

/** 再開。pause で記録した経過分を巻き戻す。 */
export function resume(state: RsvpEngineState, nowMs: number): RsvpEngineState {
  if (!state.paused || state.finished) return state;
  // pause 時に startedAtMs に -elapsed を保存していると仮定
  const elapsedAtPause = state.startedAtMs <= 0 ? -state.startedAtMs : 0;
  return { ...state, paused: false, startedAtMs: nowMs - elapsedAtPause };
}

/** ユーザーが × ボタンで終了。 */
export function finish(state: RsvpEngineState): RsvpEngineState {
  return { ...state, finished: true };
}

/** CPM を実行中に変更（仕様書では設定画面側で変えるが、念のためサポート）。 */
export function setCpm(state: RsvpEngineState, cpm: number): RsvpEngineState {
  return { ...state, cpm };
}
