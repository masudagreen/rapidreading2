/**
 * RSVP エンジンの単体テスト。
 *
 * 純粋関数なのでフレームワーク依存はなし。仮想時刻を渡してロジック検証する。
 */

import {
  computeDurationMs,
  createEngine,
  currentChunk,
  finish,
  pause,
  progressRatio,
  remainingMs,
  resume,
  setCpm,
  tick,
  totalDurationMs,
} from '@/modules/reading/rsvp/engine';

describe('computeDurationMs', () => {
  test('1 文字 / 300 CPM = 200ms', () => {
    expect(computeDurationMs(1, 300)).toBe(200);
  });

  test('5 文字 / 300 CPM = 1000ms', () => {
    expect(computeDurationMs(5, 300)).toBe(1000);
  });

  test('CPM が大きいほど短い（150 → 900 で 6 倍速い）', () => {
    const slow = computeDurationMs(3, 150);
    const fast = computeDurationMs(3, 900);
    expect(slow).toBeGreaterThan(fast);
    expect(slow / fast).toBeCloseTo(6, 0);
  });

  test('最低表示時間 120ms を下回らない', () => {
    expect(computeDurationMs(1, 900)).toBeGreaterThanOrEqual(120);
  });

  test('CPM が 0 でもクラッシュしない', () => {
    expect(computeDurationMs(3, 0)).toBeGreaterThan(0);
  });
});

describe('createEngine', () => {
  test('chunks が空なら finished は true', () => {
    const e = createEngine({ chunks: [], cpm: 300 });
    expect(e.finished).toBe(true);
    expect(e.index).toBe(0);
  });

  test('初期状態は index=0 / paused=false', () => {
    const e = createEngine({ chunks: ['ab', 'cd'], cpm: 300 });
    expect(e.index).toBe(0);
    expect(e.paused).toBe(false);
    expect(e.finished).toBe(false);
    expect(currentChunk(e)).toBe('ab');
  });
});

describe('tick', () => {
  test('表示時間内では index は変わらない', () => {
    const e = createEngine({ chunks: ['12345'], cpm: 300, startedAtMs: 0 });
    const ticked = tick(e, 500); // 1000ms 表示なので 500ms 時点では進まない
    expect(ticked.index).toBe(0);
    expect(ticked.finished).toBe(false);
  });

  test('表示時間を超えたら次のチャンクへ', () => {
    const e = createEngine({ chunks: ['12345', 'abcde'], cpm: 300, startedAtMs: 0 });
    const ticked = tick(e, 1100); // 1000ms 超過
    expect(ticked.index).toBe(1);
    expect(currentChunk(ticked)).toBe('abcde');
  });

  test('末尾を超えたら finished になる', () => {
    const e = createEngine({ chunks: ['ab'], cpm: 300, startedAtMs: 0 });
    const ticked = tick(e, 10_000);
    expect(ticked.finished).toBe(true);
  });

  test('paused 中は tick で進まない', () => {
    let e = createEngine({ chunks: ['ab', 'cd'], cpm: 300, startedAtMs: 0 });
    e = pause(e, 100);
    const after = tick(e, 100_000);
    expect(after.index).toBe(0);
    expect(after.paused).toBe(true);
  });
});

describe('pause / resume', () => {
  test('pause → resume で経過分が再開時に維持される', () => {
    let e = createEngine({ chunks: ['12345'], cpm: 300, startedAtMs: 0 });
    // 300ms 経過時点でポーズ
    e = pause(e, 300);
    expect(e.paused).toBe(true);
    // しばらく待って 5000ms 時点で再開
    e = resume(e, 5000);
    expect(e.paused).toBe(false);
    // 再開直後はまだ表示時間内（残り 700ms）
    const stillShowing = tick(e, 5500);
    expect(stillShowing.index).toBe(0);
    // さらに進めると次へ
    const advanced = tick(e, 5800); // 残り 700ms 経過後
    expect(advanced.finished || advanced.index > 0).toBe(true);
  });

  test('finished 中の pause/resume は no-op', () => {
    let e = createEngine({ chunks: ['ab'], cpm: 300, startedAtMs: 0 });
    e = finish(e);
    const paused = pause(e, 100);
    expect(paused.paused).toBe(false);
    const resumed = resume(paused, 200);
    expect(resumed).toBe(paused);
  });
});

describe('progressRatio / remainingMs', () => {
  test('開始直後は progress 0 / remaining が totalDurationMs と同等', () => {
    const chunks = ['12345', 'abcde'];
    const cpm = 300;
    const e = createEngine({ chunks, cpm, startedAtMs: 0 });
    expect(progressRatio(e, 0)).toBe(0);
    const total = totalDurationMs(chunks, cpm);
    expect(remainingMs(e, 0)).toBe(total);
  });

  test('finished なら progress 1 / remaining 0', () => {
    let e = createEngine({ chunks: ['ab'], cpm: 300, startedAtMs: 0 });
    e = finish(e);
    expect(progressRatio(e, 0)).toBe(1);
    expect(remainingMs(e, 0)).toBe(0);
  });
});

describe('setCpm', () => {
  test('CPM を変更すると次の表示時間に反映される', () => {
    let e = createEngine({ chunks: ['12345'], cpm: 300, startedAtMs: 0 });
    e = setCpm(e, 600); // 2 倍速
    // 1 文字 / 600 CPM = 100ms（最低 120ms に丸められる）
    // 5 文字 = 500ms
    expect(remainingMs(e, 0)).toBeLessThan(1000);
  });
});
