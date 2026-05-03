/**
 * メトロノーム React Hook
 *
 * 仕様書 機能 8：
 * - enabled トグル / BPM / volume 変更
 * - Web ではユーザー操作起点で AudioContext を初期化（自動再生制限対策）
 *
 * 拍タイミングは setTimeout（accuracy +- 16ms 程度）で十分な精度。
 * Web Audio の `AudioBufferSourceNode.start(time)` で予約スケジュールも可能だが、
 * Sprint 3 では実装の簡素さを優先。
 */

import { useCallback, useEffect, useRef } from 'react';

import { getDefaultAudioBackend, type AudioBackend } from '@/platform/audio';

import {
  intervalMs,
  volumeToGain,
  type MetronomeSettings,
} from './engine';

export interface UseMetronomeArgs {
  settings: MetronomeSettings;
  /** false の間は再生しない。訓練画面以外で呼ばれた時の安全弁。 */
  active: boolean;
  /** テスト・モック用に AudioBackend を上書きできる。 */
  backend?: AudioBackend;
}

export interface UseMetronomeResult {
  /** ユーザー操作起点で呼ぶ。Audio を初期化する。 */
  prime: () => Promise<void>;
}

export function useMetronome(args: UseMetronomeArgs): UseMetronomeResult {
  const { settings, active, backend } = args;

  const backendRef = useRef<AudioBackend>(backend ?? getDefaultAudioBackend());
  if (backend && backendRef.current !== backend) {
    backendRef.current = backend;
  }

  const settingsRef = useRef(settings);
  settingsRef.current = settings;

  const activeRef = useRef(active);
  activeRef.current = active;

  // 拍タイマー
  useEffect(() => {
    if (!active || !settings.enabled) return undefined;
    let timerId: ReturnType<typeof setTimeout> | null = null;
    let cancelled = false;

    const tick = (): void => {
      if (cancelled) return;
      const cur = settingsRef.current;
      if (activeRef.current && cur.enabled) {
        backendRef.current.click(volumeToGain(cur.volume));
      }
      const ms = intervalMs(settingsRef.current.bpm);
      timerId = setTimeout(tick, ms);
    };

    // 初期 click は即時（ユーザー期待に合わせる）。
    backendRef.current.click(volumeToGain(settings.volume));
    timerId = setTimeout(tick, intervalMs(settings.bpm));

    return () => {
      cancelled = true;
      if (timerId !== null) clearTimeout(timerId);
    };
  }, [active, settings.enabled, settings.bpm, settings.volume]);

  const prime = useCallback(async () => {
    await backendRef.current.prime();
  }, []);

  return { prime };
}
