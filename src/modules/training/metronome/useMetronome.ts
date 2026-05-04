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
  //
  // Drift-compensating timer: 「前回からの相対時間」で setTimeout を再帰させると、
  // setTimeout 自体のジッタ（数ms〜数十ms）が累積して数秒で目立つズレになる。
  // ここでは absolute time（startedAt + n * interval）で次の拍を予約することで
  // setTimeout のジッタと一時的な JS スレッド遅延を毎拍ごとに吸収する。
  useEffect(() => {
    if (!active || !settings.enabled) return undefined;
    let timerId: ReturnType<typeof setTimeout> | null = null;
    let cancelled = false;

    const interval = intervalMs(settings.bpm);
    const startedAt = Date.now();
    // 初回 click を即時（n=0）で鳴らすので、次の予約は n=1 から。
    let beatIndex = 1;

    const tick = (): void => {
      if (cancelled) return;
      const cur = settingsRef.current;
      if (activeRef.current && cur.enabled) {
        backendRef.current.click(volumeToGain(cur.volume));
      }
      beatIndex += 1;
      const now = Date.now();
      let target = startedAt + beatIndex * interval;
      // 1 拍以上遅れている場合（バックグラウンド復帰直後など）は
      // 過去の拍をまとめて鳴らさず、最も近い未来の拍までスキップする。
      while (target - now < -interval / 2) {
        beatIndex += 1;
        target = startedAt + beatIndex * interval;
      }
      const delay = Math.max(0, target - now);
      timerId = setTimeout(tick, delay);
    };

    // 初期 click は即時（ユーザー期待に合わせる）。
    backendRef.current.click(volumeToGain(settings.volume));
    const firstTarget = startedAt + interval;
    timerId = setTimeout(tick, Math.max(0, firstTarget - Date.now()));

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
