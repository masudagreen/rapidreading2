/**
 * AsyncStorageAdapter / WebLocalStorageAdapter の最小ユニットテスト。
 */

import { AsyncStorageAdapter, WebLocalStorageAdapter } from '@/platform/storage';

describe('WebLocalStorageAdapter', () => {
  beforeEach(() => {
    // jsdom 環境（jest-expo）の localStorage をクリア
    if (typeof globalThis !== 'undefined' && globalThis.localStorage) {
      globalThis.localStorage.clear();
    }
  });

  it('round-trips a value via localStorage', async () => {
    const adapter = new WebLocalStorageAdapter();
    expect(await adapter.getItem('k')).toBeNull();
    await adapter.setItem('k', 'v');
    expect(await adapter.getItem('k')).toBe('v');
    await adapter.removeItem('k');
    expect(await adapter.getItem('k')).toBeNull();
  });
});

describe('AsyncStorageAdapter', () => {
  it('round-trips a value via AsyncStorage mock', async () => {
    // jest-expo の AsyncStorage モックは内部で Map を使う
    const adapter = new AsyncStorageAdapter();
    await adapter.removeItem('async-k');
    expect(await adapter.getItem('async-k')).toBeNull();
    await adapter.setItem('async-k', 'async-v');
    expect(await adapter.getItem('async-k')).toBe('async-v');
    await adapter.removeItem('async-k');
    expect(await adapter.getItem('async-k')).toBeNull();
  });
});
