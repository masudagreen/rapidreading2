/**
 * プラットフォーム別の StorageAdapter 実装の入口。
 *
 * - Web：localStorage（SSR / no-DOM フォールバックあり）
 * - iOS / Android：AsyncStorage（Sprint 2 で追加）
 *
 * 呼び出し側は `getDefaultStorageAdapter()` 経由で取得する。
 * vocabulary モジュール / ThemeProvider 双方が同じ Adapter を共有する。
 */

import AsyncStorage from '@react-native-async-storage/async-storage';
import { Platform } from 'react-native';

import { InMemoryStorageAdapter } from '@/modules/vocabulary/adapters/storage';
import type { StorageAdapter } from '@/modules/vocabulary/types';

class WebLocalStorageAdapter implements StorageAdapter {
  // SSR / no-DOM 時は memory にフォールバック
  private readonly memory = new InMemoryStorageAdapter();

  private hasLocalStorage(): boolean {
    try {
      return typeof globalThis !== 'undefined' && typeof globalThis.localStorage !== 'undefined';
    } catch {
      return false;
    }
  }

  async getItem(key: string): Promise<string | null> {
    if (this.hasLocalStorage()) {
      try {
        return globalThis.localStorage.getItem(key);
      } catch {
        return this.memory.getItem(key);
      }
    }
    return this.memory.getItem(key);
  }

  async setItem(key: string, value: string): Promise<void> {
    if (this.hasLocalStorage()) {
      try {
        globalThis.localStorage.setItem(key, value);
        return;
      } catch {
        // QuotaExceeded など。memory にフォールバック。
      }
    }
    await this.memory.setItem(key, value);
  }

  async removeItem(key: string): Promise<void> {
    if (this.hasLocalStorage()) {
      try {
        globalThis.localStorage.removeItem(key);
        return;
      } catch {
        // ignore
      }
    }
    await this.memory.removeItem(key);
  }
}

/**
 * AsyncStorage 版（ネイティブ：iOS / Android）。
 *
 * `@react-native-async-storage/async-storage` の API は Promise 返却で StorageAdapter
 * の契約と一致する。失敗時はインメモリへフォールバックして UX を維持する。
 */
class AsyncStorageAdapter implements StorageAdapter {
  private readonly memory = new InMemoryStorageAdapter();

  async getItem(key: string): Promise<string | null> {
    try {
      return await AsyncStorage.getItem(key);
    } catch {
      return this.memory.getItem(key);
    }
  }

  async setItem(key: string, value: string): Promise<void> {
    try {
      await AsyncStorage.setItem(key, value);
    } catch {
      await this.memory.setItem(key, value);
    }
  }

  async removeItem(key: string): Promise<void> {
    try {
      await AsyncStorage.removeItem(key);
    } catch {
      await this.memory.removeItem(key);
    }
  }
}

let cached: StorageAdapter | null = null;

/**
 * プラットフォームの既定 StorageAdapter を返す。
 *
 * - Web：WebLocalStorageAdapter
 * - iOS / Android：AsyncStorageAdapter
 * - その他（テスト・SSR 等）：InMemoryStorageAdapter
 */
export function getDefaultStorageAdapter(): StorageAdapter {
  if (cached) return cached;
  if (Platform.OS === 'web') {
    cached = new WebLocalStorageAdapter();
  } else if (Platform.OS === 'ios' || Platform.OS === 'android') {
    cached = new AsyncStorageAdapter();
  } else {
    cached = new InMemoryStorageAdapter();
  }
  return cached;
}

export { WebLocalStorageAdapter, AsyncStorageAdapter };
