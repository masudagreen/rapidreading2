/**
 * プリセットセッション定義（仕様書 機能 13）
 *
 * Sprint 7：仕様書本文の標準プリセット 4 種を全実装。
 *   - 「3 分お試し」：眼筋 30s → RSVP 2m → レビュー
 *   - 「5 分標準」：眼筋 30s → RSVP 2m → チャンク 2m → レビュー
 *   - 「10 分しっかり」：眼筋 1m → RSVP 3m → チャンク 3m → メタ 2m → タキスト 1m → レビュー
 *   - 「単語フォーカス」：タキスト英単語 5m → レビュー
 *
 * Sprint 4 では「3 分お試し」が "RSVP 90s + チャンク 90s" の代替実装だったが、
 * Sprint 6 で眼筋 / メタ / タキストが揃ったため、仕様書通りの構成に戻す。
 *
 * 「レビュー」は各 step ではなく、preset の最終ステップとして暗黙的に追加される
 * （現在の preset/[id].tsx は最終ステップ完了後に review-intro へ遷移する設計）。
 *
 * フレームワーク非依存の純粋データ + 純関数のみ。
 */

import type { FontSize } from '@/modules/reading/settings';

/**
 * 利用可能な訓練手法（Sprint 7）。
 * Sprint 4 では rsvp / chunk のみだったが、Sprint 6 で眼筋・タキスト・メタガイディングが
 * 揃ったため拡張。視幅拡大 / Z 字読みは標準プリセットには含めないが、
 * 自由組み立てで使えるよう手法カタログ側で扱う（presets.ts では未掲載）。
 */
export type PresetMethod = 'rsvp' | 'chunk' | 'eye' | 'tachist' | 'meta';

/** 1 ステップの訓練。 */
export interface PresetStep {
  /** 手法。 */
  method: PresetMethod;
  /** 目安所要時間（秒）。表示と所要時間集計に利用。 */
  durationSec: number;
  /** 手法ごとの追加パラメータ（任意）。 */
  params?: PresetStepParams;
}

export interface PresetStepParams {
  /** チャンク読み専用：チャンクサイズ（文節数、2〜5）。 */
  chunkSize?: number;
  /** CPM 上書き（未指定なら ReadingSettings の値を使用）。 */
  cpm?: number;
  /** フォントサイズ上書き。 */
  fontSize?: FontSize;
  /** 使用するサンプル文 ID（未指定なら DEFAULT_SAMPLE_ID）。 */
  sampleId?: string;
  /** 眼筋専用：パターン。'vertical' / 'horizontal' / 'diagonal' / 'circle'。 */
  eyePattern?: 'vertical' | 'horizontal' | 'diagonal' | 'circle';
  /** 眼筋専用：セット数（30 秒 / セット）。 */
  eyeSets?: number;
  /** タキスト専用：表示時間（ms）。 */
  tachistFlashMs?: number;
  /** タキスト専用：出題回数。 */
  tachistRounds?: number;
  /** タキスト専用：'en' / 'ja'。 */
  tachistMode?: 'en' | 'ja';
  /**
   * RSVP / チャンク読み専用：英単語の挿入を無効にする。
   * v1.1+ プリセットでは「お試し」系で読書に集中させるため true にする。
   */
  noVocab?: boolean;
}

export interface Preset {
  /** ルーティング・永続化に使う識別子。 */
  id: string;
  /** ユーザー向けラベル（カードタイトル）。 */
  label: string;
  /** 1〜2 行の説明（カード本文）。 */
  description: string;
  /** 詳細 Sheet 用のキャプション（推奨）。 */
  recommendation?: string;
  /** ステップ列。順番に実行される。 */
  steps: readonly PresetStep[];
}

/**
 * 「3 分お試し」プリセット。
 *
 * 仕様書通り：眼筋 30 秒 → RSVP 2 分 → レビュー。
 * 合計 150 秒（眼筋 30s + RSVP 120s）= 約 2 分半。
 * レビューは preset 実行時に最終ステップ後に自動的に挿入される。
 *
 * 「お試し」では速読そのものに集中させるため、RSVP / チャンク読みの英単語挿入は無効化する。
 */
export const PRESET_3MIN_TRY: Preset = {
  id: 'try-3min',
  label: '3 分お試し',
  description: '眼筋 30 秒 + RSVP 2 分。初めての方におすすめ。',
  recommendation: '初めての方',
  steps: [
    { method: 'eye', durationSec: 30, params: { eyePattern: 'vertical', eyeSets: 1 } },
    { method: 'rsvp', durationSec: 120, params: { cpm: 300, noVocab: true } },
  ],
};

