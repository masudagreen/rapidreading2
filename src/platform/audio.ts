/**
 * プラットフォーム別の音声再生バックエンド（メトロノームのクリック音用）。
 *
 * - Web：Web Audio API（OscillatorNode）でクリック音を生成。
 * - Native (iOS / Android)：expo-audio で `assets/click.wav` を再生。
 *
 * 設計：
 * - `AudioBackend` インターフェースを定義し、Platform によって実装を切替。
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

/**
 * Native (iOS / Android) 用バックエンド。expo-audio で短い WAV を再生する。
 *
 * - prime() で AudioPlayer を 1 度だけ生成し、setAudioModeAsync で
 *   mixWithOthers（他アプリの音楽と共存）+ playsInSilentMode（iOS の
 *   サイレントスイッチでも鳴らす）を設定。
 * - click(volume) は volume をセット → seekTo(0) → play() で連打する。
 * - require('expo-audio') と require('../../assets/click.wav') は
 *   ネイティブ環境でのみ評価する（web で expo-audio を読まないように
 *   try/catch で囲む）。
 */
class NativeAudioBackend implements AudioBackend {
  private player: NativeAudioPlayer | null = null;
  private primed = false;

  async prime(): Promise<void> {
    if (this.primed) return;
    try {
      // eslint-disable-next-line @typescript-eslint/no-var-requires
      const expoAudio: typeof import('expo-audio') = require('expo-audio');
      await expoAudio.setAudioModeAsync({
        allowsRecording: false,
        playsInSilentMode: true,
        shouldPlayInBackground: false,
        shouldRouteThroughEarpiece: false,
        interruptionMode: 'mixWithOthers',
      });
      await expoAudio.setIsAudioActiveAsync(true);
      // metro が require 経由で .wav を解決する。
      // eslint-disable-next-line @typescript-eslint/no-var-requires
      const source = require('../../assets/click.wav');
      this.player = expoAudio.createAudioPlayer(source);
      this.primed = true;
    } catch {
      this.player = null;
      this.primed = false;
    }
  }

  click(volume: number): void {
    const p = this.player;
    if (!p || !this.primed) return;
    try {
      const v = Math.max(0, Math.min(1, volume));
      p.volume = v;
      // 連打用にカーソルを先頭に戻してから play。
      // seekTo は Promise を返すが await せずに play() を呼ぶ（音声エンジンが
      // 内部で順序保証する）。
      void p.seekTo(0);
      p.play();
    } catch {
      // silent fail
    }
  }

  stop(): void {
    const p = this.player;
    this.player = null;
    this.primed = false;
    try {
      p?.pause();
    } catch {
      // ignore
    }
  }

  isAvailable(): boolean {
    return true;
  }
}

interface NativeAudioPlayer {
  volume: number;
  play: () => void;
  pause: () => void;
  seekTo: (seconds: number) => Promise<void>;
}

let cached: AudioBackend | null = null;

/**
 * プラットフォーム既定の AudioBackend を返す。
 *
 * - Web：Web Audio API
 * - iOS / Android：expo-audio
 */
export function getDefaultAudioBackend(): AudioBackend {
  if (cached) return cached;
  if (Platform.OS === 'web') {
    cached = new WebAudioBackend();
  } else {
    cached = new NativeAudioBackend();
  }
  return cached;
}

/** テスト・差し替え用。 */
export function setDefaultAudioBackend(backend: AudioBackend): void {
  cached = backend;
}

export { NativeAudioBackend, WebAudioBackend };
