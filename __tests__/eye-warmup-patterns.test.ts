/**
 * 眼筋トレーニング パターン純粋関数（機能 6）のユニットテスト。
 *
 * 軌道の正しさ + セット遷移ロジックを検証。View に依存しない純粋関数のため
 * 60fps 性能やアニメーションの滑らかさは別途 E2E / 視覚で確認する。
 */

import {
  EYE_PATTERNS,
  REST_DURATION_MS,
  SET_DURATION_MS,
  abortEye,
  advanceEye,
  createEyeRun,
  periodMs,
  phaseRemainingMs,
  pointAt,
  tFromElapsed,
} from '@/modules/reading/eye-warmup/patterns';

describe('eye-warmup patterns', () => {
  describe('EYE_PATTERNS', () => {
    it('4 種類のパターンを公開する（仕様書 機能 6）', () => {
      expect(EYE_PATTERNS).toHaveLength(4);
      expect(EYE_PATTERNS).toEqual(
        expect.arrayContaining(['vertical', 'horizontal', 'diagonal', 'circular']),
      );
    });
  });

  describe('periodMs', () => {
    it('vertical / horizontal / circular は 6 秒、diagonal は 8 秒（screens.md 6.2）', () => {
      expect(periodMs('vertical')).toBe(6000);
      expect(periodMs('horizontal')).toBe(6000);
      expect(periodMs('circular')).toBe(6000);
      expect(periodMs('diagonal')).toBe(8000);
    });
  });

  describe('pointAt: vertical', () => {
    it('t=0 で上端 (0, -1)、t=0.5 で下端 (0, +1)、t=1 で上端に戻る', () => {
      expect(pointAt('vertical', 0)).toEqual({ x: 0, y: -1 });
      expect(pointAt('vertical', 0.5)).toEqual({ x: 0, y: 1 });
      // 1.0 は mod 1 で 0 と等価
      expect(pointAt('vertical', 1)).toEqual({ x: 0, y: -1 });
    });

    it('x は常に 0（左右にぶれない）', () => {
      for (let i = 0; i < 10; i += 1) {
        expect(pointAt('vertical', i / 10).x).toBe(0);
      }
    });
  });

  describe('pointAt: horizontal', () => {
    it('t=0 で左端、t=0.5 で右端、t=1 で左端', () => {
      expect(pointAt('horizontal', 0)).toEqual({ x: -1, y: 0 });
      expect(pointAt('horizontal', 0.5)).toEqual({ x: 1, y: 0 });
      expect(pointAt('horizontal', 1)).toEqual({ x: -1, y: 0 });
    });

    it('y は常に 0（上下にぶれない）', () => {
      for (let i = 0; i < 10; i += 1) {
        expect(pointAt('horizontal', i / 10).y).toBe(0);
      }
    });
  });

  describe('pointAt: diagonal', () => {
    it('前半は左上 → 右下、後半は右上 → 左下', () => {
      expect(pointAt('diagonal', 0)).toEqual({ x: -1, y: -1 });
      // 前半中央は中央
      const quarter = pointAt('diagonal', 0.25);
      expect(quarter.x).toBeCloseTo(0);
      expect(quarter.y).toBeCloseTo(0);
      expect(pointAt('diagonal', 0.5)).toEqual({ x: 1, y: 1 });
      // 後半開始（右上、t=0.5+ で (1, -1) スタート）
      const half = pointAt('diagonal', 0.5 + 1e-9);
      expect(half.x).toBeCloseTo(1, 3);
      expect(half.y).toBeCloseTo(-1, 3);
      // 後半中央
      const threeQuarter = pointAt('diagonal', 0.75);
      expect(threeQuarter.x).toBeCloseTo(0);
      expect(threeQuarter.y).toBeCloseTo(0);
    });
  });

  describe('pointAt: circular', () => {
    it('t=0 で右側 (cos0=1)、t=0.25 で下端 (sin90=1)、t=0.5 で左端', () => {
      const start = pointAt('circular', 0);
      expect(start.x).toBeCloseTo(0.9);
      expect(start.y).toBeCloseTo(0);
      const right = pointAt('circular', 0.25);
      expect(right.x).toBeCloseTo(0);
      expect(right.y).toBeCloseTo(0.7);
      const opposite = pointAt('circular', 0.5);
      expect(opposite.x).toBeCloseTo(-0.9);
      expect(opposite.y).toBeCloseTo(0);
    });

    it('座標は楕円範囲内 (|x|<=0.9, |y|<=0.7)', () => {
      for (let i = 0; i < 100; i += 1) {
        const { x, y } = pointAt('circular', i / 100);
        expect(Math.abs(x)).toBeLessThanOrEqual(0.9 + 1e-9);
        expect(Math.abs(y)).toBeLessThanOrEqual(0.7 + 1e-9);
      }
    });
  });

  describe('pointAt: 周期外の入力', () => {
    it('負の t / 1 を超える t も正規化される', () => {
      expect(pointAt('vertical', -0.5)).toEqual(pointAt('vertical', 0.5));
      expect(pointAt('vertical', 2.25)).toEqual(pointAt('vertical', 0.25));
    });
  });

  describe('tFromElapsed', () => {
    it('elapsed 0ms → t=0', () => {
      expect(tFromElapsed('vertical', 0)).toBe(0);
    });
    it('elapsed = 1 周期 → t=0（mod）', () => {
      expect(tFromElapsed('vertical', 6000)).toBe(0);
    });
    it('elapsed = 半周期 → t=0.5', () => {
      expect(tFromElapsed('vertical', 3000)).toBeCloseTo(0.5);
    });
    it('diagonal は 8 秒周期', () => {
      expect(tFromElapsed('diagonal', 4000)).toBeCloseTo(0.5);
      expect(tFromElapsed('diagonal', 8000)).toBe(0);
    });
  });
});

