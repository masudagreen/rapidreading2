/**
 * StorageAdapter ラッパー：vocabulary 状態の保存・復元。
 *
 * 純粋ロジック層（フレームワーク非依存）。
 * 実際の AsyncStorage / localStorage 接続は外部 DI。
 */

import {
  type SerializedState,
  isSerializedState,
} from './state';
import type { StorageAdapter } from './types';

const STATE_KEY = 'rapidreading2:vocabulary:state:v1';
const SETTINGS_KEY = 'rapidreading2:vocabulary:settings:v1';

export const VOCAB_STATE_KEY = STATE_KEY;
export const VOCAB_SETTINGS_KEY = SETTINGS_KEY;

export interface VocabularySettings {
  /** TOEIC レベル設定（'all' を含む）。null は未設定。 */
  toeicLevel?: import('./types').TOEICLevel | 'all';
}

export async function loadStateFromStorage(
  storage: StorageAdapter,
): Promise<SerializedState | null> {
  try {
    const raw = await storage.getItem(STATE_KEY);
    if (raw === null) return null;
    const parsed = JSON.parse(raw);
    if (!isSerializedState(parsed)) return null;
    return parsed;
  } catch {
    return null;
  }
}

export async function saveStateToStorage(
  storage: StorageAdapter,
  serialized: SerializedState,
): Promise<void> {
  try {
    await storage.setItem(STATE_KEY, JSON.stringify(serialized));
  } catch {
    // 永続化失敗してもアプリは継続。Toast は呼び出し側 UI で出す（Sprint 7）。
  }
}

export async function loadSettingsFromStorage(
  storage: StorageAdapter,
): Promise<VocabularySettings | null> {
  try {
    const raw = await storage.getItem(SETTINGS_KEY);
    if (raw === null) return null;
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') return null;
    return parsed as VocabularySettings;
  } catch {
    return null;
  }
}

export async function saveSettingsToStorage(
  storage: StorageAdapter,
  settings: VocabularySettings,
): Promise<void> {
  try {
    await storage.setItem(SETTINGS_KEY, JSON.stringify(settings));
  } catch {
    // ignore
  }
}
