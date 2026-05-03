/**
 * 視点追従訓練 シーケンス制御エンジン（仕様書 機能 20 / screens.md 10.4.6）。
 *
 * 7 パターンを順番固定で 15 秒ずつ自動切替し、設定された周回数（1/2/3）を
 * 完走したら finished に遷移する。
 *
 * 純粋ロジック：React / RN / DOM API に依存しない。
 *
 *   createEngine({ totalLaps: 2 }, startedAtMs) → State
 *   tick(state, nowMs)        → 次状態
 *   currentPattern(state)     → 現在パターン
 *   currentPatternIndex(state) → 0..6
 *   patternElapsedMs(state, nowMs) → パターン内の経過時間
 *   remainingMs(state, nowMs) → パターン残時間
 *   abort(state)              → finished
 *
 * 切替ルール（screens.md 10.4.6）：
 *   - パターン内 15 秒経過で次パターンへ
 *   - 最後のパターンが完了 → 周回数を進める
 *   - 周回数を完走 → finished
 */

import {
  EYE_TRACE_PATTERNS,
  PATTERN_DURATION_MS,
  type EyeTracePattern,
} from './patterns';

export type TracePhase = 'running' | 'finished';

export interface TraceEngineState {
  /** 現在の周回（1-based、最大 totalLaps）。 */
  lap: number;
  /** ユーザー指定の総周回数（1〜3）。 */
  totalLaps: number;
  /** 現在のパターン index（0..6）。 */
  patternIndex: number;
  /** 現在パターンの開始時刻（仮想 ms）。 */
  patternStartedAtMs: number;
  /** フェーズ。 */
  phase: TracePhase;
}

export interface CreateEngineOptions {
  /** 周回数（1〜3、既定 1）。 */
  totalLaps: number;
  /** 起動時刻（ミリ秒）。tick で同じ時間軸を使う。 */
  startedAtMs: number;
}

/** パターン総数（7）。 */
export const TOTAL_PATTERNS = EYE_TRACE_PATTERNS.length;

/**
 * 周回数 → 総時間（ms）。1 周 = 7 パターン × 15 秒 = 105 秒（約 1 分 45 秒）。
 * 仕様書 + screens.md 10.2 では「約 2 / 4 / 6 分」と表記しているが、これは
 * カウントダウン + レビュー導入を含む概算。純粋訓練時間は 105 / 210 / 315 秒。
 */
export function totalTrainingMs(totalLaps: number): number {
  return Math.max(1, Math.floor(totalLaps)) * TOTAL_PATTERNS * PATTERN_DURATION_MS;
}

export function createEngine(opts: CreateEngineOptions): TraceEngineState {
  const totalLaps = clampLaps(opts.totalLaps);
  return {
    lap: 1,
    totalLaps,
    patternIndex: 0,
    patternStartedAtMs: opts.startedAtMs,
    phase: 'running',
  };
}

/** 周回数を 1〜3 に正規化。 */
export function clampLaps(value: number): number {
  if (!Number.isFinite(value)) return 1;
  return Math.min(3, Math.max(1, Math.floor(value)));
}

/** 現在のパターン名。 */
export function currentPattern(state: TraceEngineState): EyeTracePattern {
  const idx = ((state.patternIndex % TOTAL_PATTERNS) + TOTAL_PATTERNS) % TOTAL_PATTERNS;
  // EYE_TRACE_PATTERNS は readonly tuple、idx は 0..6 確定
  return EYE_TRACE_PATTERNS[idx] as EyeTracePattern;
}

export function currentPatternIndex(state: TraceEngineState): number {
  return ((state.patternIndex % TOTAL_PATTERNS) + TOTAL_PATTERNS) % TOTAL_PATTERNS;
}

/** パターン開始からの経過時間（ms）。 */
export function patternElapsedMs(
  state: TraceEngineState,
  nowMs: number,
): number {
  if (state.phase === 'finished') return 0;
  return Math.max(0, nowMs - state.patternStartedAtMs);
}

/** 現在パターンの残時間（ms）。 */
export function remainingMs(state: TraceEngineState, nowMs: number): number {
  if (state.phase === 'finished') return 0;
  return Math.max(0, PATTERN_DURATION_MS - patternElapsedMs(state, nowMs));
}

/** セッション全体の進捗（0..1）。完了パターン数 + 現在パターン進行率。 */
export function sessionProgress(
  state: TraceEngineState,
  nowMs: number,
): number {
  if (state.phase === 'finished') return 1;
  const completedPatterns =
    (state.lap - 1) * TOTAL_PATTERNS + currentPatternIndex(state);
  const currentRatio = patternElapsedMs(state, nowMs) / PATTERN_DURATION_MS;
  const total = state.totalLaps * TOTAL_PATTERNS;
  return Math.min(1, (completedPatterns + Math.min(1, currentRatio)) / total);
}

/**
 * 時刻を進めて次状態を返す（純関数）。
 *
 * - パターン内 15 秒経過 → 次パターン or 次周回 or finished
 * - 状態が変化した時のみ新オブジェクトを返す（参照同一性で再描画判定可能）
 */
export function tick(state: TraceEngineState, nowMs: number): TraceEngineState {
  if (state.phase === 'finished') return state;
  const elapsed = nowMs - state.patternStartedAtMs;
  if (elapsed < PATTERN_DURATION_MS) return state;

  // 次パターンへ
  const nextIdx = state.patternIndex + 1;
  if (nextIdx < TOTAL_PATTERNS) {
    return {
      ...state,
      patternIndex: nextIdx,
      patternStartedAtMs: nowMs,
    };
  }
  // 1 周完了
  if (state.lap >= state.totalLaps) {
    return { ...state, phase: 'finished' };
  }
  // 次周回の最初のパターンへ
  return {
    ...state,
    lap: state.lap + 1,
    patternIndex: 0,
    patternStartedAtMs: nowMs,
  };
}

/** ユーザー操作で中断。 */
export function abort(state: TraceEngineState): TraceEngineState {
  if (state.phase === 'finished') return state;
  return { ...state, phase: 'finished' };
}

/**
 * 「直前フレームと今フレームの間にパターンが切り替わったか？」を判定。
 * View 側で、パターン切替時に強制的に新しい単語に切り替えるために使う
 * （screens.md 10.4.4「パターン切替時にも milestone」）。
 *
 * 純粋関数 = 参照ではなく値で比較。
 */
export function patternChanged(
  prev: TraceEngineState,
  next: TraceEngineState,
): boolean {
  if (prev === next) return false;
  return prev.lap !== next.lap || prev.patternIndex !== next.patternIndex;
}
