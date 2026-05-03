/**
 * タキストスコープ訓練の React Hook（仕様書 機能 5）。
 *
 * - requestAnimationFrame で時刻を進めて engine.tick を呼ぶ
 * - finished に到達したら onFinished を 1 度だけ呼ぶ
 * - abort はユーザー操作で即終了
 */

import { useCallback, useEffect, useReducer, useRef } from 'react';

import {
  abortTachist,
  createTachist,
  tickTachist,
  type TachistFlashMs,
  type TachistState,
} from './engine';

type Action =
  | {
      type: 'init';
      items: readonly string[];
      flashMs: TachistFlashMs;
      blankMs?: number;
      nowMs: number;
    }
  | { type: 'tick'; nowMs: number }
  | { type: 'abort' };

function reducer(state: TachistState, action: Action): TachistState {
  switch (action.type) {
    case 'init':
      return createTachist({
        items: action.items,
        flashMs: action.flashMs,
        blankMs: action.blankMs,
        startedAtMs: action.nowMs,
      });
    case 'tick':
      return tickTachist(state, action.nowMs);
    case 'abort':
      return abortTachist(state);
  }
}

export interface UseTachistoscopeArgs {
  items: readonly string[];
  flashMs: TachistFlashMs;
  blankMs?: number;
  enabled: boolean;
  onFinished?: () => void;
}

export interface UseTachistoscopeResult {
  state: TachistState;
  abort: () => void;
}

const now = (): number => {
  if (typeof performance !== 'undefined' && typeof performance.now === 'function') {
    return performance.now();
  }
  return Date.now();
};

export function useTachistoscope(args: UseTachistoscopeArgs): UseTachistoscopeResult {
  const { items, flashMs, blankMs, enabled, onFinished } = args;

  const [state, dispatch] = useReducer(
    reducer,
    undefined as unknown as TachistState,
    () =>
      createTachist({
        items,
        flashMs,
        blankMs,
        startedAtMs: now(),
      }),
  );

  const stateRef = useRef(state);
  stateRef.current = state;

  const finishedNotifiedRef = useRef(false);
  const onFinishedRef = useRef(onFinished);
  onFinishedRef.current = onFinished;

  // 初期化（chunks/cpm 相当）
  const lastInitKeyRef = useRef<string>('');
  useEffect(() => {
    const key = `${items.length}:${flashMs}:${blankMs ?? 'd'}:${enabled ? 1 : 0}`;
    if (!enabled) {
      lastInitKeyRef.current = '';
      return;
    }
    if (lastInitKeyRef.current === key) return;
    lastInitKeyRef.current = key;
    finishedNotifiedRef.current = false;
    dispatch({ type: 'init', items, flashMs, blankMs, nowMs: now() });
  }, [items, flashMs, blankMs, enabled]);

  // rAF ループ
  useEffect(() => {
    if (!enabled) return undefined;
    let rafId: number | null = null;
    let cancelled = false;

    const loop = (): void => {
      if (cancelled) return;
      const cur = stateRef.current;
      if (cur.phase !== 'finished') {
        dispatch({ type: 'tick', nowMs: now() });
      }
      if (
        stateRef.current.phase === 'finished' &&
        !finishedNotifiedRef.current
      ) {
        finishedNotifiedRef.current = true;
        onFinishedRef.current?.();
      }
      if (typeof requestAnimationFrame !== 'undefined') {
        rafId = requestAnimationFrame(loop);
      } else {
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

  const abort = useCallback(() => {
    dispatch({ type: 'abort' });
  }, []);

  return { state, abort };
}
