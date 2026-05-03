/**
 * 視点追従訓練 シーケンス制御エンジンのユニットテスト。
 *
 * 確認項目：
 *   - 7 パターンを 15 秒ごとに切替
 *   - 周回数完走 → finished
 *   - 中断 → finished
 *   - patternChanged 検出
 */

import {
  abort,
  clampLaps,
  createEngine,
  currentPattern,
  currentPatternIndex,
  patternChanged,
  patternElapsedMs,
  remainingMs,
  sessionProgress,
  TOTAL_PATTERNS,
  tick,
  totalTrainingMs,
} from '@/modules/reading/eye-trace/engine';

describe('clampLaps', () => {
  it('1 / 2 / 3 はそのまま', () => {
    expect(clampLaps(1)).toBe(1);
    expect(clampLaps(2)).toBe(2);
    expect(clampLaps(3)).toBe(3);
  });

  it('範囲外は 1〜3 にクランプ', () => {
    expect(clampLaps(0)).toBe(1);
    expect(clampLaps(-5)).toBe(1);
    expect(clampLaps(10)).toBe(3);
    expect(clampLaps(NaN)).toBe(1);
  });

  it('小数は floor', () => {
    expect(clampLaps(2.7)).toBe(2);
  });
});

describe('createEngine', () => {
  it('初期状態：lap=1, patternIndex=0, running', () => {
    const s = createEngine({ totalLaps: 1, startedAtMs: 0 });
    expect(s.lap).toBe(1);
    expect(s.totalLaps).toBe(1);
    expect(s.patternIndex).toBe(0);
    expect(s.phase).toBe('running');
    expect(s.patternStartedAtMs).toBe(0);
  });

  it('totalLaps はクランプされる', () => {
    expect(createEngine({ totalLaps: 5, startedAtMs: 0 }).totalLaps).toBe(3);
    expect(createEngine({ totalLaps: 0, startedAtMs: 0 }).totalLaps).toBe(1);
  });
});

describe('TOTAL_PATTERNS', () => {
  it('7 パターン', () => {
    expect(TOTAL_PATTERNS).toBe(7);
  });
});

describe('totalTrainingMs', () => {
  it('1 周 = 7 * 15s = 105s', () => {
    expect(totalTrainingMs(1)).toBe(105_000);
  });
  it('2 周 = 210s', () => {
    expect(totalTrainingMs(2)).toBe(210_000);
  });
  it('3 周 = 315s', () => {
    expect(totalTrainingMs(3)).toBe(315_000);
  });
});

describe('tick: パターン切替', () => {
  it('15 秒未満は同じ状態', () => {
    const s = createEngine({ totalLaps: 1, startedAtMs: 0 });
    const next = tick(s, 14_999);
    expect(next).toBe(s); // 参照同一性
  });

  it('15 秒経過で patternIndex+1', () => {
    const s = createEngine({ totalLaps: 1, startedAtMs: 0 });
    const next = tick(s, 15_000);
    expect(next.patternIndex).toBe(1);
    expect(next.phase).toBe('running');
    expect(next.lap).toBe(1);
    expect(next.patternStartedAtMs).toBe(15_000);
  });

  it('7 パターン目（index=6）から 15 秒経過 + 1 周設定 → finished', () => {
    let s = createEngine({ totalLaps: 1, startedAtMs: 0 });
    // パターン 0 → 6 まで進める
    for (let i = 1; i <= 6; i += 1) {
      s = tick(s, i * 15_000);
    }
    expect(s.patternIndex).toBe(6);
    expect(s.lap).toBe(1);
    // 7 パターン目（index=6）終了
    s = tick(s, 7 * 15_000);
    expect(s.phase).toBe('finished');
  });

  it('2 周設定で 1 周完了 → 次周回 lap=2、patternIndex=0', () => {
    let s = createEngine({ totalLaps: 2, startedAtMs: 0 });
    for (let i = 1; i <= 7; i += 1) {
      s = tick(s, i * 15_000);
    }
    expect(s.phase).toBe('running');
    expect(s.lap).toBe(2);
    expect(s.patternIndex).toBe(0);
  });

  it('3 周設定で 3 周完走 = finished', () => {
    let s = createEngine({ totalLaps: 3, startedAtMs: 0 });
    const totalSlots = 3 * 7;
    for (let i = 1; i <= totalSlots; i += 1) {
      s = tick(s, i * 15_000);
    }
    expect(s.phase).toBe('finished');
  });
});

