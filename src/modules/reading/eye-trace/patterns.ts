/**
 * 視点追従英単語訓練 動きパターン純粋関数（仕様書 機能 20 / screens.md sprint-10/10.4.3）。
 *
 * 各パターンは「経過時間（ms） → (x, y) 正規化座標 + milestone フラグ」を返す関数。
 * (x, y) は -1..+1 の正規化座標（0,0 が中央、(-1,-1) が左上、(+1,+1) が右下）。
 * View 側で実画面サイズに掛け算して位置を決める。
 *
 * 7 必須パターン（v1.3）：
 *   - vertical：上下、約 0.8 秒/片道
 *   - horizontal：左右、約 0.8 秒/片道
 *   - zigzag：4 角ジグザグ（順）左上→右下→右上→左下→左上
 *   - zigzagReverse：4 角ジグザグ（逆）左上→左下→右上→右下→左上
 *   - figureEight：八の字（リサジュー曲線、3 秒/周）
 *   - figureEightReverse：逆八の字（縦反転）
 *   - bounce：画面内バウンド（壁反射、決定論的反射でテスト容易）
 *
 * v1.3：方向によらず点の移動速度（pt/sec）を一定にする `field` オプションを追加。
 * `field` を渡すと、各 leg の物理距離 / 基準速度（pt/sec）で時間を決める。
 * 渡さなかった場合は従来通り「正規化座標基準の固定時間」で動作する（テスト互換）。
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
 * パターンを描画するフィールドの実サイズ（pt）。
 *
 * 渡されたとき、内部の leg 時間は「物理距離 / 基準速度」で決まり、
 * 方向に依存しない一定の pt/sec で動く。
 *
 * `width` / `height` には EyeTraceRunnerView の `fieldHalfW` / `fieldHalfH` を 2 倍した値
 * （= 端から端までの実距離 px）を渡すのが正しい。
 */
