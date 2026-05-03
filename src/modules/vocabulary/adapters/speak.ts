/**
 * SpeakAdapter のインターフェース再エクスポート + テスト用 NoOp 実装。
 *
 * 本モジュールは純粋 TypeScript（フレームワーク非依存）であること。
 * expo-speech / Web Speech API 実装は呼び出し側（アプリ層）で提供する。
 */

import type { SpeakAdapter } from '../types';

export type { SpeakAdapter } from '../types';

/**
 * テスト・フォールバック用の NoOp SpeakAdapter。
 * 呼び出し記録のみ保持。isAvailable() は false を返す。
 */
export class NoopSpeakAdapter implements SpeakAdapter {
  public readonly calls: { text: string; language?: string }[] = [];
  private cancelled = 0;

  speak(text: string, options?: { language?: string }): void {
    this.calls.push({ text, language: options?.language });
  }

  cancel(): void {
    this.cancelled += 1;
  }

  isAvailable(): boolean {
    return false;
  }

  cancelCount(): number {
    return this.cancelled;
  }
}
