/**
 * セッション自由組み立て用の型（screens.md 7.3 / 機能 12）。
 *
 * PresetStep を再利用しつつ、ユーザーが追加した順序を保持する。
 * presets.ts の Preset.steps と互換のある形なので、組み立て後そのまま
 * Preset として preset/[id].tsx に流せる（v1 では仮 ID で動的に流す）。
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

/**
 * 訓練手法カタログ（screens.md 7.4）。
 * Sprint 7 では「単語レビュー」は preset 実行時に自動付与なので入れない。
 */
export const METHOD_CATALOG: readonly MethodCatalogEntry[] = [
  {
    method: 'rsvp',
    label: 'RSVP',
    emoji: '📖',
    description: '文節を中央フラッシュ表示',
    defaultDurationSec: 120,
    defaultParams: { cpm: 300 },
  },
  {
    method: 'chunk',
    label: 'チャンク読み',
    emoji: '📚',
    description: '2〜5 文節の塊で表示',
    defaultDurationSec: 120,
    defaultParams: { chunkSize: 3, cpm: 300 },
  },
  {
    method: 'meta',
    label: 'メタガイディング',
    emoji: '🎯',
    description: '文章をハイライト帯でガイド',
    defaultDurationSec: 120,
    defaultParams: { cpm: 300 },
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
    method: 'eye',
    label: '眼筋トレ',
    emoji: '💪',
    description: 'ターゲットを目で追う',
    defaultDurationSec: 30,
    defaultParams: { eyePattern: 'vertical', eyeSets: 1 },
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
    durationSec: entry.defaultDurationSec,
    ...(entry.defaultParams ? { params: { ...entry.defaultParams } } : {}),
  };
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
