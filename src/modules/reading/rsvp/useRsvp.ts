/**
 * RSVP 訓練の React Hook（UI 層）
 *
 * 仕様書 機能 1：60fps 維持
 * - JS 側の精度の低い setInterval ではなく requestAnimationFrame を使う
 * - 純粋ロジックは `engine.ts` 側にあるので、ここはタイマーと React state の繋ぎだけ
 *
 * Web / Native（React Native）どちらでも `requestAnimationFrame` は使える。
 */

import { useCallback, useEffect, useReducer, useRef } from 'react';

import {
  createEngine,
  finish,
  pause,
  resume,
  tick,
  type RsvpEngineState,
} from './engine';

type Action =
  | { type: 'init'; chunks: readonly string[]; cpm: number; nowMs: number }
  | { type: 'tick'; nowMs: number }
  | { type: 'pause'; nowMs: number }
  | { type: 'resume'; nowMs: number }
  | { type: 'finish' };

function reducer(state: RsvpEngineState, action: Action): RsvpEngineState {
  switch (action.type) {
    case 'init':
      return createEngine({
        chunks: action.chunks,
        cpm: action.cpm,
        startedAtMs: action.nowMs,
      });
    case 'tick':
      return tick(state, action.nowMs);
    case 'pause':
      return pause(state, action.nowMs);
    case 'resume':
      return resume(state, action.nowMs);
    case 'finish':
      return finish(state);
  }
}

export interface UseRsvpArgs {
  chunks: readonly string[];
  cpm: number;
  /** 訓練を開始するか。false の間は何もしない。 */
  enabled: boolean;
  /** 完走時のコールバック。 */
  onFinished?: () => void;
}

export interface UseRsvpResult {
  state: RsvpEngineState;
  togglePause: () => void;
  abort: () => void;
}

const now = (): number => {
  if (typeof performance !== 'undefined' && typeof performance.now === 'function') {
    return performance.now();
  }
  return Date.now();
};

/**
 * RSVP 訓練を駆動するフック。
 *
 * - enabled=true の間、毎フレーム engine.tick を呼ぶ
 * - togglePause で一時停止 / 再開
 * - finished になったら onFinished を呼ぶ（1 度だけ）
 */
export function useRsvp(args: UseRsvpArgs): UseRsvpResult {
  const { chunks, cpm, enabled, onFinished } = args;

  const [state, dispatch] = useReducer(reducer, undefined as unknown as RsvpEngineState, () =>
    createEngine({ chunks, cpm, startedAtMs: now() }),
  );

  const stateRef = useRef(state);
  stateRef.current = state;

  const finishedNotifiedRef = useRef(false);
  const onFinishedRef = useRef(onFinished);
  onFinishedRef.current = onFinished;

  // chunks / cpm 変更時にエンジン初期化
  // ※ enabled が false → true に変わるタイミングのみリセット（タイミング制御は呼び出し側）
  const lastInitKeyRef = useRef<string>('');
  useEffect(() => {
    const key = `${chunks.length}:${cpm}:${enabled ? 1 : 0}`;
    if (!enabled) {
      lastInitKeyRef.current = '';
      return;
    }
    if (lastInitKeyRef.current === key) return;
    lastInitKeyRef.current = key;
    finishedNotifiedRef.current = false;
    dispatch({ type: 'init', chunks, cpm, nowMs: now() });
  }, [chunks, cpm, enabled]);

  // requestAnimationFrame ループ
  useEffect(() => {
    if (!enabled) return undefined;
    let rafId: number | null = null;
    let cancelled = false;

    const loop = (): void => {
      if (cancelled) return;
      const cur = stateRef.current;
      if (!cur.finished) {
        dispatch({ type: 'tick', nowMs: now() });
      }
      // finished 通知（1 度だけ）
      if (
        stateRef.current.finished &&
        !finishedNotifiedRef.current
      ) {
        finishedNotifiedRef.current = true;
        onFinishedRef.current?.();
      }
      // finished 後もループは止めず（onFinished 内のステート遷移を待つ）次フレームで break するよう薄く維持
      if (typeof requestAnimationFrame !== 'undefined') {
        rafId = requestAnimationFrame(loop);
      } else {
        // SSR / 非対応環境では setTimeout 60fps 相当
        rafId = setTimeout(loop, 16) as unknown as number;
      }
    };

    if (typeof requestAnimationFrame !== 'undefined') {
      rafId = requestAnimationFrame(loop);
    } else {
      rafId = setTimeout(loop, 16) as unknown as number;
    }

    return () => {
      cancelled = true;
      if (rafId !== null) {
        if (typeof cancelAnimationFrame !== 'undefined') {
          cancelAnimationFrame(rafId);
        } else {
          clearTimeout(rafId);
        }
      }
    };
  }, [enabled]);

  const togglePause = useCallback(() => {
    const cur = stateRef.current;
    if (cur.finished) return;
    if (cur.paused) {
      dispatch({ type: 'resume', nowMs: now() });
    } else {
      dispatch({ type: 'pause', nowMs: now() });
    }
  }, []);

  const abort = useCallback(() => {
    dispatch({ type: 'finish' });
  }, []);

  return { state, togglePause, abort };
}
