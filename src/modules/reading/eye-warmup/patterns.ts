/**
 * 眼筋トレーニング パターン純粋関数（仕様書 機能 6 / screens.md 6.2）。
 *
 * 各パターンは「時刻 t (0..1) → (x, y)」の関数として定義する。
 * (x, y) は -1..+1 の正規化座標（0,0 が中央、(-1,-1) が左上、(+1,+1) が右下）。
 * View 側で実画面サイズに掛け算して位置を決める。
 *
 * 4 種類：
 *  - vertical：上下（縦方向直線、6 秒 1 周）
 *  - horizontal：左右（横方向直線、6 秒 1 周）
 *  - diagonal：対角（左上↔右下 と 右上↔左下 を交互、8 秒 1 周）
 *  - circular：楕円軌道（横長、6 秒 1 周）
 *
 * すべて linear 等速。RN / DOM API 非依存（純粋 TypeScript）。
 */

export type EyePattern = 'vertical' | 'horizontal' | 'diagonal' | 'circular';

export const EYE_PATTERNS: readonly EyePattern[] = [
  'vertical',
  'horizontal',
  'diagonal',
  'circular',
] as const;

export interface EyePoint {
  /** -1..+1 の正規化座標。 */
  x: number;
  y: number;
}

/** パターンごとの 1 周期（ミリ秒）。screens.md 6.2 の表に従う。 */
export function periodMs(pattern: EyePattern): number {
  switch (pattern) {
    case 'vertical':
    case 'horizontal':
    case 'circular':
      return 6000;
    case 'diagonal':
      return 8000;
  }
}

/**
 * パターンに沿って時刻 t（0..1）の正規化座標を返す。
 *
 * - t < 0 や t >= 1 は周期内に正規化される（mod 1）
 * - vertical: 上端 → 下端 → 上端 を 1 周期で往復
 * - horizontal: 左 → 右 → 左 を 1 周期で往復
 * - diagonal: 前半 0..0.5 で左上→右下、後半 0.5..1 で右上→左下
 * - circular: 楕円軌道（横長 0.9 : 縦短 0.7）。0 で右端から開始
 */
export function pointAt(pattern: EyePattern, t: number): EyePoint {
  // 周期内に正規化（負値も対応）
  const normalized = ((t % 1) + 1) % 1;

  switch (pattern) {
    case 'vertical':
      return { x: 0, y: triangleWave(normalized) };
    case 'horizontal':
      return { x: triangleWave(normalized), y: 0 };
    case 'diagonal': {
      // 前半は左上→右下、後半は右上→左下
      // t=0.5 ちょうどは「前半の右下到達」として扱い、t>0.5 から「右上スタート」
      if (normalized <= 0.5) {
        const u = normalized * 2; // 0..1
        return { x: -1 + 2 * u, y: -1 + 2 * u };
      }
      const u = (normalized - 0.5) * 2; // 0..1
      return { x: 1 - 2 * u, y: -1 + 2 * u };
    }
    case 'circular': {
      const angle = normalized * Math.PI * 2;
      // 横長楕円（safe area を意識して縦は控えめ）
      return {
        x: Math.cos(angle) * 0.9,
        y: Math.sin(angle) * 0.7,
      };
    }
  }
}

/**
 * 三角波：u ∈ [0,1] に対し
 *   u=0   → -1
 *   u=0.5 → +1
 *   u=1   → -1
 * を返す（直線往復）。
 */
function triangleWave(u: number): number {
  if (u <= 0.5) {
    return -1 + 4 * u; // -1..+1
  }
  return 3 - 4 * u; // +1..-1
}

/**
 * 経過時間（ミリ秒）から、パターンの正規化時刻 t を返す。
 * View 側で `requestAnimationFrame` の `now` を渡すと、その時点の位置が引ける。
 */
export function tFromElapsed(pattern: EyePattern, elapsedMs: number): number {
  const p = periodMs(pattern);
  if (p <= 0) return 0;
  return (elapsedMs % p) / p;
}

// ------------------------------------------------------------
// セット進行ロジック
// ------------------------------------------------------------

/** 1 セットの長さ（ms）。仕様書 機能 6：30 秒固定。 */
export const SET_DURATION_MS = 30_000;
/** セット間の休憩（ms）。仕様書：5 秒。 */
export const REST_DURATION_MS = 5_000;

export type EyePhase = 'running' | 'resting' | 'finished';

export interface EyeRunState {
  /** 現在のセット番号（1-based、最大 totalSets）。 */
  setIndex: number;
  /** ユーザー指定の総セット数。 */
  totalSets: number;
  /** 現在のフェーズ（running = 訓練中、resting = 休憩、finished = 完走）。 */
  phase: EyePhase;
  /** 現在フェーズの開始時刻（仮想 ms）。 */
  phaseStartedAtMs: number;
}

export function createEyeRun(
  totalSets: number,
  startedAtMs: number,
): EyeRunState {
  const total = Math.max(1, Math.floor(totalSets));
  return {
    setIndex: 1,
    totalSets: total,
    phase: 'running',
    phaseStartedAtMs: startedAtMs,
  };
}

/** 残り時間（現在フェーズの残り、ms）。 */
export function phaseRemainingMs(state: EyeRunState, nowMs: number): number {
  if (state.phase === 'finished') return 0;
  const dur = state.phase === 'running' ? SET_DURATION_MS : REST_DURATION_MS;
  return Math.max(0, dur - (nowMs - state.phaseStartedAtMs));
}

/**
 * 時刻を進めて次状態を返す（純関数）。
 *
 *  - running 中で 30 秒経過 → 次セットがあれば resting、無ければ finished
 *  - resting 中で 5 秒経過  → setIndex を進めて running に戻る
 */
export function advanceEye(state: EyeRunState, nowMs: number): EyeRunState {
  if (state.phase === 'finished') return state;
  const dur = state.phase === 'running' ? SET_DURATION_MS : REST_DURATION_MS;
  const elapsed = nowMs - state.phaseStartedAtMs;
  if (elapsed < dur) return state;

  if (state.phase === 'running') {
    if (state.setIndex >= state.totalSets) {
      return { ...state, phase: 'finished' };
    }
    return { ...state, phase: 'resting', phaseStartedAtMs: nowMs };
  }
  // resting 終了 → 次セット開始
  return {
    ...state,
    phase: 'running',
    setIndex: state.setIndex + 1,
    phaseStartedAtMs: nowMs,
  };
}

/** ユーザー操作で中断。 */
export function abortEye(state: EyeRunState): EyeRunState {
  return { ...state, phase: 'finished' };
}