describe('tick: finished では何もしない', () => {
  it('finished 状態で tick を呼んでも同じ状態を返す', () => {
    let s = createEngine({ totalLaps: 1, startedAtMs: 0 });
    s = abort(s);
    const next = tick(s, 100_000);
    expect(next).toBe(s);
  });
});

describe('currentPattern', () => {
  it('patternIndex 0 = vertical', () => {
    const s = createEngine({ totalLaps: 1, startedAtMs: 0 });
    expect(currentPattern(s)).toBe('vertical');
    expect(currentPatternIndex(s)).toBe(0);
  });

  it('patternIndex 1 = horizontal', () => {
    let s = createEngine({ totalLaps: 1, startedAtMs: 0 });
    s = tick(s, 15_000);
    expect(currentPattern(s)).toBe('horizontal');
    expect(currentPatternIndex(s)).toBe(1);
  });

  it('patternIndex 6 = bounce（最後のパターン）', () => {
    let s = createEngine({ totalLaps: 1, startedAtMs: 0 });
    for (let i = 1; i <= 6; i += 1) {
      s = tick(s, i * 15_000);
    }
    expect(currentPattern(s)).toBe('bounce');
  });
});

describe('patternElapsedMs / remainingMs', () => {
  it('開始直後は elapsed=0、remaining=15000', () => {
    const s = createEngine({ totalLaps: 1, startedAtMs: 1000 });
    expect(patternElapsedMs(s, 1000)).toBe(0);
    expect(remainingMs(s, 1000)).toBe(15_000);
  });

  it('5 秒経過で elapsed=5000、remaining=10000', () => {
    const s = createEngine({ totalLaps: 1, startedAtMs: 1000 });
    expect(patternElapsedMs(s, 6000)).toBe(5000);
    expect(remainingMs(s, 6000)).toBe(10_000);
  });

  it('finished 状態では elapsed=0、remaining=0', () => {
    let s = createEngine({ totalLaps: 1, startedAtMs: 0 });
    s = abort(s);
    expect(patternElapsedMs(s, 100_000)).toBe(0);
    expect(remainingMs(s, 100_000)).toBe(0);
  });
});

describe('sessionProgress', () => {
  it('開始直後は 0', () => {
    const s = createEngine({ totalLaps: 2, startedAtMs: 0 });
    expect(sessionProgress(s, 0)).toBeCloseTo(0, 5);
  });

  it('1 周中の半分 = 0.5', () => {
    let s = createEngine({ totalLaps: 1, startedAtMs: 0 });
    // 3.5 パターン目（中央 = 3.5/7）
    for (let i = 1; i <= 3; i += 1) {
      s = tick(s, i * 15_000);
    }
    // パターン 3 内 7.5 秒経過 = 3.5 / 7
    const t = 3 * 15_000 + 7_500;
    const p = sessionProgress(s, t);
    expect(p).toBeCloseTo(0.5, 1);
  });

  it('finished では 1', () => {
    let s = createEngine({ totalLaps: 1, startedAtMs: 0 });
    s = abort(s);
    expect(sessionProgress(s, 100)).toBe(1);
  });
});

describe('abort', () => {
  it('phase を finished に', () => {
    const s = createEngine({ totalLaps: 1, startedAtMs: 0 });
    const next = abort(s);
    expect(next.phase).toBe('finished');
  });

  it('既に finished なら同じ状態を返す', () => {
    let s = createEngine({ totalLaps: 1, startedAtMs: 0 });
    s = abort(s);
    expect(abort(s)).toBe(s);
  });
});

describe('patternChanged', () => {
  it('patternIndex が変わると true', () => {
    const a = createEngine({ totalLaps: 1, startedAtMs: 0 });
    const b = tick(a, 15_000);
    expect(patternChanged(a, b)).toBe(true);
  });

  it('lap が変わると true', () => {
    let s = createEngine({ totalLaps: 2, startedAtMs: 0 });
    const before = s;
    for (let i = 1; i <= 7; i += 1) {
      s = tick(s, i * 15_000);
    }
    expect(s.lap).toBe(2);
    expect(patternChanged(before, s)).toBe(true);
  });

  it('同じ参照なら false', () => {
    const s = createEngine({ totalLaps: 1, startedAtMs: 0 });
    expect(patternChanged(s, s)).toBe(false);
  });

  it('内容同じだが新オブジェクトでも、index/lap が同じなら false', () => {
    const a = createEngine({ totalLaps: 1, startedAtMs: 0 });
    const b = { ...a };
    expect(patternChanged(a, b)).toBe(false);
  });
});
