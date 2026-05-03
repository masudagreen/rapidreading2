/**
 * バックアップ JSON スキーマ（Sprint 7 / 機能 16、Sprint 9 v1.1 拡張）
 *
 * 仕様書 機能 16 のスキーマを準拠：
 *   {
 *     version: '1.0' | '1.1',
 *     exportedAt: ISO8601,
 *     settings: { toeicLevel, cpm, fontSize, darkMode, metronome, reviewAutoDismiss,
 *                 readingPositions? },  // v1.1 で readingPositions を追加
 *     vocabulary: { userWords, responses, lastResponse?, encounteredIds? },
 *     sessions: Session[]
 *   }
 *
 * v1.1 変更点（V2 + V5）：
 *   - `version` を `'1.1'` に更新（新規 export はこのバージョン）
 *   - `Settings.readingPositions: { [textId]: number }` を `BackupSettings` に追加
 *   - `Word.kind` をサポート（ユーザー語の含意）
 *   - **v1.0 形式のバックアップも引き続き受け入れる**（後方互換）：
 *     - `Word.kind` 欠落時は `'word'` 補完
 *     - `readingPositions` 欠落時は `{}` 初期化
 *
 * `vocabulary.exportProgress()` の出力（SerializedState）も内包しつつ、
 * settings + sessions も統合した上位スキーマ。
 *
 * 純粋 TypeScript（フレームワーク非依存）。
 */

import type { Response, ResponseValue, Word } from '@/modules/vocabulary/types';

import type { Session } from '../sessions/types';
import type { FontSize } from '../settings';

/** v1.1 の現行 export バージョン。 */
export const BACKUP_VERSION = '1.1';

/** 受け入れ可能な過去バージョン（マイグレーション対象）。 */
export const SUPPORTED_BACKUP_VERSIONS = ['1.0', '1.1'] as const;

export type BackupVersion = typeof SUPPORTED_BACKUP_VERSIONS[number];

export interface BackupSettings {
  toeicLevel?: '<=500' | '500-700' | '700-900' | '900+' | 'all';
  cpm?: number;
  fontSize?: FontSize;
  darkMode?: 'dark' | 'light' | 'system';
  metronome?: {
    enabled: boolean;
    bpm: number;
    volume: 'S' | 'M' | 'L';
  };
  reviewAutoDismiss?: boolean;
  /**
   * v1.1 新規。作品ごとの読了位置（文字位置）。
   * 仕様書 機能 1 / 機能 2 / 6 章「サンプル文章」を参照。
   * v1.0 形式のバックアップでは省略されている → import 時に `{}` 補完。
   */
  readingPositions?: Record<string, number>;
}

/**
 * Backup 内の Word は v1.0 形式（`kind` 無し）も受け入れる。
 * import 処理が `kind: 'word'` で補完する（マイグレーション）。
 */
export type BackupWord = Omit<Word, 'kind'> & { kind?: Word['kind'] };

export interface BackupVocabulary {
  /** vocabulary.exportProgress() の SerializedState（version 1.0 互換）。 */
  userWords: BackupWord[];
  responses: Response[];
  /** 最新応答（vocabulary.SerializedState 内部表現）。 */
  lastResponse?: Record<string, ResponseValue>;
  /** 出題済み ID 集合。 */
  encounteredIds?: string[];
}

export interface BackupV1 {
  /** export 時は常に BACKUP_VERSION（=1.1）。import 時は 1.0 / 1.1 を受け入れる。 */
  version: BackupVersion;
  exportedAt: string;
  settings: BackupSettings;
  vocabulary: BackupVocabulary;
  sessions: Session[];
}

export interface VersionInfo {
  fileVersion: string | null;
  appVersion: typeof BACKUP_VERSION;
  /** ファイルのバージョンが現行（1.1）と完全一致するか。 */
  match: boolean;
  /** ファイルのバージョンがサポートされているか（1.0 でも true、1.0 はマイグレーション対象）。 */
  supported: boolean;
}

/** 不正な JSON を判別するための形チェック（version + 必須フィールドのみ）。 */
export function isBackupShape(value: unknown): value is BackupV1 {
  if (!value || typeof value !== 'object') return false;
  const v = value as Partial<BackupV1>;
  if (typeof v.version !== 'string') return false;
  if (typeof v.exportedAt !== 'string') return false;
  if (!v.settings || typeof v.settings !== 'object') return false;
  if (!v.vocabulary || typeof v.vocabulary !== 'object') return false;
  if (!Array.isArray(v.sessions)) return false;
  if (!Array.isArray(v.vocabulary.userWords)) return false;
  if (!Array.isArray(v.vocabulary.responses)) return false;
  return true;
}

export function inspectVersion(value: unknown): VersionInfo {
  let fileVersion: string | null = null;
  if (value && typeof value === 'object') {
    const v = value as Record<string, unknown>;
    if (typeof v.version === 'string') fileVersion = v.version;
  }
  const supported =
    fileVersion !== null &&
    (SUPPORTED_BACKUP_VERSIONS as readonly string[]).includes(fileVersion);
  return {
    fileVersion,
    appVersion: BACKUP_VERSION,
    match: fileVersion === BACKUP_VERSION,
    supported,
  };
}

/** 件数サマリー（インポート確認モーダル用）。 */
export interface BackupSummary {
  userWordCount: number;
  responseCount: number;
  sessionCount: number;
  toeicLevel?: string;
  cpm?: number;
  exportedAt: string;
  /** v1.1 新規：`readingPositions` のキー数（作品数）。 */
  readingPositionsCount: number;
}

export function summarizeBackup(backup: BackupV1): BackupSummary {
  const positions = backup.settings.readingPositions ?? {};
  return {
    userWordCount: backup.vocabulary.userWords.length,
    responseCount: backup.vocabulary.responses.length,
    sessionCount: backup.sessions.length,
    toeicLevel: backup.settings.toeicLevel,
    cpm: backup.settings.cpm,
    exportedAt: backup.exportedAt,
    readingPositionsCount: Object.keys(positions).length,
  };
}

/** ダウンロードファイル名。仕様書：rapidreading-backup-YYYYMMDD.json */
export function buildBackupFilename(now: Date = new Date()): string {
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `rapidreading-backup-${y}${m}${d}.json`;
}

/**
 * v1.0 形式のバックアップを v1.1 形式へマイグレーション（純関数、副作用なし）。
 *
 * 仕様書 11.0.1：
 *   - `Word.kind` 欠落時 → `'word'` 補完
 *   - `Settings.readingPositions` 欠落時 → `{}` 初期化
 *
 * すでに v1.1 形式のバックアップが渡された場合も、同じロジックで idempotent に動作する。
 */
export function migrateBackupToCurrent(backup: BackupV1): BackupV1 {
  return {
    ...backup,
    version: BACKUP_VERSION,
    settings: {
      ...backup.settings,
      readingPositions: backup.settings.readingPositions ?? {},
    },
    vocabulary: {
      ...backup.vocabulary,
      userWords: backup.vocabulary.userWords.map((w) => ({
        ...w,
        kind: w.kind ?? 'word',
      })),
    },
  };
}
