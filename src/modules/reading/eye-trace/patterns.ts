/**
 * 視点追従英単語訓練 動きパターン純粋関数（仕様書 機能 20 / screens.md sprint-10/10.4.3）。
 *
 * 各パターンは「経過時間（ms） → (x, y) 正規化座標 + milestone フラグ」を返す関数。
 * (x, y) は -1..+1 の正規化座標（0,0 が中央、(-1,-1) が左上、(+1,+1) が右下）。
 * View 側で実画面サイズに掛け算して位置を決める。
 *
 * 7 必須パターン（仕様書 V3）：
 *   - vertical：上下、約 0.8 秒/片道
 *   - horizontal：左右、約 0.8 秒/片道
 *   - zigzag：4 角ジグザグ（順）右上→左下→右下→左上
 *   - zigzagReverse：4 角ジグザグ（逆）左上→右下→左下→右上
 *   - figureEight：八の字（リサジュー曲線、3 秒/周）
 *   - figureEightReverse：逆八の字（縦反転）
 *   - bounce：画面内バウンド（壁反射、200pt/秒、決定論的反射でテスト容易）
 *
 * milestone は「軌跡の節目」を表す（仕様書 10.4.4 の切替タイミング表）。
 * View 側はこのフラグを観測して、次の英単語/熟語に切替する。
 *
 * 純粋 TypeScript（フレームワーク非依存）。React/RN/DOM API に依存しない。
 */

export type EyeTracePattern =
  | 'vertical'
  | 'horizontal'
  | 'zigzag'
  | 'zigzagReverse'
  | 'figureEight'
  | 'figureEightReverse'
  | 'bounce';

export const EYE_TRACE_PATTERNS: readonly EyeTracePattern[] = [
  'vertical',
  'horizontal',
  'zigzag',
  'zigzagReverse',
  'figureEight',
  'figureEightReverse',
  'bounce',
] as const;

/** 1 パターンの長さ（ms）。仕様書 機能 20：15 秒固定。 */
export const PATTERN_DURATION_MS = 15_000;

export interface TracePoint {
  /** -1..+1 の正規化座標。 */
  x: number;
  y: number;
  /** 軌跡の節目（折り返し / 角到達 / 交差点 / 反射）であれば true。 */
  milestone: boolean;
}

/**
 * 表示ラベル（screens.md 10.2 の「含まれるパターン」+ Runner 左上）。
 */
export function patternLabel(pattern: EyeTracePattern): string {
  switch (pattern) {
    case 'vertical':
      return '上下';
    case 'horizontal':
      return '左右';
    case 'zigzag':
      return '4 角ジグザグ';
    case 'zigzagReverse':
      return '4 角ジグザグ（逆）';
    case 'figureEight':
      return '八の字';
    case 'figureEightReverse':
      return '逆八の字';
    case 'bounce':
      return '画面内バウンド';
  }
}

// ------------------------------------------------------------
// 各パターンの周期定数
// ------------------------------------------------------------

/** vertical / horizontal の半周期（端 → 反対の端）。screens.md 10.4.3：約 0.8 秒。 */
const LINEAR_HALF_MS = 800;
/** zigzag は 4 角通過で 1 周。各遷移 1.0 秒。screens.md 10.4.3。 */
const ZIGZAG_LEG_MS = 1000;
/** 八の字 1 周：3.0 秒（screens.md 10.4.3）。 */
const FIGURE_EIGHT_PERIOD_MS = 3000;
/** バウンド：壁衝突レートが「節目」になる。実速度（正規化座標 / 秒）。 */
const BOUNCE_SPEED = 1.4; // ≒ 200pt/秒（典型 360px 幅で約 252pt/秒）
/** バウンドの初期角度 deg（30〜60 度）。決定論的にテストするため固定（45 度）。 */
const BOUNCE_INIT_ANGLE_DEG = 37;

// ------------------------------------------------------------
// 内部ヘルパー
// ------------------------------------------------------------

/**
 * 「現在進行中の片道セグメントの index」と「セグメント内 0..1 の進行率」を返す。
 * 直線往復系（vertical / horizontal）と zigzag に共通。
 */
function segmentProgress(
  elapsedMs: number,
  legMs: number,
): { legIdx: number; u: number } {
  if (legMs <= 0) return { legIdx: 0, u: 0 };
  const legIdx = Math.floor(elapsedMs / legMs);
  const inLeg = elapsedMs - legIdx * legMs;
  const u = Math.min(1, Math.max(0, inLeg / legMs));
  return { legIdx, u };
}

/**
 * 「直前フレームから今フレームの間に新しいセグメントへ入ったか？」を判定。
 * セグメント開始（端到達 / 角到達）が milestone。
 */
function crossedSegmentBoundary(
  prevElapsedMs: number,
  elapsedMs: number,
  legMs: number,
): boolean {
  if (legMs <= 0) return false;
  if (prevElapsedMs < 0) return elapsedMs >= 0; // 開始フレーム
  const prevIdx = Math.floor(prevElapsedMs / legMs);
  const curIdx = Math.floor(elapsedMs / legMs);
  return curIdx > prevIdx;
}

