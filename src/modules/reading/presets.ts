/**
 * プリセットセッション定義（仕様書 機能 13 / v1.3）
 *
 * v1.3：
 *   - 「3 分お試し」「5 分標準」「10 分しっかり」に視点追従（trace）を組み込み
 *   - 「単語フォーカス」はソースは残しつつ PRESETS export から外す（非表示）
 *   - PresetMethod に 'trace' を追加
 *   - 標準プリセットの英単語挿入はデフォルト OFF（noVocab=true）
 *
 * 「レビュー」は各 step ではなく、preset の最終ステップとして暗黙的に追加される
 * （現在の preset/[id].tsx は最終ステップ完了後に review-intro へ遷移する設計）。
 *
 * フレームワーク非依存の純粋データ + 純関数のみ。
 */

import type { FontSize } from '@/modules/reading/settings';
import type { TargetMode } from '@/components';

/**
 * 利用可能な訓練手法（v1.3）。
 *   - rsvp / chunk / eye / tachist / meta / trace
 *   - 視幅拡大 / Z 字読みは標準プリセットには含めないが、自由組立で使えるよう
 *     手法カタログ側で扱う（presets.ts では未掲載）。
 */
export type PresetMethod = 'rsvp' | 'chunk' | 'eye' | 'tachist' | 'meta' | 'trace';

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
  /** 眼筋専用：パターン。'vertical' / 'horizontal' / 'diagonal' / 'circular'。 */
  eyePattern?: 'vertical' | 'horizontal' | 'diagonal' | 'circular';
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
  /** 視点追従専用：周回数（1〜3）。 */
  traceLaps?: number;
  /** 視点追従専用：ターゲット種類。既定 mark。 */
  traceTargetMode?: TargetMode;
  /** 視点追従専用：速度倍率（1〜4）。 */
  traceSpeedScale?: number;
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
 * 「3 分お試し」プリセット（v1.3：視点追従を含む）。
 *
 * 眼筋 30 秒 → 視点追従 1 周（105 秒）→ RSVP 45 秒 → レビュー。
 * 合計 180 秒 = 3 分。
 *
 * 1 lap = 7 パターン × 15 秒 = 105 秒。
 */
export const PRESET_3MIN_TRY: Preset = {
  id: 'try-3min',
  label: '3 分お試し',
  description: '',
  recommendation: '初めての方',
  steps: [
    { method: 'eye', durationSec: 30, params: { eyePattern: 'vertical', eyeSets: 1 } },
    {
      method: 'trace',
      durationSec: 105,
      params: { traceLaps: 1, traceTargetMode: 'mark', traceSpeedScale: 1 },
    },
    { method: 'rsvp', durationSec: 45, params: { noVocab: true } },
  ],
};

/**
 * 「5 分標準」プリセット（v1.3：視点追従を含む）。
 *
 * 眼筋 30 秒 → 視点追従 1 周（105 秒）→ RSVP 90 秒 → チャンク 75 秒 → レビュー。
 * 合計 300 秒 = 5 分。
 */
export const PRESET_5MIN_STANDARD: Preset = {
  id: 'standard-5min',
  label: '5 分標準',
  description: '',
  recommendation: '通勤・休憩時間に',
  steps: [
    { method: 'eye', durationSec: 30, params: { eyePattern: 'vertical', eyeSets: 1 } },
    {
      method: 'trace',
      durationSec: 105,
      params: { traceLaps: 1, traceTargetMode: 'mark', traceSpeedScale: 1.5 },
    },
    { method: 'rsvp', durationSec: 90, params: { noVocab: true } },
    { method: 'chunk', durationSec: 75, params: { chunkSize: 3, noVocab: true } },
  ],
};

/**
 * 「10 分しっかり」プリセット（v1.3：視点追従を含む）。
 *
 * 眼筋 60 秒 → 視点追従 2 周（210 秒）→ RSVP 150 秒 → チャンク 120 秒 → メタ 60 秒
 * → レビュー。合計 600 秒 = 10 分。
 */
export const PRESET_10MIN_DEEP: Preset = {
  id: 'deep-10min',
  label: '10 分しっかり',
  description: '',
  recommendation: 'まとまった学習時間に',
  steps: [
    { method: 'eye', durationSec: 60, params: { eyePattern: 'vertical', eyeSets: 2 } },
    {
      method: 'trace',
      durationSec: 210,
      params: { traceLaps: 2, traceTargetMode: 'mark', traceSpeedScale: 2 },
    },
    { method: 'rsvp', durationSec: 150, params: { noVocab: true } },
    { method: 'chunk', durationSec: 120, params: { chunkSize: 3, noVocab: true } },
    { method: 'meta', durationSec: 60 },
  ],
};

/**
 * 「単語フォーカス」プリセット。
 *
 * v1.3：定義は残すが、PRESETS から外して非表示にする。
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
 * 表示するプリセット（v1.3：単語フォーカスは外す）。
 */
export const PRESETS: readonly Preset[] = [
  PRESET_3MIN_TRY,
  PRESET_5MIN_STANDARD,
  PRESET_10MIN_DEEP,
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

/** ID で検索（非表示 PRESET_WORD_FOCUS も含めて引ける）。 */
export function getPresetById(id: string): Preset | undefined {
  const all = [PRESETS, [PRESET_WORD_FOCUS]].flat();
  return all.find((p) => p.id === id);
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
    case 'trace':
      return '視点追従';
  }
}
