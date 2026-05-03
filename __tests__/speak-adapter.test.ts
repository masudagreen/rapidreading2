/**
 * speak.ts の Web/Native Adapter のユニットテスト（Sprint 8 / 機能 18）。
 *
 * - WebSpeechAdapter：globalThis.speechSynthesis をモックして cancel → speak の順序を検証
 * - ExpoSpeechAdapter：DI したモジュールが speak の前に stop を呼ぶことを検証
 *
 * 仕様書 機能 18 の受け入れ基準：
 *  - 連続タップで割込み再生（前を cancel → 新規 speak）
 *  - 非対応環境では isAvailable() = false
 *  - SpeakAdapter モックで差替テスト可能
 */

import { ExpoSpeechAdapter, WebSpeechAdapter } from '@/platform/speak';

describe('WebSpeechAdapter', () => {
  let originalSpeechSynthesis: unknown;
  let originalUtteranceCtor: unknown;

  beforeEach(() => {
    originalSpeechSynthesis = (globalThis as { speechSynthesis?: unknown }).speechSynthesis;
    originalUtteranceCtor = (globalThis as { SpeechSynthesisUtterance?: unknown })
      .SpeechSynthesisUtterance;
  });

  afterEach(() => {
    if (originalSpeechSynthesis === undefined) {
      delete (globalThis as { speechSynthesis?: unknown }).speechSynthesis;
    } else {
      (globalThis as { speechSynthesis?: unknown }).speechSynthesis =
        originalSpeechSynthesis;
    }
    if (originalUtteranceCtor === undefined) {
      delete (globalThis as { SpeechSynthesisUtterance?: unknown }).SpeechSynthesisUtterance;
    } else {
      (globalThis as { SpeechSynthesisUtterance?: unknown }).SpeechSynthesisUtterance =
        originalUtteranceCtor;
    }
  });

  it('isAvailable は speechSynthesis が無いと false', () => {
    delete (globalThis as { speechSynthesis?: unknown }).speechSynthesis;
    const adapter = new WebSpeechAdapter();
    expect(adapter.isAvailable()).toBe(false);
  });

  it('isAvailable は speechSynthesis があれば true', () => {
    (globalThis as { speechSynthesis?: unknown }).speechSynthesis = {
      cancel: jest.fn(),
      speak: jest.fn(),
    };
    const adapter = new WebSpeechAdapter();
    expect(adapter.isAvailable()).toBe(true);
  });

  it('speak は cancel → speak の順で呼ばれる（割込み再生）', () => {
    const order: string[] = [];
    const cancel = jest.fn(() => order.push('cancel'));
    const speak = jest.fn(() => order.push('speak'));
    (globalThis as { speechSynthesis?: unknown }).speechSynthesis = {
      cancel,
      speak,
    };
    (globalThis as { SpeechSynthesisUtterance?: unknown }).SpeechSynthesisUtterance =
      function (this: { text: string; lang?: string }, text: string) {
        this.text = text;
      };

    const adapter = new WebSpeechAdapter();
    adapter.speak('abandon', { language: 'en-US' });
    expect(cancel).toHaveBeenCalledTimes(1);
    expect(speak).toHaveBeenCalledTimes(1);
    expect(order).toEqual(['cancel', 'speak']);
    const firstCall = speak.mock.calls[0] as unknown[] | undefined;
    const utterance = firstCall?.[0] as { text: string; lang: string };
    expect(utterance.text).toBe('abandon');
    expect(utterance.lang).toBe('en-US');
  });

  it('speak はデフォルト言語が en-US になる', () => {
    const speak = jest.fn();
    (globalThis as { speechSynthesis?: unknown }).speechSynthesis = {
      cancel: jest.fn(),
      speak,
    };
    (globalThis as { SpeechSynthesisUtterance?: unknown }).SpeechSynthesisUtterance =
      function (this: { text: string; lang?: string }, text: string) {
        this.text = text;
      };

    const adapter = new WebSpeechAdapter();
    adapter.speak('hello');
    const utterance = speak.mock.calls[0]?.[0] as { lang: string };
    expect(utterance.lang).toBe('en-US');
  });

  it('cancel は speechSynthesis.cancel を呼ぶ', () => {
    const cancel = jest.fn();
    (globalThis as { speechSynthesis?: unknown }).speechSynthesis = { cancel, speak: jest.fn() };
    const adapter = new WebSpeechAdapter();
    adapter.cancel();
    expect(cancel).toHaveBeenCalledTimes(1);
  });

  it('speak は speechSynthesis 未提供環境で例外を投げない', () => {
    delete (globalThis as { speechSynthesis?: unknown }).speechSynthesis;
    const adapter = new WebSpeechAdapter();
    expect(() => adapter.speak('hi')).not.toThrow();
  });
});

describe('ExpoSpeechAdapter', () => {
  it('isAvailable は require が成功すれば true', () => {
    const adapter = new ExpoSpeechAdapter({ speak: jest.fn(), stop: jest.fn() });
    expect(adapter.isAvailable()).toBe(true);
  });

  it('isAvailable は require 失敗（null）で false', () => {
    const adapter = new ExpoSpeechAdapter(null);
    expect(adapter.isAvailable()).toBe(false);
  });

  it('isAvailable は speak/stop が関数でないと false', () => {
    const adapter = new ExpoSpeechAdapter({ speak: 'no', stop: 'no' });
    expect(adapter.isAvailable()).toBe(false);
  });

  it('speak は stop → speak の順で呼ばれる（割込み再生）', () => {
    const order: string[] = [];
    const stop = jest.fn(() => order.push('stop'));
    const speak = jest.fn(() => order.push('speak'));
    const adapter = new ExpoSpeechAdapter({ speak, stop });
    adapter.speak('abandon', { language: 'en-US' });
    expect(stop).toHaveBeenCalledTimes(1);
    expect(speak).toHaveBeenCalledTimes(1);
    expect(order).toEqual(['stop', 'speak']);
    expect(speak).toHaveBeenCalledWith('abandon', { language: 'en-US' });
  });

  it('speak は言語デフォルトが en-US になる', () => {
    const speak = jest.fn();
    const adapter = new ExpoSpeechAdapter({ speak, stop: jest.fn() });
    adapter.speak('hello');
    expect(speak).toHaveBeenCalledWith('hello', { language: 'en-US' });
  });

  it('cancel は stop を呼ぶ', () => {
    const stop = jest.fn();
    const adapter = new ExpoSpeechAdapter({ speak: jest.fn(), stop });
    adapter.cancel();
    expect(stop).toHaveBeenCalledTimes(1);
  });

  it('利用不可状態では speak/cancel は no-op', () => {
    const adapter = new ExpoSpeechAdapter(null);
    expect(() => adapter.speak('x')).not.toThrow();
    expect(() => adapter.cancel()).not.toThrow();
  });

  it('speak が例外を投げてもクラッシュしない', () => {
    const adapter = new ExpoSpeechAdapter({
      speak: () => {
        throw new Error('boom');
      },
      stop: jest.fn(),
    });
    expect(() => adapter.speak('x')).not.toThrow();
  });
});