// ------------------------------------------------------------
// 各パターン本体
// ------------------------------------------------------------

/**
 * vertical：上下を等速直線で往復。
 * leg 0：上端 (-1) → 下端 (+1)
 * leg 1：下端 (+1) → 上端 (-1)
 *
 * milestone：各 leg の開始（端到達）。
 */
function pointVertical(elapsedMs: number, prevElapsedMs: number): TracePoint {
  const { legIdx, u } = segmentProgress(elapsedMs, LINEAR_HALF_MS);
  const goingDown = legIdx % 2 === 0;
  const y = goingDown ? -1 + 2 * u : 1 - 2 * u;
  return {
    x: 0,
    y,
    milestone: crossedSegmentBoundary(prevElapsedMs, elapsedMs, LINEAR_HALF_MS),
  };
}

/**
 * horizontal：左右を等速直線で往復。
 */
function pointHorizontal(elapsedMs: number, prevElapsedMs: number): TracePoint {
  const { legIdx, u } = segmentProgress(elapsedMs, LINEAR_HALF_MS);
  const goingRight = legIdx % 2 === 0;
  const x = goingRight ? -1 + 2 * u : 1 - 2 * u;
  return {
    x,
    y: 0,
    milestone: crossedSegmentBoundary(prevElapsedMs, elapsedMs, LINEAR_HALF_MS),
  };
}

/**
 * 4 角の座標（zigzag / zigzagReverse 用）。
 * 順：右上 → 左下 → 右下 → 左上
 * 逆：左上 → 右下 → 左下 → 右上
 */
const CORNERS_FORWARD: { x: number; y: number }[] = [
  { x: 1, y: -1 },
  { x: -1, y: 1 },
  { x: 1, y: 1 },
  { x: -1, y: -1 },
];
const CORNERS_REVERSE: { x: number; y: number }[] = [
  { x: -1, y: -1 },
  { x: 1, y: 1 },
  { x: -1, y: 1 },
  { x: 1, y: -1 },
];

function zigzagAt(
  corners: { x: number; y: number }[],
  elapsedMs: number,
  prevElapsedMs: number,
): TracePoint {
  const { legIdx, u } = segmentProgress(elapsedMs, ZIGZAG_LEG_MS);
  // legIdx 番の leg は「corners[legIdx % 4] → corners[(legIdx + 1) % 4]」
  const fromIdx = legIdx % corners.length;
  const toIdx = (legIdx + 1) % corners.length;
  const from = corners[fromIdx]!;
  const to = corners[toIdx]!;
  return {
    x: from.x + (to.x - from.x) * u,
    y: from.y + (to.y - from.y) * u,
    milestone: crossedSegmentBoundary(prevElapsedMs, elapsedMs, ZIGZAG_LEG_MS),
  };
}

function pointZigzag(elapsedMs: number, prevElapsedMs: number): TracePoint {
  return zigzagAt(CORNERS_FORWARD, elapsedMs, prevElapsedMs);
}

function pointZigzagReverse(
  elapsedMs: number,
  prevElapsedMs: number,
): TracePoint {
  return zigzagAt(CORNERS_REVERSE, elapsedMs, prevElapsedMs);
}

/**
 * 八の字（リサジュー曲線）：
 *   x(θ) = sin(θ)
 *   y(θ) = sin(2θ) / 2
 * θ = 2π * (t / period)
 *
 * 交差点（中央、原点）通過 = 節目。
 * θ = 0 / π / 2π … （sin(θ)=0 かつ sin(2θ)=0）が中央通過。
 * 1 周 (2π) に 2 回中央を通る。
 */
function pointFigureEight(
  elapsedMs: number,
  prevElapsedMs: number,
): TracePoint {
  const period = FIGURE_EIGHT_PERIOD_MS;
  const theta = (2 * Math.PI * (elapsedMs % period)) / period;
  const x = Math.sin(theta) * 0.95; // 端で 95% に抑える（端ぎりぎりまで届く）
  const y = (Math.sin(2 * theta) / 2) * 0.95;
  // 中央通過：θ = 0 or π。1 周 = period、半周 = period / 2 ごと。
  const halfPeriod = period / 2;
  const milestone = crossedSegmentBoundary(prevElapsedMs, elapsedMs, halfPeriod);
  return { x, y, milestone };
}

/**
 * 逆八の字：八の字の y を反転（上下対称）。中央通過タイミングは同じ。
 */
function pointFigureEightReverse(
  elapsedMs: number,
  prevElapsedMs: number,
): TracePoint {
  const p = pointFigureEight(elapsedMs, prevElapsedMs);
  return { x: p.x, y: -p.y, milestone: p.milestone };
}

/**
 * 画面内バウンド（壁反射、決定論シミュレーション）。
 *
 * 内部状態は持たないが、(x, y) は弾道方程式から閉形式で計算する。
 *
 * x(t) = trianglePath(x0 + vx * t)
 *   - x0 = 0、vx = cos(angle) * speed
 *   - 値は -1..+1 を反復する三角波
 *
 * milestone = 「壁との衝突を新たに通過したか」
 *   - 壁衝突は x = ±1 または y = ±1 への到達 = ax = (x0 + vx*t) が奇数 + 1 を跨ぐタイミング
 *   - 簡略化：x または y のセグメント境界（unit interval を跨いだ回数の合算）が増えたら milestone
 */
