/**
 * セッション自由組み立て用の型（screens.md 7.3 / 機能 12 / v1.3）。
 *
 * v1.3：
 *   - METHOD_CATALOG を「手法を 1 つ試す」一覧と一致させる（trace / peripheral / z-reading 追加）
 *   - durationSec は 5 秒刻みで調整可能（クランプ用ヘルパ追加）
 *
 * 純粋 TypeScript（フレームワーク非依存）。
 */

import type { PresetMethod, PresetStep } from '@/modules/reading/presets';

export interface BuilderStep extends PresetStep {
  /** ローカルな ID（drag/drop / 削除時の安定 key 用）。 */
  uid: string;
}

export interface MethodCatalogEntry {
  method: PresetMethod;
  label: string;
  emoji: string;
  description: string;
  /** 追加時のデフォルト durationSec。 */
  defaultDurationSec: number;
  /** 追加時のデフォルトパラメータ。 */
  defaultParams?: PresetStep['params'];
}

/** durationSec の刻み（v1.3：5 秒）。 */
export const BUILDER_DURATION_STEP = 5;
/** durationSec の最小値（5 秒）。 */
export const BUILDER_DURATION_MIN = 5;
/** durationSec の最大値（30 分 = 1800 秒）。 */
export const BUILDER_DURATION_MAX = 1800;

/** durationSec を 5 秒刻みでクランプする（v1.3）。 */
export function clampStepDuration(value: number): number {
  if (!Number.isFinite(value)) return BUILDER_DURATION_MIN;
  const stepped =
    Math.round(value / BUILDER_DURATION_STEP) * BUILDER_DURATION_STEP;
  return Math.min(
    BUILDER_DURATION_MAX,
    Math.max(BUILDER_DURATION_MIN, stepped),
  );
}

/**
 * 訓練手法カタログ（v1.3：「手法を 1 つ試す」と一致）。
 *
 * - rsvp / chunk / eye / tachist / meta / trace / peripheral / z-reading
 * - 各手法のデフォルト durationSec は 5 秒刻み
 * - tachist / trace は単語レビューも引き続き利用可能（プリセット側で onCompleted ハンドリング）
 */
export const METHOD_CATALOG: readonly MethodCatalogEntry[] = [
  {
    method: 'rsvp',
    label: 'RSVP',
    emoji: '📖',
    description: '文節を中央フラッシュ表示',
    defaultDurationSec: 120,
    defaultParams: { noVocab: true },
  },
  {
    method: 'chunk',
    label: 'チャンク読み',
    emoji: '📚',
    description: '2〜5 文節の塊で表示',
    defaultDurationSec: 120,
    defaultParams: { chunkSize: 3, noVocab: true },
  },
  {
    method: 'eye',
    label: '眼筋トレ',
    emoji: '💪',
    description: 'ターゲットを目で追う',
    defaultDurationSec: 30,
    defaultParams: { eyePattern: 'vertical', eyeSets: 1 },
  },
  {
    method: 'trace',
    label: '視点追従',
    emoji: '🎯',
    description: '動くターゲットを目で追う',
    defaultDurationSec: 105,
    defaultParams: { traceLaps: 1, traceTargetMode: 'mark', traceSpeedScale: 2 },
  },
  {
    method: 'tachist',
    label: 'タキストスコープ',
    emoji: '⚡',
    description: '瞬間表示で認識を訓練',
    defaultDurationSec: 60,
    defaultParams: { tachistFlashMs: 200, tachistRounds: 10, tachistMode: 'en' },
  },
  {
    method: 'meta',
    label: 'メタガイディング',
    emoji: '👁',
    description: '文章をハイライト帯でガイド',
    defaultDurationSec: 120,
  },
];

let uidCounter = 0;
function nextUid(): string {
  uidCounter += 1;
  return `bs-${Date.now()}-${uidCounter}`;
}

export function makeStepFromCatalog(entry: MethodCatalogEntry): BuilderStep {
  return {
    uid: nextUid(),
    method: entry.method,
    durationSec: clampStepDuration(entry.defaultDurationSec),
    ...(entry.defaultParams ? { params: { ...entry.defaultParams } } : {}),
  };
}

/** PresetStep を BuilderStep に変換（編集モードで使用、v1.3）。 */
export function builderStepsFromPresetSteps(
  steps: readonly PresetStep[],
): BuilderStep[] {
  return steps.map((s) => ({
    uid: nextUid(),
    method: s.method,
    durationSec: clampStepDuration(s.durationSec),
    ...(s.params ? { params: { ...s.params } } : {}),
  }));
}

export function totalBuilderDuration(steps: readonly BuilderStep[]): number {
  let s = 0;
  for (const st of steps) s += st.durationSec;
  return s;
}

export function moveStep<T>(
  arr: readonly T[],
  fromIdx: number,
  toIdx: number,
): T[] {
  if (fromIdx < 0 || fromIdx >= arr.length) return arr.slice();
  const clamped = Math.max(0, Math.min(arr.length - 1, toIdx));
  const out = arr.slice();
  const [removed] = out.splice(fromIdx, 1);
  if (removed === undefined) return arr.slice();
  out.splice(clamped, 0, removed);
  return out;
}

export function removeStep<T>(arr: readonly T[], idx: number): T[] {
  if (idx < 0 || idx >= arr.length) return arr.slice();
  const out = arr.slice();
  out.splice(idx, 1);
  return out;
}

/** durationSec を 5 秒刻みで増減（v1.3）。 */
export function adjustStepDuration<T extends { durationSec: number }>(
  arr: readonly T[],
  idx: number,
  deltaSteps: number,
): T[] {
  if (idx < 0 || idx >= arr.length) return arr.slice();
  const cur = arr[idx]!;
  const next = clampStepDuration(
    cur.durationSec + deltaSteps * BUILDER_DURATION_STEP,
  );
  if (next === cur.durationSec) return arr.slice();
  const out = arr.slice();
  out[idx] = { ...cur, durationSec: next };
  return out;
}
