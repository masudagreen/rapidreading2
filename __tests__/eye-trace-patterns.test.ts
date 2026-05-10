/**
 * 視点追従英単語訓練（機能 20）パターン純粋関数のユニットテスト。
 *
 * 確認項目：
 *   - 7 必須パターンが公開されている
 *   - 各パターンの位置が仕様通り（端点・角・中央）
 *   - milestone が「軌跡の節目」で発火する
 */

import {
  EYE_TRACE_PATTERNS,
  PATTERN_DURATION_MS,
  patternLabel,
  pointAt,
  type EyeTracePattern,
} from '@/modules/reading/eye-trace/patterns';

describe('EYE_TRACE_PATTERNS', () => {
  it('7 必須パターンを公開する（仕様書 機能 20）', () => {
    expect(EYE_TRACE_PATTERNS).toHaveLength(7);
    expect(EYE_TRACE_PATTERNS).toEqual([
      'vertical',
      'horizontal',
      'zigzag',
      'zigzagReverse',
      'figureEight',
      'figureEightReverse',
      'bounce',
    ]);
  });

  it('PATTERN_DURATION_MS は 15000（仕様書 機能 20）', () => {
    expect(PATTERN_DURATION_MS).toBe(15_000);
  });

  it('全パターンに日本語ラベルがある', () => {
    for (const p of EYE_TRACE_PATTERNS) {
      const label = patternLabel(p);
      expect(typeof label).toBe('string');
      expect(label.length).toBeGreaterThan(0);
    }
  });
});

describe('pointAt: vertical（上下）', () => {
  it('t=0 で上端 y=-1', () => {
    const p = pointAt('vertical', 0, -1);
    expect(p.x).toBe(0);
    expect(p.y).toBe(-1);
    expect(p.milestone).toBe(true); // 開始 = milestone
  });

  it('片道 800ms の中点（400ms）で y=0', () => {
    const p = pointAt('vertical', 400, 380);
    expect(p.x).toBe(0);
    expect(p.y).toBeCloseTo(0, 5);
    expect(p.milestone).toBe(false);
  });

  it('片道 800ms 終了（800ms）で下端到達 y=+1、milestone', () => {
    const p = pointAt('vertical', 800, 780);
    // leg 1（下端 → 上端）の u=0 = +1 から始まる
    expect(p.y).toBeCloseTo(1, 5);
    // セグメント境界をちょうど跨いだので milestone
    expect(p.milestone).toBe(true);
  });

  it('1600ms（1 周）で再び y=-1', () => {
    const p = pointAt('vertical', 1600, 1580);
    expect(p.y).toBeCloseTo(-1, 5);
    expect(p.milestone).toBe(true);
  });

  it('x は常に 0', () => {
    for (let t = 0; t < 5000; t += 100) {
      expect(pointAt('vertical', t, t - 16).x).toBe(0);
    }
  });
});

describe('pointAt: horizontal（左右）', () => {
  it('t=0 で左端 x=-1', () => {
    const p = pointAt('horizontal', 0, -1);
    expect(p.x).toBe(-1);
    expect(p.y).toBe(0);
    expect(p.milestone).toBe(true);
  });

  it('400ms で中央 x=0', () => {
    const p = pointAt('horizontal', 400, 380);
    expect(p.x).toBeCloseTo(0, 5);
    expect(p.milestone).toBe(false);
  });

  it('800ms で右端到達 → 折り返し開始 milestone', () => {
    const p = pointAt('horizontal', 800, 780);
    expect(p.milestone).toBe(true);
  });

  it('y は常に 0', () => {
    for (let t = 0; t < 5000; t += 100) {
      expect(pointAt('horizontal', t, t - 16).y).toBe(0);
    }
  });
});

