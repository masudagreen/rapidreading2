/**
 * 速読設定（CPM / フォントサイズ / メトロノーム）の永続化。
 *
 * 仕様書 11 章 Settings の一部：
 *   cpm: number
 *   fontSize: 'S' | 'M' | 'L'
 *   metronome: { enabled, bpm, volume }
 *
 * StorageAdapter 経由で読み書き。理論上は vocabulary 同様にモジュール化できるが、
 * Sprint 3 では「アプリ層が直接呼ぶシンプルなヘルパー」として書く。
 *
 * フレームワーク非依存（react-native / DOM API に依存しない）ので reading モジュールの
 * 純粋性を保つ。
 */

import {
  clampBpm,
  DEFAULT_METRONOME,
  type MetronomeSettings,
  type MetronomeVolume,
} from '@/modules/training/metronome/engine';
import type { StorageAdapter } from '@/modules/vocabulary/types';

export type FontSize = 'S' | 'M' | 'L';

/**
 * 作品ごとの読了位置マップ（v1.1 新規、仕様書 機能 1 / 機能 2 / 6 章）。
 *
 * - キーは `SampleText.id`
 * - 値は文字位置（0 ベース、現在表示中のチャンク先頭の文字インデックス）
 * - 機能 1（RSVP）と機能 2（チャンク読み）で同じキー空間を共有する
 * - 完走時は該当キーを削除（または 0 設定）。一覧から消えれば「未読」扱い
 *
 * 例：`{ "rashomon": 1234, "merosu": 0 }` → 羅生門は 1234 文字目、メロスは未読
 */
export type ReadingPositions = Record<string, number>;

export interface ReadingSettings {
  cpm: number;
  fontSize: FontSize;
  metronome: MetronomeSettings;
  /**
   * 仕様書 機能 11：レビュー画面の自動消去（10 秒操作なしで自動スキップ）。
   * デフォルト OFF（仕様書既定）。
   */
  reviewAutoDismiss: boolean;
  /**
   * v1.1 新規。作品ごとの読了位置（仕様書 6 章「読了位置の永続化」）。
   * v1.0 形式の保存済み JSON には無いため、ロード時に `{}` 初期化（後方互換）。
   */
  readingPositions: ReadingPositions;
}

export const READING_SETTINGS_KEY = 'rapidreading2:reading:settings';

export const DEFAULT_READING_SETTINGS: ReadingSettings = {
  cpm: 300,
  fontSize: 'M',
  metronome: { ...DEFAULT_METRONOME },
  reviewAutoDismiss: false,
  readingPositions: {},
};

/** CPM の正規化：150〜900、50 刻み。 */
export function clampCpm(value: number): number {
  if (!Number.isFinite(value)) return DEFAULT_READING_SETTINGS.cpm;
  const stepped = Math.round(value / 50) * 50;
  return Math.min(900, Math.max(150, stepped));
}

function isFontSize(v: unknown): v is FontSize {
  return v === 'S' || v === 'M' || v === 'L';
}

function isVolume(v: unknown): v is MetronomeVolume {
  return v === 'S' || v === 'M' || v === 'L';
}

interface RawSettings {
  cpm?: unknown;
  fontSize?: unknown;
  metronome?: {
    enabled?: unknown;
    bpm?: unknown;
    volume?: unknown;
  };
  reviewAutoDismiss?: unknown;
  readingPositions?: unknown;
}

function parseReadingPositions(value: unknown): ReadingPositions {
  if (!value || typeof value !== 'object') return {};
  const out: ReadingPositions = {};
  for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
    if (typeof k === 'string' && typeof v === 'number' && Number.isFinite(v) && v >= 0) {
      out[k] = Math.floor(v);
    }
  }
  return out;
}

function parseSettings(raw: string | null): ReadingSettings {
  if (!raw) return { ...DEFAULT_READING_SETTINGS, readingPositions: {} };
  try {
    const parsed = JSON.parse(raw) as RawSettings;
    const cpm =
      typeof parsed.cpm === 'number' ? clampCpm(parsed.cpm) : DEFAULT_READING_SETTINGS.cpm;
    const fontSize = isFontSize(parsed.fontSize)
      ? parsed.fontSize
      : DEFAULT_READING_SETTINGS.fontSize;
    const m = parsed.metronome ?? {};
    const metronome: MetronomeSettings = {
      enabled: m.enabled === true,
      bpm: typeof m.bpm === 'number' ? clampBpm(m.bpm) : DEFAULT_METRONOME.bpm,
      volume: isVolume(m.volume) ? m.volume : DEFAULT_METRONOME.volume,
    };
    const reviewAutoDismiss =
      typeof parsed.reviewAutoDismiss === 'boolean'
        ? parsed.reviewAutoDismiss
        : DEFAULT_READING_SETTINGS.reviewAutoDismiss;
    // v1.1: readingPositions（v1.0 形式に無ければ {} 補完）
    const readingPositions = parseReadingPositions(parsed.readingPositions);
    return { cpm, fontSize, metronome, reviewAutoDismiss, readingPositions };
  } catch {
    return { ...DEFAULT_READING_SETTINGS, readingPositions: {} };
  }
}

export async function loadReadingSettings(
  storage: StorageAdapter,
): Promise<ReadingSettings> {
  try {
    const raw = await storage.getItem(READING_SETTINGS_KEY);
    return parseSettings(raw);
  } catch {
    return { ...DEFAULT_READING_SETTINGS };
  }
}

export async function saveReadingSettings(
  storage: StorageAdapter,
  settings: ReadingSettings,
): Promise<void> {
  try {
    await storage.setItem(READING_SETTINGS_KEY, JSON.stringify(settings));
  } catch {
    // 保存失敗は致命的ではないため握り潰す（次回起動でデフォルトに戻るのみ）
  }
}

// ------------------------------------------------------------
// readingPositions ヘルパー（v1.1、機能 1 / 機能 2）
// ------------------------------------------------------------

/**
 * 当該作品の読了位置を更新した新 settings を返す（純関数）。
 *
 * - position が 0 以下 → キーを削除（未読扱い）
 * - position が完走しきった場合は呼び出し側で `clearReadingPosition` を使う
 */
export function setReadingPosition(
  settings: ReadingSettings,
  textId: string,
  position: number,
): ReadingSettings {
  if (!Number.isFinite(position) || position <= 0) {
    return clearReadingPosition(settings, textId);
  }
  const next: ReadingPositions = {
    ...settings.readingPositions,
    [textId]: Math.floor(position),
  };
  return { ...settings, readingPositions: next };
}

/** 当該作品の読了位置を削除（完走時 / 個別リセット時に呼ぶ）。 */
export function clearReadingPosition(
  settings: ReadingSettings,
  textId: string,
): ReadingSettings {
  if (!(textId in settings.readingPositions)) return settings;
  const next: ReadingPositions = { ...settings.readingPositions };
  delete next[textId];
  return { ...settings, readingPositions: next };
}

/** 全作品の読了位置をリセット。 */
export function clearAllReadingPositions(settings: ReadingSettings): ReadingSettings {
  if (Object.keys(settings.readingPositions).length === 0) return settings;
  return { ...settings, readingPositions: {} };
}

/** 当該作品の保存済み読了位置（無ければ 0）。 */
export function getReadingPosition(
  settings: ReadingSettings,
  textId: string,
): number {
  const v = settings.readingPositions[textId];
  return typeof v === 'number' && Number.isFinite(v) && v > 0 ? Math.floor(v) : 0;
}
