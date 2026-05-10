/**
 * 保存済みカスタムプリセット（自由組立で作ったセッションを記録、v1.3）。
 *
 * - 自由組立画面で「プリセットとして保存」したセッションを永続化。
 * - ホームのおすすめプリセット下に並べて、直接開始 / 削除できる。
 * - PRESETS に並ぶ「3 分お試し」等とは別の領域に保存（仕様書の標準プリセットを汚さない）。
 *
 * フレームワーク非依存。StorageAdapter（vocabulary 流用）経由で読み書き。
 */

import type { Preset, PresetStep } from '@/modules/reading/presets';
import type { StorageAdapter } from '@/modules/vocabulary/types';

/** 永続化キー（v1）。 */
export const SAVED_PRESETS_KEY = 'rapidreading2:savedPresets:v1';
/** プリセット並び順の永続化キー（v1.3）。組込/カスタム混合の表示順を保持。 */
export const PRESET_ORDER_KEY = 'rapidreading2:presets:order:v1';

/** 1 件のカスタムプリセット保存形式。 */
export interface SavedPreset {
  /** ローカル ID（`custom-<timestamp>` 形式）。 */
  id: string;
  /** ユーザー入力ラベル（未指定なら自動生成）。 */
  label: string;
  /** 作成日時（ISO 文字列）。 */
  createdAt: string;
  /** ステップ列。 */
  steps: PresetStep[];
}

interface RawSavedPreset {
  id?: unknown;
  label?: unknown;
  createdAt?: unknown;
  steps?: unknown;
}

function isStringArray(v: unknown): v is string[] {
  return Array.isArray(v) && v.every((s) => typeof s === 'string');
}

function isPresetStep(v: unknown): v is PresetStep {
  if (!v || typeof v !== 'object') return false;
  const o = v as Record<string, unknown>;
  if (typeof o.method !== 'string') return false;
  if (typeof o.durationSec !== 'number' || !Number.isFinite(o.durationSec)) return false;
  return true;
}

function parseSaved(raw: unknown): SavedPreset[] {
  if (!Array.isArray(raw)) return [];
  const out: SavedPreset[] = [];
  for (const item of raw) {
    if (!item || typeof item !== 'object') continue;
    const r = item as RawSavedPreset;
    const id = typeof r.id === 'string' ? r.id : null;
    const label = typeof r.label === 'string' ? r.label : null;
    const createdAt = typeof r.createdAt === 'string' ? r.createdAt : null;
    if (!id || !label || !createdAt) continue;
    if (!Array.isArray(r.steps)) continue;
    const steps: PresetStep[] = [];
    for (const s of r.steps) {
      if (isPresetStep(s)) {
        // 必要最小の検証は型ガード側で完了。params は任意。
        steps.push({
          method: s.method,
          durationSec: Math.max(5, Math.round(s.durationSec)),
          ...(s.params ? { params: { ...s.params } } : {}),
        });
      }
    }
    if (steps.length === 0) continue;
    out.push({ id, label, createdAt, steps });
  }
  // isStringArray は今回未使用だが将来の拡張用に残す可能性あり。
  void isStringArray;
  return out;
}

export async function loadSavedPresets(
  storage: StorageAdapter,
): Promise<SavedPreset[]> {
  try {
    const raw = await storage.getItem(SAVED_PRESETS_KEY);
    if (!raw) return [];
    return parseSaved(JSON.parse(raw));
  } catch {
    return [];
  }
}

export async function saveSavedPresets(
  storage: StorageAdapter,
  presets: readonly SavedPreset[],
): Promise<void> {
  try {
    await storage.setItem(SAVED_PRESETS_KEY, JSON.stringify(presets));
  } catch {
    // 保存失敗は致命的ではないため握り潰す。
  }
}

/**
 * カスタムプリセットを追加して永続化（純関数で配列を更新→保存）。
 */
export async function appendSavedPreset(
  storage: StorageAdapter,
  saved: readonly SavedPreset[],
  next: SavedPreset,
): Promise<SavedPreset[]> {
  const updated = [...saved, next];
  await saveSavedPresets(storage, updated);
  return updated;
}

/** ID 指定で削除して永続化。 */
export async function removeSavedPreset(
  storage: StorageAdapter,
  saved: readonly SavedPreset[],
  id: string,
): Promise<SavedPreset[]> {
  const updated = saved.filter((p) => p.id !== id);
  await saveSavedPresets(storage, updated);
  return updated;
}

/** ID 指定で内容を更新して永続化（v1.3：編集機能）。 */
export async function updateSavedPreset(
  storage: StorageAdapter,
  saved: readonly SavedPreset[],
  next: SavedPreset,
): Promise<SavedPreset[]> {
  const updated = saved.map((p) => (p.id === next.id ? next : p));
  await saveSavedPresets(storage, updated);
  return updated;
}

/** SavedPreset → Preset 変換（PresetRunnerView / getPresetById で使う）。 */
export function savedToPreset(s: SavedPreset): Preset {
  return {
    id: s.id,
    label: s.label,
    description: '',
    steps: s.steps,
  };
}

/** ID 候補生成（衝突しないようタイムスタンプベース）。 */
export function generateSavedPresetId(): string {
  return `custom-${Date.now()}-${Math.floor(Math.random() * 1000)}`;
}

/** デフォルトラベル生成（同名衝突を避けて 1, 2, 3...）。 */
export function generateDefaultLabel(saved: readonly SavedPreset[]): string {
  const base = 'マイプリセット';
  const taken = new Set(saved.map((p) => p.label));
  for (let i = 1; i <= saved.length + 1; i += 1) {
    const candidate = `${base} ${i}`;
    if (!taken.has(candidate)) return candidate;
  }
  return `${base} ${saved.length + 1}`;
}

// ------------------------------------------------------------
// プリセット並び順（v1.3）— 組込 + カスタム混合の表示順
// ------------------------------------------------------------

/** 並び順を読み込む。未保存なら null。 */
export async function loadPresetOrder(
  storage: StorageAdapter,
): Promise<string[] | null> {
  try {
    const raw = await storage.getItem(PRESET_ORDER_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return null;
    return parsed.filter((s) => typeof s === 'string') as string[];
  } catch {
    return null;
  }
}

/** 並び順を永続化する。 */
export async function savePresetOrder(
  storage: StorageAdapter,
  order: readonly string[],
): Promise<void> {
  try {
    await storage.setItem(PRESET_ORDER_KEY, JSON.stringify(order));
  } catch {
    // 失敗しても致命的ではない
  }
}

/**
 * 並び順を「現在のプリセット ID 集合」で再構築する純関数。
 * - 既存 order に無い ID は末尾に追加
 * - 既存 order にあるが ID 集合に無いものは削除
 * - 順序は維持
 */
export function reconcileOrder(
  order: readonly string[] | null,
  ids: readonly string[],
): string[] {
  const idSet = new Set(ids);
  const seen = new Set<string>();
  const out: string[] = [];
  if (order) {
    for (const id of order) {
      if (idSet.has(id) && !seen.has(id)) {
        out.push(id);
        seen.add(id);
      }
    }
  }
  for (const id of ids) {
    if (!seen.has(id)) {
      out.push(id);
      seen.add(id);
    }
  }
  return out;
}

/** 配列内 from→to の移動（純関数）。 */
export function reorderArray<T>(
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
