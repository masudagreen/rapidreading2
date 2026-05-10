/**
 * 速読設定（CPM / フォントサイズ / メトロノーム / サンプル文 / 訓練固有設定）の永続化。
 *
 * v1.3：
 *   - sampleId を共通設定として追加（設定画面で選び、各訓練で共有）
 *   - training セクション：チャンクサイズ・眼筋パターン/セット数・視点追従設定・タキスト設定など
 *
 * StorageAdapter 経由で読み書き。フレームワーク非依存。
 */

import {
  clampBpm,
  DEFAULT_METRONOME,
  type MetronomeSettings,
  type MetronomeVolume,
} from '@/modules/training/metronome/engine';
import type { StorageAdapter } from '@/modules/vocabulary/types';

export type FontSize = 'S' | 'M' | 'L';

/** 作品ごとの読了位置マップ。 */
export type ReadingPositions = Record<string, number>;

/**
 * 訓練固有の設定（v1.3）。設定画面の最下部に各訓練のセクションが並ぶ。
 *
 * すべて optional。未設定なら各訓練のデフォルトを使う。
 */
export interface TrainingMethodSettings {
  /** チャンク読み：1 チャンクの文節数（2〜5）。 */
  chunkSize?: 2 | 3 | 4 | 5;
  /** 眼筋トレ：パターン。 */
  eyePattern?: 'vertical' | 'horizontal' | 'diagonal' | 'circular';
  /** 眼筋トレ：セット数（30 秒/セット）。 */
  eyeSets?: number;
  /** 眼筋トレ：ターゲット種別（mark/word/idiom）。 */
  eyeTargetMode?: 'mark' | 'word' | 'idiom';
  /** 視点追従：周回数（1〜3）。 */
  traceLaps?: 1 | 2 | 3;
  /** 視点追従：ターゲット種別。 */
  traceTargetMode?: 'mark' | 'word' | 'idiom';
  /** 視点追従：速度倍率（1〜4）。 */
  traceSpeedScale?: number;
  /** タキスト：表示時間（ms）。 */
  tachistFlashMs?: 100 | 200 | 300 | 500;
  /** タキスト：出題回数。 */
  tachistRounds?: number;
  /** タキスト：'en' / 'ja'。 */
  tachistMode?: 'en' | 'ja';
  /** メタガイディング：ハイライト幅（行数）。 */
  metaWidthLines?: 1 | 2 | 3;
  /** 視幅拡大：視幅レベル。 */
  peripheralSpan?: 2 | 3 | 4 | 5;
  /** Z 字読み：固定点数。 */
  zPinCount?: 2 | 3;
}

export interface ReadingSettings {
  cpm: number;
  fontSize: FontSize;
  metronome: MetronomeSettings;
  reviewAutoDismiss: boolean;
  readingPositions: ReadingPositions;
  /** v1.3：共通サンプル文 ID。各速読訓練で共有。 */
  sampleId?: string;
  /** v1.3：訓練固有の設定。 */
  training?: TrainingMethodSettings;
}

export const READING_SETTINGS_KEY = 'rapidreading2:reading:settings';

export const DEFAULT_TRAINING_SETTINGS: TrainingMethodSettings = {
  chunkSize: 3,
  eyePattern: 'vertical' as const,
  eyeSets: 1,
  eyeTargetMode: 'mark',
  traceLaps: 1,
  traceTargetMode: 'mark',
  traceSpeedScale: 2,
  tachistFlashMs: 200,
  tachistRounds: 10,
  tachistMode: 'ja',
  metaWidthLines: 2,
  peripheralSpan: 3,
  zPinCount: 3,
};