export interface FieldShape {
  /** 端から端までの実距離（pt）。 */
  width: number;
  /** 端から端までの実距離（pt）。 */
  height: number;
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
// 各パターンの周期定数（field 未指定時に使う「正規化座標基準」の値）
// ------------------------------------------------------------

/** vertical / horizontal の半周期（端 → 反対の端）。 */
const LINEAR_HALF_MS = 800;
/** zigzag は 1 leg の時間（field 未指定時）。 */
const ZIGZAG_LEG_MS = 1000;
/** 八の字 1 周：3.0 秒。 */
const FIGURE_EIGHT_PERIOD_MS = 3000;
/** バウンド：壁衝突レートが「節目」になる。実速度（正規化座標 / 秒）。 */
const BOUNCE_SPEED = 1.4; // ≒ 200pt/秒（典型 360px 幅で約 252pt/秒）
/** バウンドの初期角度 deg（30〜60 度）。決定論的にテストするため固定（45 度）。 */
const BOUNCE_INIT_ANGLE_DEG = 37;

/**
 * field 指定時の基準速度（pt/sec）。
 * vertical pattern の片道 800ms × 想定 480pt = 600 pt/sec を採用。
 */
const TARGET_SPEED_PT_PER_SEC = 600;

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

/** 物理距離 (pt) → leg 時間 (ms)。 */
function legMsForDistance(distancePt: number): number {
  if (!Number.isFinite(distancePt) || distancePt <= 0) return 1;
  return Math.max(1, (distancePt / TARGET_SPEED_PT_PER_SEC) * 1000);
}

/** 「直前から今フレームの間に整数境界を跨いだ回数」（一様 leg）を判定。 */
function crossedFloor(
  prevElapsedMs: number,
  elapsedMs: number,
  legMs: number,
): boolean {
  return crossedSegmentBoundary(prevElapsedMs, elapsedMs, legMs);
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
function pointVertical(
  elapsedMs: number,
  prevElapsedMs: number,
  field?: FieldShape,
): TracePoint {
  const legMs = field ? legMsForDistance(field.height) : LINEAR_HALF_MS;
  const { legIdx, u } = segmentProgress(elapsedMs, legMs);
  const goingDown = legIdx % 2 === 0;
  const y = goingDown ? -1 + 2 * u : 1 - 2 * u;
  return {
    x: 0,
    y,
    milestone: crossedSegmentBoundary(prevElapsedMs, elapsedMs, legMs),
  };
}

/**
 * horizontal：左右を等速直線で往復。
 */
function pointHorizontal(
  elapsedMs: number,
  prevElapsedMs: number,
  field?: FieldShape,
): TracePoint {
  const legMs = field ? legMsForDistance(field.width) : LINEAR_HALF_MS;
  const { legIdx, u } = segmentProgress(elapsedMs, legMs);
  const goingRight = legIdx % 2 === 0;
  const x = goingRight ? -1 + 2 * u : 1 - 2 * u;
  return {
    x,
    y: 0,
    milestone: crossedSegmentBoundary(prevElapsedMs, elapsedMs, legMs),
  };
}

/**
 * 4 角の座標（zigzag / zigzagReverse 用、v1.3）。
 * 順：左上 → 右下 → 右上 → 左下 → 左上
 * 逆：左上 → 左下 → 右上 → 右下 → 左上
 */
const CORNERS_FORWARD: { x: number; y: number }[] = [
  { x: -1, y: -1 }, // 左上
  { x: 1, y: 1 }, // 右下
  { x: 1, y: -1 }, // 右上
  { x: -1, y: 1 }, // 左下
];
const CORNERS_REVERSE: { x: number; y: number }[] = [
  { x: -1, y: -1 }, // 左上
  { x: -1, y: 1 }, // 左下
  { x: 1, y: -1 }, // 右上
  { x: 1, y: 1 }, // 右下
];

/**
 * 不等長 leg の各 leg 時間配列（field 指定時）。leg 数は corners.length。
 * 各 leg 時間 = 物理距離 / 基準速度。
 */
function zigzagLegTimes(
  corners: { x: number; y: number }[],
  field: FieldShape | undefined,
): number[] {
  const times: number[] = [];
  for (let i = 0; i < corners.length; i += 1) {
    const from = corners[i]!;
    const to = corners[(i + 1) % corners.length]!;
    if (field) {
      // 正規化 (-1..+1) なので diff×0.5 が画面比率。距離 = sqrt((dx*halfW)² + (dy*halfH)²) × 2
      const dx = (to.x - from.x) * 0.5 * field.width;
      const dy = (to.y - from.y) * 0.5 * field.height;
      const distance = Math.sqrt(dx * dx + dy * dy);
      times.push(legMsForDistance(distance));
    } else {
      times.push(ZIGZAG_LEG_MS);
    }
  }
  return times;
}

/**
 * 不等長 leg の zigzag。各 leg 時間が異なる場合の進行率と milestone を計算する。
 */
function zigzagAt(
  corners: { x: number; y: number }[],
  elapsedMs: number,
  prevElapsedMs: number,
  field?: FieldShape,
): TracePoint {
  const legTimes = zigzagLegTimes(corners, field);
  const cycleMs = legTimes.reduce((s, t) => s + t, 0);
  if (cycleMs <= 0) {
    return { x: corners[0]!.x, y: corners[0]!.y, milestone: prevElapsedMs < 0 };
  }
  const tInCycle = ((elapsedMs % cycleMs) + cycleMs) % cycleMs;

  // 現在 leg を二分探索的に見つける（leg 数は ~4 なので線形でよい）。
  let acc = 0;
  let legIdx = 0;
  for (let i = 0; i < legTimes.length; i += 1) {
    if (tInCycle < acc + legTimes[i]!) {
      legIdx = i;
      break;
    }
    acc += legTimes[i]!;
  }
  const inLeg = tInCycle - acc;
  const u = Math.min(1, Math.max(0, inLeg / Math.max(1, legTimes[legIdx]!)));
  const from = corners[legIdx]!;
  const to = corners[(legIdx + 1) % corners.length]!;

  // milestone：「直前フレームと今フレームの間に leg 開始時刻を跨いだか」
  // = サイクル内で今 leg の開始時刻を前後する瞬間。
  const milestone = crossedZigzagBoundary(prevElapsedMs, elapsedMs, legTimes);

  return {
    x: from.x + (to.x - from.x) * u,
    y: from.y + (to.y - from.y) * u,
    milestone,
  };
}

/** 不等長 leg の境界跨ぎ判定。 */
function crossedZigzagBoundary(
  prevElapsedMs: number,
  elapsedMs: number,
  legTimes: number[],
): boolean {
  const cycleMs = legTimes.reduce((s, t) => s + t, 0);
  if (cycleMs <= 0) return false;
  if (prevElapsedMs < 0) return elapsedMs >= 0; // 開始
  // 連続するサイクル/leg を全部見て、prev..cur の間に leg start がある？
  // prev/cur の絶対 ms から、サイクル境界、leg 境界をすべて並べる。
  if (prevElapsedMs >= elapsedMs) return false;
  // leg start 時刻一覧（サイクル毎、prev..cur 範囲）。
  // 単純: cycle 単位で複数サイクル含むときも対応。
  const startCycle = Math.floor(prevElapsedMs / cycleMs);
  const endCycle = Math.floor(elapsedMs / cycleMs);
  for (let c = startCycle; c <= endCycle; c += 1) {
    let acc = c * cycleMs;
    for (let i = 0; i < legTimes.length; i += 1) {
      const start = acc;
      if (start > prevElapsedMs && start <= elapsedMs) return true;
      acc += legTimes[i]!;
    }
  }
  return false;
}

function pointZigzag(
  elapsedMs: number,
  prevElapsedMs: number,
  field?: FieldShape,
): TracePoint {
  return zigzagAt(CORNERS_FORWARD, elapsedMs, prevElapsedMs, field);
}

function pointZigzagReverse(
  elapsedMs: number,
  prevElapsedMs: number,
  field?: FieldShape,
): TracePoint {
  return zigzagAt(CORNERS_REVERSE, elapsedMs, prevElapsedMs, field);
}

/**
 * 八の字（リサジュー曲線）：
 *   x_norm(θ) = sin(θ) * 0.95
 *   y_norm(θ) = sin(2θ) / 2 * 0.95
 *
 * field 指定時は **弧長パラメタ化**で物理速度 (pt/sec) を一定にする。
 * 振幅は (halfW * 0.95, halfH * 0.475) なので、リサジューに沿った瞬間速度は
 * 0..max まで変動する。これを arc length s(θ) で正規化することで、
 * elapsedMs → s_target → θ の探索により等速で動かす。
 *
 * milestone：中央通過（θ=0, π, 2π…）= 弧長で半周ごとに発火。
 */

interface FigureEightTable {
  /** key: `${width}x${height}` */
  width: number;
  height: number;
  totalLength: number;
  samples: number[];
}

let cachedFigureEightTable: FigureEightTable | null = null;
const FIGURE_EIGHT_SAMPLES = 64;

function getFigureEightTable(field: FieldShape): FigureEightTable {
  if (
    cachedFigureEightTable &&
    cachedFigureEightTable.width === field.width &&
    cachedFigureEightTable.height === field.height
  ) {
    return cachedFigureEightTable;
  }
  const halfW = field.width / 2;
  const halfH = field.height / 2;
  const ax = halfW * 0.95;
  const ay = halfH * 0.475; // y 振幅は halfH * 0.475（=halfH * 0.95 / 2）
  const samples: number[] = [0];
  let prevX = 0;
  let prevY = 0;
  let acc = 0;
  for (let i = 1; i <= FIGURE_EIGHT_SAMPLES; i += 1) {
    const theta = (2 * Math.PI * i) / FIGURE_EIGHT_SAMPLES;
    const x = ax * Math.sin(theta);
    const y = ay * Math.sin(2 * theta);
    const dx = x - prevX;
    const dy = y - prevY;
    acc += Math.sqrt(dx * dx + dy * dy);
    samples.push(acc);
    prevX = x;
    prevY = y;
  }
  const t: FigureEightTable = {
    width: field.width,
    height: field.height,
    totalLength: acc,
    samples,
  };
  cachedFigureEightTable = t;
  return t;
}

/** arc length s に対応する θ を線形補間で求める。 */
function thetaForArcLength(table: FigureEightTable, s: number): number {
  const len = table.totalLength;
  if (len <= 0) return 0;
  const sNorm = ((s % len) + len) % len;
  let lo = 0;
  let hi = table.samples.length - 1;
  while (lo < hi) {
    const mid = (lo + hi) >> 1;
    if (table.samples[mid]! < sNorm) lo = mid + 1;
    else hi = mid;
  }
  const idxHi = Math.max(1, lo);
  const idxLo = idxHi - 1;
  const sLo = table.samples[idxLo]!;
  const sHi = table.samples[idxHi]!;
  const frac = sHi > sLo ? (sNorm - sLo) / (sHi - sLo) : 0;
  return ((idxLo + frac) / FIGURE_EIGHT_SAMPLES) * 2 * Math.PI;
}

function pointFigureEight(
  elapsedMs: number,
  prevElapsedMs: number,
  field?: FieldShape,
): TracePoint {
  if (!field) {
    // テスト互換：固定周期で角速度一定（瞬間速度は変動）。
    const period = FIGURE_EIGHT_PERIOD_MS;
    const theta = (2 * Math.PI * (elapsedMs % period)) / period;
    const x = Math.sin(theta) * 0.95;
    const y = (Math.sin(2 * theta) / 2) * 0.95;
    const halfPeriod = period / 2;
    const milestone = crossedFloor(prevElapsedMs, elapsedMs, halfPeriod);
    return { x, y, milestone };
  }
  // field 指定：弧長パラメタ化で等速。
  const table = getFigureEightTable(field);
  const period = (table.totalLength / TARGET_SPEED_PT_PER_SEC) * 1000;
  if (period <= 0) return { x: 0, y: 0, milestone: prevElapsedMs < 0 };

  const sCurrent = ((elapsedMs % period) / period) * table.totalLength;
  const theta = thetaForArcLength(table, sCurrent);
  const xNorm = Math.sin(theta) * 0.95;
  const yNorm = (Math.sin(2 * theta) / 2) * 0.95;

  // milestone：弧長半周ごと（中央通過に近いタイミング）
  let milestone = false;
  if (prevElapsedMs < 0) {
    milestone = elapsedMs >= 0;
  } else if (elapsedMs > prevElapsedMs) {
    const halfL = table.totalLength / 2;
    const prevS = ((prevElapsedMs / period) * table.totalLength);
    const curS = ((elapsedMs / period) * table.totalLength);
    milestone = Math.floor(curS / halfL) > Math.floor(prevS / halfL);
  }
  return { x: xNorm, y: yNorm, milestone };
}

function pointFigureEightReverse(
  elapsedMs: number,
  prevElapsedMs: number,
  field?: FieldShape,
): TracePoint {
  const p = pointFigureEight(elapsedMs, prevElapsedMs, field);
  return { x: p.x, y: -p.y, milestone: p.milestone };
}

/**
 * 画面内バウンド（壁反射、決定論シミュレーション）。
 *
 * field 指定時は、x/y それぞれ「速度 sin(angle)/cos(angle) × 基準 px/sec ÷ 半幅/半高」
 * で正規化座標の単位時間あたり進行量を計算し、方向に依らず物理速度を一定にする。
 */
function pointBounce(
  elapsedMs: number,
  prevElapsedMs: number,
  field?: FieldShape,
): TracePoint {
  const angle = (BOUNCE_INIT_ANGLE_DEG * Math.PI) / 180;
  const tSec = elapsedMs / 1000;
  const prevTSec = prevElapsedMs / 1000;

  let vxNorm: number;
  let vyNorm: number;
  if (field) {
    // 物理速度 (px/sec) = TARGET_SPEED_PT_PER_SEC. 角度成分で配分。
    const speedPt = TARGET_SPEED_PT_PER_SEC;
    const halfW = Math.max(1, field.width / 2);
    const halfH = Math.max(1, field.height / 2);
    vxNorm = (Math.cos(angle) * speedPt) / halfW;
    vyNorm = (Math.sin(angle) * speedPt) / halfH;
  } else {
    vxNorm = Math.cos(angle) * BOUNCE_SPEED;
    vyNorm = Math.sin(angle) * BOUNCE_SPEED;
  }
  const xPath = vxNorm * tSec;
  const yPath = vyNorm * tSec;
  const x = trianglePath(xPath);
  const y = trianglePath(yPath);

  const prevXPath = vxNorm * prevTSec;
  const prevYPath = vyNorm * prevTSec;
  const milestone =
    prevElapsedMs < 0
      ? elapsedMs >= 0
      : crossedBouncePoint(prevXPath, xPath) ||
        crossedBouncePoint(prevYPath, yPath);

  return { x, y, milestone };
}

/**
 * 三角波：unit interval -1..+1 の往復。
 */
function trianglePath(v: number): number {
  let m = ((v + 1) % 4 + 4) % 4;
  if (m <= 2) {
    return -1 + m;
  }
  return 3 - m;
}

/**
 * bounce 専用：trianglePath の壁反射点（v が奇数）を跨いだか。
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
 * @param field  描画領域の実サイズ（pt）。指定すると方向に依らず物理速度を一定にする。
 */
export function pointAt(
  pattern: EyeTracePattern,
  elapsedMs: number,
  prevElapsedMs: number = elapsedMs - 16,
  speedScale: number = 1,
  field?: FieldShape,
): TracePoint {
  const safeScale = speedScale > 0 ? speedScale : 1;
  const e = Math.max(0, elapsedMs * safeScale);
  const p = Math.max(-1, prevElapsedMs * safeScale);
  switch (pattern) {
    case 'vertical':
      return pointVertical(e, p, field);
    case 'horizontal':
      return pointHorizontal(e, p, field);
    case 'zigzag':
      return pointZigzag(e, p, field);
    case 'zigzagReverse':
      return pointZigzagReverse(e, p, field);
    case 'figureEight':
      return pointFigureEight(e, p, field);
    case 'figureEightReverse':
      return pointFigureEightReverse(e, p, field);
    case 'bounce':
      return pointBounce(e, p, field);
  }
}
