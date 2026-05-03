/**
 * StorageAdapter のインターフェース再エクスポート + テスト用インメモリ実装。
 *
 * 本モジュールは純粋 TypeScript（フレームワーク非依存）であること。
 * AsyncStorage / localStorage 実装は呼び出し側（アプリ層）で提供する。
 */

import type { StorageAdapter } from '../types';

export type { StorageAdapter } from '../types';

/**
 * テスト・フォールバック用のインメモリ StorageAdapter。
 * Sprint 2 で実装が始まる前から、ユニットテストや SSR で
 * 「動く」状態を確保するために用意しておく。
 */
export class InMemoryStorageAdapter implements StorageAdapter {
  private readonly store = new Map<string, string>();

  async getItem(key: string): Promise<string | null> {
    return this.store.has(key) ? (this.store.get(key) as string) : null;
  }

  async setItem(key: string, value: string): Promise<void> {
    this.store.set(key, value);
  }

  async removeItem(key: string): Promise<void> {
    this.store.delete(key);
  }
}
