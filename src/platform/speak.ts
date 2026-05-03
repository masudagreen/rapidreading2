/**
 * プラットフォーム別の SpeakAdapter 実装の入口（Sprint 8 で本実装）。
 *
 * - Web：Web Speech API（`SpeechSynthesisUtterance`）
 * - iOS / Android：expo-speech
 *
 * vocabulary モジュールへは `setSpeakAdapter()` で DI する（仕様書 機能 9 の R1）。
 *
 * 仕様書 機能 18 の受け入れ基準：
 *  - iOS / Android で expo-speech 経由で音が鳴る
 *  - Web で Web Speech API 経由で音が鳴る
 *  - 非対応環境でグレーアウト + ヒント
 *  - 連続タップで割込み再生（前を cancel → 新規 speak）
 */

import { Platform } from 'react-native';

import { NoopSpeakAdapter } from '@/modules/vocabulary/adapters/speak';
import type { SpeakAdapter } from '@/modules/vocabulary/types';

/**
 * Web 用 SpeakAdapter — Web Speech API（`SpeechSynthesisUtterance`）を使う。
 * Sprint 2 で雛形あり、Sprint 8 で割込み挙動を強化。
 */
class WebSpeechAdapter implements SpeakAdapter {
  private hasSynth(): boolean {
    try {
      return (
        typeof globalThis !== 'undefined' &&
        typeof (globalThis as { speechSynthesis?: unknown }).speechSynthesis !==
          'undefined'
      );
    } catch {
      return false;
    }
  }

  isAvailable(): boolean {
    return this.hasSynth();
  }

  speak(text: string, options?: { language?: string }): void {
    if (!this.hasSynth()) return;
    const synth = (globalThis as { speechSynthesis: SpeechSynthesis }).speechSynthesis;
    // 仕様 機能 18：割込み再生（前の発音を中断）
    try {
      synth.cancel();
    } catch {
      // ignore
    }
    const u = new (globalThis as {
      SpeechSynthesisUtterance: typeof SpeechSynthesisUtterance;
    }).SpeechSynthesisUtterance(text);
    u.lang = options?.language ?? 'en-US';
    synth.speak(u);
  }

  cancel(): void {
    if (!this.hasSynth()) return;
    try {
      (globalThis as { speechSynthesis: SpeechSynthesis }).speechSynthesis.cancel();
    } catch {
      // ignore
    }
  }
}

/**
 * Native 用 SpeakAdapter — Expo の `expo-speech` を使う（iOS / Android）。
 *
 * - 動的 import を避けるため上部で require（Native 環境でのみ評価される）
 * - speak 前に cancel を呼ぶことで「割込み再生」を保証（仕様書 機能 18）
 * - isAvailable は require が成功し、関数が存在するかで判定
 */
class ExpoSpeechAdapter implements SpeakAdapter {
  // require した関数群（Speech モジュール）。利用不可なら null
  private readonly mod: {
    speak: (
      text: string,
      options?: { language?: string },
    ) => void;
    stop: () => void;
  } | null;

  constructor(speech: unknown) {
    const m = speech as {
      speak?: (text: string, options?: { language?: string }) => void;
      stop?: () => void;
    } | null;
    if (m && typeof m.speak === 'function' && typeof m.stop === 'function') {
      this.mod = {
        speak: m.speak.bind(m),
        stop: m.stop.bind(m),
      };
    } else {
      this.mod = null;
    }
  }

  isAvailable(): boolean {
    return this.mod !== null;
  }

  speak(text: string, options?: { language?: string }): void {
    if (!this.mod) return;
    // 仕様 機能 18：割込み再生（前の発音を中断）
    try {
      this.mod.stop();
    } catch {
      // ignore
    }
    try {
      this.mod.speak(text, { language: options?.language ?? 'en-US' });
    } catch {
      // ignore
    }
  }

  cancel(): void {
    if (!this.mod) return;
    try {
      this.mod.stop();
    } catch {
      // ignore
    }
  }
}

/** Native 環境で expo-speech を読み込む（require は失敗する可能性があるので try 包む）。 */
function loadExpoSpeech(): unknown {
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports, @typescript-eslint/no-var-requires
    return require('expo-speech');
  } catch {
    return null;
  }
}

let cached: SpeakAdapter | null = null;

export function getDefaultSpeakAdapter(): SpeakAdapter {
  if (cached) return cached;
  if (Platform.OS === 'web') {
    cached = new WebSpeechAdapter();
  } else {
    const speech = loadExpoSpeech();
    if (speech) {
      cached = new ExpoSpeechAdapter(speech);
    } else {
      // フォールバック（テスト・SSR 等）
      cached = new NoopSpeakAdapter();
    }
  }
  return cached;
}

/** テスト用：キャッシュをリセットして次回の getDefaultSpeakAdapter() で再生成させる。 */
export function __resetSpeakAdapterCacheForTests(): void {
  cached = null;
}

export { WebSpeechAdapter, ExpoSpeechAdapter };
