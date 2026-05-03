/**
 * 自由組み立てセッションのモジュール状態（Sprint 7 / 機能 12）。
 *
 * SessionBuilder で組んだステップ列をモジュールスコープに保持し、
 * /training/custom 画面が読み出して実行する。
 *
 * 別アプローチとしてグローバルストア（zustand 等）も使えるが、Sprint 7 では
 * 依存追加を避けて単純なモジュール状態 + 関数 API で済ませる。
 *
 * 純粋 TypeScript（フレームワーク非依存）。
 */

import type { Preset } from '@/modules/reading/presets';

import type { BuilderStep } from './types';

let pending: BuilderStep[] | null = null;

export function setCustomSession(steps: BuilderStep[]): void {
  pending = steps.slice();
}

export function consumeCustomSession(): BuilderStep[] | null {
  const out = pending;
  pending = null;
  return out;
}

/** 「カスタム」セッションを Preset 形式に変換（preset/[id].tsx 互換）。 */
export function toCustomPreset(steps: readonly BuilderStep[]): Preset {
  const id = `custom-${Date.now()}`;
  return {
    id,
    label: '自由組み立て',
    description: `${steps.length} ステップのカスタムセッション`,
    steps: steps.map((s) => ({
      method: s.method,
      durationSec: s.durationSec,
      ...(s.params ? { params: s.params } : {}),
    })),
  };
}

/** テスト用に状態を完全リセット。 */
export function __resetCustomSession(): void {
  pending = null;
}