/**
 * 「5 分標準」プリセット。
 *
 * 眼筋 30 秒 → RSVP 2 分 → チャンク 2 分 → レビュー。
 * 合計 270 秒 = 約 4 分半。
 *
 * RSVP / チャンク読みは速読そのものに集中させるため英単語挿入を無効化（v1.2）。
 */
export const PRESET_5MIN_STANDARD: Preset = {
  id: 'standard-5min',
  label: '5 分標準',
  description: '眼筋 + RSVP + チャンク読みのバランス型。',
  recommendation: '通勤・休憩時間に',
  steps: [
    { method: 'eye', durationSec: 30, params: { eyePattern: 'vertical', eyeSets: 1 } },
    { method: 'rsvp', durationSec: 120, params: { cpm: 300, noVocab: true } },
    { method: 'chunk', durationSec: 120, params: { chunkSize: 3, cpm: 300, noVocab: true } },
  ],
};

/**
 * 「10 分しっかり」プリセット。
 *
 * 眼筋 1 分 → RSVP 3 分 → チャンク 3 分 → メタ 2 分 → タキスト 1 分 → レビュー。
 * 合計 600 秒 = 10 分。
 *
 * RSVP / チャンク読みは速読そのものに集中させるため英単語挿入を無効化（v1.2）。
 * タキストは英単語訓練が目的なので vocab を残す。
 */
export const PRESET_10MIN_DEEP: Preset = {
  id: 'deep-10min',
  label: '10 分しっかり',
  description: '眼筋 → RSVP → チャンク → メタ → タキストの本格セット。',
  recommendation: 'まとまった学習時間に',
  steps: [
    { method: 'eye', durationSec: 60, params: { eyePattern: 'vertical', eyeSets: 2 } },
    { method: 'rsvp', durationSec: 180, params: { cpm: 300, noVocab: true } },
    { method: 'chunk', durationSec: 180, params: { chunkSize: 3, cpm: 300, noVocab: true } },
    { method: 'meta', durationSec: 120, params: { cpm: 300 } },
    {
      method: 'tachist',
      durationSec: 60,
      params: { tachistFlashMs: 200, tachistRounds: 10, tachistMode: 'en' },
    },
  ],
};

/**
 * 「単語フォーカス」プリセット。
 *
 * タキストスコープ（英単語モード、約 5 分相当）→ レビュー。
 * 1 回 ≒ 1.5 秒（200ms 表示 + 1300ms ブランク）として、5 分 ≒ 200 ラウンド。
 * 仕様書 機能 5：1 セッションの出題回数は最大 30。durationSec は目安表示のみ
 * （実際は tachistRounds に従って完了）。
 */
export const PRESET_WORD_FOCUS: Preset = {
  id: 'word-focus',
  label: '単語フォーカス',
  description: 'タキストスコープ英単語モードに集中。',
  recommendation: '語彙を広げたい時に',
  steps: [
    {
      method: 'tachist',
      durationSec: 300,
      params: { tachistFlashMs: 200, tachistRounds: 30, tachistMode: 'en' },
    },
  ],
};

/**
 * 全プリセット（仕様書 機能 13：3 種類以上）。
 */
export const PRESETS: readonly Preset[] = [
  PRESET_3MIN_TRY,
  PRESET_5MIN_STANDARD,
  PRESET_10MIN_DEEP,
  PRESET_WORD_FOCUS,
];

/** 合計所要時間（秒）。 */
export function totalDurationSec(preset: Preset): number {
  let sum = 0;
  for (const s of preset.steps) sum += s.durationSec;
  return sum;
}

/** 合計所要時間（人間向け表示文字列）。 */
export function formatDuration(preset: Preset): string {
  const total = totalDurationSec(preset);
  if (total < 60) return `約 ${total} 秒`;
  const min = Math.floor(total / 60);
  const sec = total % 60;
  if (sec === 0) return `約 ${min} 分`;
  return `約 ${min} 分 ${sec} 秒`;
}

/** ID で検索。 */
export function getPresetById(id: string): Preset | undefined {
  return PRESETS.find((p) => p.id === id);
}

/** 手法ラベル（UI 表示用）。 */
export function presetMethodLabel(method: PresetMethod): string {
  switch (method) {
    case 'rsvp':
      return 'RSVP';
    case 'chunk':
      return 'チャンク読み';
    case 'eye':
      return '眼筋トレ';
    case 'tachist':
      return 'タキストスコープ';
    case 'meta':
      return 'メタガイディング';
  }
}