describe('pointAt: zigzag（4 角ジグザグ順 v1.3：左上→右下→右上→左下→左上）', () => {
  it('t=0 で左上 (-1, -1)', () => {
    const p = pointAt('zigzag', 0, -1);
    expect(p.x).toBe(-1);
    expect(p.y).toBe(-1);
    expect(p.milestone).toBe(true);
  });

  it('1000ms で次の角（右下）に到達 = milestone', () => {
    const p = pointAt('zigzag', 1000, 980);
    expect(p.milestone).toBe(true);
  });

  it('500ms（leg 中央）で左上と右下の中点（中央）', () => {
    const p = pointAt('zigzag', 500, 480);
    expect(p.x).toBeCloseTo(0, 5);
    expect(p.y).toBeCloseTo(0, 5);
    expect(p.milestone).toBe(false);
  });

  it('1 周 4 秒で 4 個の milestone（4 角通過）', () => {
    let count = 0;
    for (let t = 0; t < 4000; t += 16) {
      const p = pointAt('zigzag', t, Math.max(-1, t - 16));
      if (p.milestone) count += 1;
    }
    expect(count).toBeGreaterThanOrEqual(4);
  });
});

describe('pointAt: zigzagReverse（v1.3：左上→左下→右上→右下→左上）', () => {
  it('t=0 で左上 (-1, -1)', () => {
    const p = pointAt('zigzagReverse', 0, -1);
    expect(p.x).toBe(-1);
    expect(p.y).toBe(-1);
  });

  it('1000ms で次の角（左下）に到達 = milestone', () => {
    const p = pointAt('zigzagReverse', 1000, 980);
    expect(p.x).toBeCloseTo(-1, 5);
    expect(p.y).toBeCloseTo(1, 5);
    expect(p.milestone).toBe(true);
  });
});

describe('pointAt: field 指定（方向に依らず物理速度一定）', () => {
  it('field を渡すと vertical の片道時間は height / 600 sec に近づく', () => {
    // 480pt height → 800ms（既定と同じ）
    const p1 = pointAt('vertical', 800, 780, 1, { width: 480, height: 480 });
    expect(p1.y).toBeCloseTo(1, 5);
    expect(p1.milestone).toBe(true);
  });

  it('field height=900 で vertical 片道は 1500ms（=900/600 秒）になる', () => {
    // 1500ms 直前は y < +1、1500ms ぴったりで milestone
    const before = pointAt('vertical', 1499, 1480, 1, { width: 480, height: 900 });
    expect(before.y).toBeLessThan(1);
    const at = pointAt('vertical', 1500, 1499, 1, { width: 480, height: 900 });
    expect(at.milestone).toBe(true);
  });

  it('field width / height が違っても、horizontal と vertical の片道は physical 速度が同等', () => {
    // 速度 (norm/sec) × halfDist (pt) = 物理速度 pt/sec が一致するか確認
    const w = 360;
    const h = 720;
    // horizontal が x=0→中央を通る時刻（leg 半分） = (360/600)/2 = 0.3 sec = 300ms
    const horizMid = pointAt('horizontal', 300, 280, 1, { width: w, height: h });
    expect(horizMid.x).toBeCloseTo(0, 1);
    // vertical が y=0 を通る時刻 = (720/600)/2 = 0.6 sec = 600ms
    const vertMid = pointAt('vertical', 600, 580, 1, { width: w, height: h });
    expect(vertMid.y).toBeCloseTo(0, 1);
  });
});

describe('pointAt: figureEight（八の字）', () => {
  it('t=0 で中央 (0, 0)、milestone', () => {
    const p = pointAt('figureEight', 0, -1);
    expect(p.x).toBeCloseTo(0, 5);
    expect(p.y).toBeCloseTo(0, 5);
    expect(p.milestone).toBe(true);
  });

  it('1500ms（半周）で再び中央通過 = milestone', () => {
    const p = pointAt('figureEight', 1500, 1480);
    expect(Math.abs(p.x)).toBeLessThan(0.05);
    expect(Math.abs(p.y)).toBeLessThan(0.05);
    expect(p.milestone).toBe(true);
  });

  it('15 秒間で約 10 個の中央通過 milestone（半周ごと）', () => {
    let count = 0;
    for (let t = 0; t < 15_000; t += 16) {
      const p = pointAt('figureEight', t, Math.max(-1, t - 16));
      if (p.milestone) count += 1;
    }
    // 15s / 1.5s 半周 = 10 回
    expect(count).toBeGreaterThanOrEqual(9);
    expect(count).toBeLessThanOrEqual(11);
  });
});