describe('eye-warmup run state', () => {
  describe('createEyeRun', () => {
    it('totalSets=3 で初期状態は setIndex=1 / running', () => {
      const s = createEyeRun(3, 1000);
      expect(s.setIndex).toBe(1);
      expect(s.totalSets).toBe(3);
      expect(s.phase).toBe('running');
      expect(s.phaseStartedAtMs).toBe(1000);
    });

    it('totalSets が 0 以下なら 1 にクランプ', () => {
      expect(createEyeRun(0, 0).totalSets).toBe(1);
      expect(createEyeRun(-5, 0).totalSets).toBe(1);
    });
  });

  describe('advanceEye', () => {
    it('30 秒未満は phase 変化なし', () => {
      const s0 = createEyeRun(3, 0);
      const s1 = advanceEye(s0, 29_000);
      expect(s1).toBe(s0); // 同じ参照（純関数最適化）
    });

    it('30 秒経過で running → resting に遷移', () => {
      const s0 = createEyeRun(3, 0);
      const s1 = advanceEye(s0, 30_000);
      expect(s1.phase).toBe('resting');
      expect(s1.setIndex).toBe(1);
      expect(s1.phaseStartedAtMs).toBe(30_000);
    });

    it('resting 5 秒経過で次セット running に遷移', () => {
      const s0 = createEyeRun(3, 0);
      const s1 = advanceEye(s0, 30_000); // resting
      const s2 = advanceEye(s1, 30_000 + 5_000); // running set 2
      expect(s2.phase).toBe('running');
      expect(s2.setIndex).toBe(2);
      expect(s2.phaseStartedAtMs).toBe(35_000);
    });

    it('最終セット完了で finished に直接遷移（resting なし）', () => {
      const s0 = createEyeRun(2, 0);
      let s = s0;
      // セット 1 完了 → resting
      s = advanceEye(s, 30_000);
      expect(s.phase).toBe('resting');
      // 休憩終わり → セット 2
      s = advanceEye(s, 35_000);
      expect(s.phase).toBe('running');
      expect(s.setIndex).toBe(2);
      // セット 2 完了 → finished
      s = advanceEye(s, 65_000);
      expect(s.phase).toBe('finished');
    });

    it('1 セットだけの場合は完了で即 finished', () => {
      const s0 = createEyeRun(1, 0);
      const s1 = advanceEye(s0, 30_000);
      expect(s1.phase).toBe('finished');
    });

    it('finished 状態は変化しない（idempotent）', () => {
      const s0 = createEyeRun(1, 0);
      const finished = advanceEye(s0, SET_DURATION_MS);
      const again = advanceEye(finished, SET_DURATION_MS + 100);
      expect(again).toBe(finished);
    });
  });

  describe('phaseRemainingMs', () => {
    it('running 開始直後は 30 秒残り', () => {
      const s = createEyeRun(3, 0);
      expect(phaseRemainingMs(s, 0)).toBe(SET_DURATION_MS);
    });

    it('running 半分経過で 15 秒残り', () => {
      const s = createEyeRun(3, 0);
      expect(phaseRemainingMs(s, 15_000)).toBe(SET_DURATION_MS - 15_000);
    });

    it('resting 中は 5 秒基準', () => {
      const s0 = createEyeRun(3, 0);
      const resting = advanceEye(s0, 30_000);
      expect(phaseRemainingMs(resting, 30_000)).toBe(REST_DURATION_MS);
      expect(phaseRemainingMs(resting, 32_000)).toBe(REST_DURATION_MS - 2_000);
    });

    it('finished では 0', () => {
      const s = createEyeRun(1, 0);
      const f = advanceEye(s, SET_DURATION_MS);
      expect(phaseRemainingMs(f, 999_999)).toBe(0);
    });
  });

  describe('abortEye', () => {
    it('phase を finished に上書きする', () => {
      const s = createEyeRun(3, 0);
      const aborted = abortEye(s);
      expect(aborted.phase).toBe('finished');
      expect(aborted.setIndex).toBe(1);
    });
  });
});
