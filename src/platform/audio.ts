/**
 * プラットフォーム別の音声再生バックエンド（メトロノームのクリック音用）。
 *
 * Sprint 3：Web のみ動作（Web Audio API）。Native は Sprint 8 で expo-av 化。
 *
 * 設計：
 * - `AudioBackend` インターフェースを定義し、Web では Web Audio、Native では Noop で返す。
 * - ユーザー操作起点で初期化する必要があるため、`prime()` を最初のジェスチャ内で呼ぶ。
 * - 連続呼び出しに耐える（`click()` を繰り返し呼んでも GC を起こさない）。
 */

import { Platform } from 'react-native';

export interface AudioBackend {
  /**
   * オーディオを使用可能にする（ブラウザの自動再生制限対策）。
   * ユーザーのタップ・クリックなどのジェスチャ内で 1 度だけ呼ぶ。
   */
  prime(): Promise<void>;
  /** 短いクリック音を 1 発鳴らす。volume は 0..1。 */
  click(volume: number): void;
  /** 後始末。 */
  stop(): void;
  /** 利用可能か。 */
  isAvailable(): boolean;
}

/** 何もしないバックエンド（テスト・SSR・未対応プラットフォーム）。 */
export class NoopAudioBackend implements AudioBackend {
  // eslint-disable-next-line @typescript-eslint/no-empty-function
  async prime(): Promise<void> {}
  // eslint-disable-next-line @typescript-eslint/no-empty-function
  click(_volume: number): void {}
  // eslint-disable-next-line @typescript-eslint/no-empty-function
  stop(): void {}
  isAvailable(): boolean {
    return false;
  }
}

/**
 * Web Audio API ベースの実装。
 *
 * `OscillatorNode` で短い矩形波を 25ms 鳴らす + GainNode で envelope。
 * 別途音源ファイルを持たないため、バンドルサイズへの影響なし。
 */
class WebAudioBackend implements AudioBackend {
  private ctx: AudioContext | null = null;
  private primed = false;

  async prime(): Promise<void> {
    if (this.primed) return;
    try {
      const Ctor: typeof AudioContext | undefined =
        typeof globalThis !== 'undefined'
          ? // @ts-expect-error webkitAudioContext は Safari 互換
            (globalThis.AudioContext ?? globalThis.webkitAudioContext)
          : undefined;
      if (!Ctor) return;
      this.ctx = new Ctor();
      // suspend されていれば resume（Chrome / Safari の自動再生制限）
      if (this.ctx.state === 'suspended') {
        await this.ctx.resume();
      }
      this.primed = true;
    } catch {
      this.ctx = null;
      this.primed = false;
    }
  }

  click(volume: number): void {
    const ctx = this.ctx;
    if (!ctx || !this.primed) return;
    try {
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.frequency.setValueAtTime(1800, now);
      osc.type = 'square';
      const v = Math.max(0, Math.min(1, volume));
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.exponentialRampToValueAtTime(v, now + 0.005);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.05);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.06);
    } catch {
      // 何かあっても再生だけ落ちるよう silent fail
    }
  }

  stop(): void {
    const ctx = this.ctx;
    this.ctx = null;
    this.primed = false;
    try {
      void ctx?.close?.();
    } catch {
      // ignore
    }
  }

  isAvailable(): boolean {
    if (typeof globalThis === 'undefined') return false;
    // @ts-expect-error webkitAudioContext は Safari 互換
    return !!(globalThis.AudioContext ?? globalThis.webkitAudioContext);
  }
}

let cached: AudioBackend | null = null;

/**
 * プラットフォーム既定の AudioBackend を返す。
 *
 * - Web：Web Audio API
 * - iOS / Android：Noop（Sprint 8 で expo-av 化）
 */
export function getDefaultAudioBackend(): AudioBackend {
  if (cached) return cached;
  if (Platform.OS === 'web') {
    cached = new WebAudioBackend();
  } else {
    cached = new NoopAudioBackend();
  }
  return cached;
}

/** テスト・差し替え用。 */
export function setDefaultAudioBackend(backend: AudioBackend): void {
  cached = backend;
}

export { WebAudioBackend };