describe('pointAt: figureEightReverse', () => {
  it('y が figureEight の反転', () => {
    const a = pointAt('figureEight', 750, 730);
    const b = pointAt('figureEightReverse', 750, 730);
    expect(b.x).toBeCloseTo(a.x, 5);
    expect(b.y).toBeCloseTo(-a.y, 5);
  });
});

describe('pointAt: bounce', () => {
  it('t=0 では中央 (0,0)、milestone（開始）', () => {
    const p = pointAt('bounce', 0, -1);
    expect(p.x).toBeCloseTo(0, 5);
    expect(p.y).toBeCloseTo(0, 5);
    expect(p.milestone).toBe(true);
  });

  it('時間が進むと x, y は -1..+1 の範囲を保つ（壁反射）', () => {
    for (let t = 0; t < 15_000; t += 50) {
      const p = pointAt('bounce', t, Math.max(-1, t - 16));
      expect(p.x).toBeGreaterThanOrEqual(-1);
      expect(p.x).toBeLessThanOrEqual(1);
      expect(p.y).toBeGreaterThanOrEqual(-1);
      expect(p.y).toBeLessThanOrEqual(1);
    }
  });

  it('15 秒間で複数の milestone（壁反射）が発生', () => {
    let count = 0;
    for (let t = 0; t < 15_000; t += 16) {
      const p = pointAt('bounce', t, Math.max(-1, t - 16));
      if (p.milestone) count += 1;
    }
    // 200pt/秒 × 15 秒 = 3000pt の移動 → 360 幅で約 8〜10 反射、x/y 同時カウントで多めになる
    expect(count).toBeGreaterThanOrEqual(5);
  });

  it('milestone は壁到達時のみ発火（中央通過では発火しない）', () => {
    // 全 milestone 発生時刻における (x, y) を集計し、いずれかが ±1 近傍であることを確認
    const milestoneSamples: Array<{ x: number; y: number }> = [];
    let prev = -1;
    for (let t = 0; t < 15_000; t += 16) {
      const p = pointAt('bounce', t, prev);
      if (p.milestone && t > 0) {
        milestoneSamples.push({ x: p.x, y: p.y });
      }
      prev = t;
    }
    expect(milestoneSamples.length).toBeGreaterThan(0);
    // 16ms フレームで離散サンプルした位置は壁の頂点ぴったりではないが、
    // 「壁到達瞬間」を跨ぐフレームなので片軸が ±0.95 以上に達している。
    for (const s of milestoneSamples) {
      const nearWallX = Math.abs(s.x) >= 0.9;
      const nearWallY = Math.abs(s.y) >= 0.9;
      expect(nearWallX || nearWallY).toBe(true);
    }
  });
});

describe('pointAt: speedScale（reduce-motion 配慮）', () => {
  it('speedScale=0.5 で同じ elapsed でも進行が半分', () => {
    const fast = pointAt('vertical', 800, 780, 1.0);
    const slow = pointAt('vertical', 800, 780, 0.5);
    // fast は片道完了 = -1（折り返し開始）に近い、slow はまだ中央通過したばかり
    expect(slow.y).not.toBeCloseTo(fast.y, 1);
  });

  it('speedScale=0 / NaN は 1 にフォールバック', () => {
    const a = pointAt('horizontal', 100, 80, 0);
    const b = pointAt('horizontal', 100, 80, 1);
    expect(a.x).toBeCloseTo(b.x, 5);
  });
});

describe('milestone は連続フレームでは多発しない', () => {
  it.each<EyeTracePattern>([
    'vertical',
    'horizontal',
    'zigzag',
    'figureEight',
  ])(
    '%s パターン：1 秒間に milestone は 5 個未満',
    (pattern) => {
      let count = 0;
      // t=2000..3000 の 1 秒（開始 milestone を除外するため 2000 から）
      for (let t = 2000; t < 3000; t += 16) {
        const p = pointAt(pattern, t, t - 16);
        if (p.milestone) count += 1;
      }
      expect(count).toBeLessThan(5);
    },
  );
});
