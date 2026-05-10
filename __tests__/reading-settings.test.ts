/**
 * 速読設定（CPM / フォントサイズ / メトロノーム）の永続化テスト。
 */

import { InMemoryStorageAdapter } from '@/modules/vocabulary/adapters/storage';
import {
  clampCpm,
  DEFAULT_READING_SETTINGS,
  loadReadingSettings,
  READING_SETTINGS_KEY,
  saveReadingSettings,
} from '@/modules/reading/settings';

describe('clampCpm', () => {
  test('範囲内（50 刻み）はそのまま', () => {
    expect(clampCpm(300)).toBe(300);
    expect(clampCpm(450)).toBe(450);
  });

  test('範囲外はクランプ', () => {
    expect(clampCpm(0)).toBe(150);
    expect(clampCpm(99999)).toBe(900);
  });

  test('50 刻みに丸める', () => {
    expect(clampCpm(312)).toBe(300);
    expect(clampCpm(325)).toBe(350); // 0.5 切り上げ
    expect(clampCpm(349)).toBe(350);
  });
});

describe('loadReadingSettings / saveReadingSettings', () => {
  test('未保存ならデフォルトが返る', async () => {
    const storage = new InMemoryStorageAdapter();
    const result = await loadReadingSettings(storage);
    expect(result).toEqual(DEFAULT_READING_SETTINGS);
  });

  test('保存 → 読込で同じ値が返る', async () => {
    const storage = new InMemoryStorageAdapter();
    const value = {
      cpm: 450,
      fontSize: 'L' as const,
      metronome: { enabled: true, bpm: 180, volume: 'L' as const },
      reviewAutoDismiss: true,
      readingPositions: { botchan: 120 },
      training: DEFAULT_READING_SETTINGS.training,
    };
    await saveReadingSettings(storage, value);
    const reloaded = await loadReadingSettings(storage);
    expect(reloaded).toEqual(value);
  });

  test('reviewAutoDismiss はデフォルトで false（仕様書 機能 11）', async () => {
    const storage = new InMemoryStorageAdapter();
    const result = await loadReadingSettings(storage);
    expect(result.reviewAutoDismiss).toBe(false);
  });

  test('壊れた JSON はデフォルトにフォールバック', async () => {
    const storage = new InMemoryStorageAdapter();
    await storage.setItem(READING_SETTINGS_KEY, 'not-json');
    const result = await loadReadingSettings(storage);
    expect(result).toEqual(DEFAULT_READING_SETTINGS);
  });

  test('部分的に欠けた JSON でもデフォルトで補完', async () => {
    const storage = new InMemoryStorageAdapter();
    await storage.setItem(
      READING_SETTINGS_KEY,
      JSON.stringify({ cpm: 'invalid', fontSize: 'X' }),
    );
    const result = await loadReadingSettings(storage);
    expect(result.cpm).toBe(DEFAULT_READING_SETTINGS.cpm);
    expect(result.fontSize).toBe(DEFAULT_READING_SETTINGS.fontSize);
  });

  test('範囲外の cpm は clamp される', async () => {
    const storage = new InMemoryStorageAdapter();
    await storage.setItem(
      READING_SETTINGS_KEY,
      JSON.stringify({ ...DEFAULT_READING_SETTINGS, cpm: 50000 }),
    );
    const result = await loadReadingSettings(storage);
    expect(result.cpm).toBe(900);
  });
});