function pointBounce(elapsedMs: number, prevElapsedMs: number): TracePoint {
  const angle = (BOUNCE_INIT_ANGLE_DEG * Math.PI) / 180;
  const vx = Math.cos(angle) * BOUNCE_SPEED;
  const vy = Math.sin(angle) * BOUNCE_SPEED;
  const tSec = elapsedMs / 1000;
  const xPath = vx * tSec; // 仮想的に -∞..+∞
  const yPath = vy * tSec;
  const x = trianglePath(xPath);
  const y = trianglePath(yPath);

  // milestone：x または y が「壁反射点」（=trianglePath が ±1 ピークに達する瞬間）を
  // 跨いだとき。trianglePath は周期 4 で v=±1, ±3, ±5, ... が壁。
  // v=0, ±2, ±4, ... は中央通過（壁ではない）なので milestone にしない。
  const prevTSec = prevElapsedMs / 1000;
  const prevXPath = vx * prevTSec;
  const prevYPath = vy * prevTSec;
  const milestone =
    prevElapsedMs < 0
      ? elapsedMs >= 0
      : crossedBouncePoint(prevXPath, xPath) ||
        crossedBouncePoint(prevYPath, yPath);

  return { x, y, milestone };
}

/**
 * 三角波：unit interval -1..+1 の往復。
 * v が周期 4 の三角波（v=0 → 0、v=1 → 1、v=2 → 0、v=3 → -1、v=4 → 0...）
 * とすると、本物の壁反射に対応する。
 *
 * | s = ((v + 3) mod 4) - 1 を四範囲に展開した三角形を作る。
 */
function trianglePath(v: number): number {
  // v を周期 4 でラップ、-2..+2 の範囲に。
  let m = ((v + 1) % 4 + 4) % 4; // 0..4
  // m が 0..2 → 増加 -1..+1、2..4 → 減少 +1..-1
  if (m <= 2) {
    return -1 + m; // -1 → +1
  }
  return 3 - m; // +1 → -1
}

/** 値域 path において、prev → cur の間で整数境界を跨いだか。 */
function crossedIntegerBoundary(prev: number, cur: number): boolean {
  if (prev === cur) return false;
  const lo = Math.min(prev, cur);
  const hi = Math.max(prev, cur);
  return Math.floor(hi) > Math.floor(lo);
}

/**
 * bounce 専用：trianglePath の壁反射点（v が奇数）を跨いだか。
 * v=0/±2/±4/... の中央通過は跨いでも false（=直線運動の途中なので milestone にしない）。
 *
 * 「区間 (lo, hi] に奇数の整数が存在する」を `floor((v+1)/2)` の差分で判定する。
 *   - 奇数 k のたびに floor((k+1)/2) は (k+1)/2 ジャンプ
 *   - 偶数 k のたびに floor((k+1)/2) は変化しない
 *   - 例：lo=0, hi=1 → floor(1) - floor(0.5) = 1 - 0 = 1（v=1 で壁、true）
 *         lo=1.5, hi=2.5 → floor(1.75) - floor(1.25) = 1 - 1 = 0（中央通過のみ、false）
 */
function crossedBouncePoint(prev: number, cur: number): boolean {
  if (prev === cur) return false;
  const lo = Math.min(prev, cur);
  const hi = Math.max(prev, cur);
  return Math.floor((hi + 1) / 2) > Math.floor((lo + 1) / 2);
}

// ------------------------------------------------------------
// 公開：パターン関数ディスパッチ
// ------------------------------------------------------------

/**
 * パターンの (x, y, milestone) を返す。
 *
 * @param pattern  動きパターン
 * @param elapsedMs  パターン開始時刻からの経過時間（>=0）
 * @param prevElapsedMs  直前フレームの経過時間（初回は < 0 を渡すと開始 milestone を発火）
 * @param speedScale  reduce-motion 時に 0.5 などを渡せる（既定 1.0）
 */
export function pointAt(
  pattern: EyeTracePattern,
  elapsedMs: number,
  prevElapsedMs: number = elapsedMs - 16,
  speedScale: number = 1,
): TracePoint {
  const safeScale = speedScale > 0 ? speedScale : 1;
  // 速度を遅くする = elapsed を縮小（同じ位置に到達するのに長く時間が必要）
  const e = Math.max(0, elapsedMs * safeScale);
  const p = Math.max(-1, prevElapsedMs * safeScale);
  switch (pattern) {
    case 'vertical':
      return pointVertical(e, p);
    case 'horizontal':
      return pointHorizontal(e, p);
    case 'zigzag':
      return pointZigzag(e, p);
    case 'zigzagReverse':
      return pointZigzagReverse(e, p);
    case 'figureEight':
      return pointFigureEight(e, p);
    case 'figureEightReverse':
      return pointFigureEightReverse(e, p);
    case 'bounce':
      return pointBounce(e, p);
  }
}