export const DEFAULT_READING_SETTINGS: ReadingSettings = {
  cpm: 600,
  fontSize: 'M',
  metronome: { ...DEFAULT_METRONOME },
  reviewAutoDismiss: false,
  readingPositions: {},
  training: { ...DEFAULT_TRAINING_SETTINGS },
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
  sampleId?: unknown;
  training?: unknown;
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

function parseTraining(value: unknown): TrainingMethodSettings {
  if (!value || typeof value !== 'object') return { ...DEFAULT_TRAINING_SETTINGS };
  const v = value as Record<string, unknown>;
  const out: TrainingMethodSettings = { ...DEFAULT_TRAINING_SETTINGS };
  // 数値・列挙のホワイトリスト検証のみ。詳細な範囲チェックは呼び出し側で。
  if (
    v.chunkSize === 2 ||
    v.chunkSize === 3 ||
    v.chunkSize === 4 ||
    v.chunkSize === 5
  ) {
    out.chunkSize = v.chunkSize;
  }
  if (
    v.eyePattern === 'vertical' ||
    v.eyePattern === 'horizontal' ||
    v.eyePattern === 'diagonal' ||
    v.eyePattern === 'circular'
  ) {
    out.eyePattern = v.eyePattern;
  }
  if (typeof v.eyeSets === 'number' && Number.isFinite(v.eyeSets)) {
    out.eyeSets = Math.min(10, Math.max(1, Math.floor(v.eyeSets)));
  }
  if (
    v.eyeTargetMode === 'mark' ||
    v.eyeTargetMode === 'word' ||
    v.eyeTargetMode === 'idiom'
  ) {
    out.eyeTargetMode = v.eyeTargetMode;
  }
  if (v.traceLaps === 1 || v.traceLaps === 2 || v.traceLaps === 3) {
    out.traceLaps = v.traceLaps;
  }
  if (
    v.traceTargetMode === 'mark' ||
    v.traceTargetMode === 'word' ||
    v.traceTargetMode === 'idiom'
  ) {
    out.traceTargetMode = v.traceTargetMode;
  }
  if (typeof v.traceSpeedScale === 'number' && Number.isFinite(v.traceSpeedScale)) {
    out.traceSpeedScale = Math.min(4, Math.max(1, v.traceSpeedScale));
  }
  if (
    v.tachistFlashMs === 100 ||
    v.tachistFlashMs === 200 ||
    v.tachistFlashMs === 300 ||
    v.tachistFlashMs === 500
  ) {
    out.tachistFlashMs = v.tachistFlashMs;
  }
  if (typeof v.tachistRounds === 'number' && Number.isFinite(v.tachistRounds)) {
    out.tachistRounds = Math.min(30, Math.max(5, Math.floor(v.tachistRounds)));
  }
  if (v.tachistMode === 'en' || v.tachistMode === 'ja') {
    out.tachistMode = v.tachistMode;
  }
  if (v.metaWidthLines === 1 || v.metaWidthLines === 2 || v.metaWidthLines === 3) {
    out.metaWidthLines = v.metaWidthLines;
  }
  if (
    v.peripheralSpan === 2 ||
    v.peripheralSpan === 3 ||
    v.peripheralSpan === 4 ||
    v.peripheralSpan === 5
  ) {
    out.peripheralSpan = v.peripheralSpan;
  }
  if (v.zPinCount === 2 || v.zPinCount === 3) {
    out.zPinCount = v.zPinCount;
  }
  return out;
}

function parseSettings(raw: string | null): ReadingSettings {
  if (!raw) {
    return {
      ...DEFAULT_READING_SETTINGS,
      readingPositions: {},
      training: { ...DEFAULT_TRAINING_SETTINGS },
    };
  }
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
    const readingPositions = parseReadingPositions(parsed.readingPositions);
    const sampleId =
      typeof parsed.sampleId === 'string' && parsed.sampleId.length > 0
        ? parsed.sampleId
        : undefined;
    const training = parseTraining(parsed.training);
    return {
      cpm,
      fontSize,
      metronome,
      reviewAutoDismiss,
      readingPositions,
      ...(sampleId ? { sampleId } : {}),
      training,
    };
  } catch {
    return {
      ...DEFAULT_READING_SETTINGS,
      readingPositions: {},
      training: { ...DEFAULT_TRAINING_SETTINGS },
    };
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
    // 保存失敗は致命的ではないため握り潰す
  }
}

// ------------------------------------------------------------
// readingPositions ヘルパー
// ------------------------------------------------------------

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

export function clearReadingPosition(
  settings: ReadingSettings,
  textId: string,
): ReadingSettings {
  if (!(textId in settings.readingPositions)) return settings;
  const next: ReadingPositions = { ...settings.readingPositions };
  delete next[textId];
  return { ...settings, readingPositions: next };
}

export function clearAllReadingPositions(settings: ReadingSettings): ReadingSettings {
  if (Object.keys(settings.readingPositions).length === 0) return settings;
  return { ...settings, readingPositions: {} };
}

export function getReadingPosition(
  settings: ReadingSettings,
  textId: string,
): number {
  const v = settings.readingPositions[textId];
  return typeof v === 'number' && Number.isFinite(v) && v > 0 ? Math.floor(v) : 0;
}

/** 訓練固有設定の安全な取得（未設定はデフォルト）。 */
export function getTrainingSettings(
  settings: ReadingSettings,
): TrainingMethodSettings {
  return { ...DEFAULT_TRAINING_SETTINGS, ...(settings.training ?? {}) };
}

/** 訓練固有設定を一部更新した新 settings を返す。 */
export function patchTrainingSettings(
  settings: ReadingSettings,
  patch: Partial<TrainingMethodSettings>,
): ReadingSettings {
  return {
    ...settings,
    training: { ...getTrainingSettings(settings), ...patch },
  };
}
