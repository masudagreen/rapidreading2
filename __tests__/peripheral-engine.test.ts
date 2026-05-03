/**
 * 視幅拡大 engine（機能 4）のユニットテスト。
 */

import {
  PERIPHERAL_WIDTH_OPTIONS,
  abortPeripheral,
  createPeripheral,
  currentPair,
  pairDurationMs,
  pairLength,
  progressRatio,
  remainingMs,
  splitToPairs,
  tickPeripheral,
  totalDurationMs,
} from '@/modules/reading/peripheral/engine';

describe('peripheral engine', () => {
  describe('PERIPHERAL_WIDTH_OPTIONS', () => {
    it('視幅 2/3/4/5 の 4 種（仕様書 機能 4）', () => {
      expect(PERIPHERAL_WIDTH_OPTIONS).toEqual([2, 3, 4, 5]);
    });
  });

  describe('splitToPairs', () => {
    it('視幅 2 で各ペア左 1 + 右 1', () => {
      const pairs = splitToPairs(['a', 'b', 'c', 'd'], 2);
      expect(pairs).toHaveLength(2);
      expect(pairs[0]).toEqual({ left: ['a'], right: ['b'] });
      expect(pairs[1]).toEqual({ left: ['c'], right: ['d'] });
    });

    it('視幅 3 で左 2 + 右 1', () => {
      const pairs = splitToPairs(['a', 'b', 'c', 'd', 'e', 'f'], 3);
      // 視幅 3 → halfLeft=2, halfRight=1
      expect(pairs).toHaveLength(2);
      expect(pairs[0]).toEqual({ left: ['a', 'b'], right: ['c'] });
      expect(pairs[1]).toEqual({ left: ['d', 'e'], right: ['f'] });
    });

    it('視幅 4 で左 2 + 右 2', () => {
      const pairs = splitToPairs(['a', 'b', 'c', 'd'], 4);
      expect(pairs).toHaveLength(1);
      expect(pairs[0]).toEqual({ left: ['a', 'b'], right: ['c', 'd'] });
    });

    it('視幅 5 で左 3 + 右 2', () => {
      const pairs = splitToPairs(['a', 'b', 'c', 'd', 'e'], 5);
      expect(pairs).toHaveLength(1);
      expect(pairs[0]).toEqual({ left: ['a', 'b', 'c'], right: ['d', 'e'] });
    });

    it('末尾で文節が足りない場合は短いペアになる', () => {
      const pairs = splitToPairs(['a', 'b', 'c'], 4);
      expect(pairs).toHaveLength(1);
      expect(pairs[0]).toEqual({ left: ['a', 'b'], right: ['c'] });
    });

    it('空配列は空ペア', () => {
      expect(splitToPairs([], 2)).toEqual([]);
    });
  });

  describe('pairLength / pairDurationMs', () => {
    it('左右の合計文字数を返す', () => {
      const p = { left: ['ab', 'cd'], right: ['ef'] };
      expect(pairLength(p)).toBe(6);
    });

    it('空ペアでも最低 1 を返す（除算ゼロ回避）', () => {
      expect(pairLength({ left: [], right: [] })).toBe(1);
    });

    it('表示時間 = 文字数 / cpm × 60000、最低 350ms', () => {
      const p = { left: ['長い文'], right: ['短い'] }; // 5 文字
      // 5 / 600 * 60000 = 500ms
      expect(pairDurationMs(p, 600)).toBe(500);
      // 1000 cpm では 300ms 計算 → 350ms にクランプ
      expect(pairDurationMs(p, 1000)).toBe(350);
    });

    it('cpm <= 0 では 600ms', () => {
      const p = { left: ['a'], right: ['b'] };
      expect(pairDurationMs(p, 0)).toBe(600);
    });
  });

  describe('createPeripheral', () => {
    it('chunks から pairs を生成、index=0', () => {
      const s = createPeripheral({
        chunks: ['a', 'b', 'c', 'd'],
        cpm: 600,
        width: 2,
      });
      expect(s.pairs).toHaveLength(2);
      expect(s.index).toBe(0);
      expect(s.finished).toBe(false);
    });

    it('chunks 空なら finished', () => {
      const s = createPeripheral({ chunks: [], cpm: 600, width: 2 });
      expect(s.finished).toBe(true);
    });
  });

  describe('tickPeripheral', () => {
    const chunks = ['ab', 'cd', 'ef', 'gh']; // 視幅 2 → 2 ペア
    // 各ペア 4 文字。CPM 600 = 400ms/ペア。最低 350ms クランプは超えるので 400ms

    it('表示時間未満は変化なし', () => {
      const s0 = createPeripheral({ chunks, cpm: 600, width: 2, startedAtMs: 0 });
      const s1 = tickPeripheral(s0, 200);
      expect(s1).toBe(s0);
    });

    it('表示時間経過で次ペアへ', () => {
      const s0 = createPeripheral({ chunks, cpm: 600, width: 2, startedAtMs: 0 });
      const s1 = tickPeripheral(s0, 400);
      expect(s1.index).toBe(1);
    });

    it('全ペア完了で finished', () => {
      const s0 = createPeripheral({ chunks, cpm: 600, width: 2, startedAtMs: 0 });
      const s1 = tickPeripheral(s0, 1000);
      expect(s1.finished).toBe(true);
    });
  });

  describe('currentPair', () => {
    it('finished では undefined', () => {
      const s = createPeripheral({ chunks: ['a', 'b'], cpm: 600, width: 2, startedAtMs: 0 });
      const done = abortPeripheral(s);
      expect(currentPair(done)).toBeUndefined();
    });

    it('実行中はペアを返す', () => {
      const s = createPeripheral({ chunks: ['a', 'b', 'c', 'd'], cpm: 600, width: 2 });
      expect(currentPair(s)).toEqual({ left: ['a'], right: ['b'] });
    });
  });

  describe('progressRatio / remainingMs', () => {
    it('全完了で ratio=1', () => {
      const s = createPeripheral({ chunks: ['a', 'b'], cpm: 600, width: 2, startedAtMs: 0 });
      const done = abortPeripheral(s);
      expect(progressRatio(done, 0)).toBe(1);
      expect(remainingMs(done, 0)).toBe(0);
    });

    it('開始直後は ratio=0、remainingMs=total', () => {
      const s = createPeripheral({
        chunks: ['ab', 'cd'],
        cpm: 600,
        width: 2,
        startedAtMs: 0,
      });
      // 1 ペア = 4 文字 / 600 * 60000 = 400ms
      expect(progressRatio(s, 0)).toBe(0);
      expect(remainingMs(s, 0)).toBe(totalDurationMs(s.pairs, s.cpm));
    });
  });

  describe('abortPeripheral', () => {
    it('finished=true、index=pairs.length', () => {
      const s = createPeripheral({
        chunks: ['ab', 'cd', 'ef'],
        cpm: 600,
        width: 2,
      });
      const aborted = abortPeripheral(s);
      expect(aborted.finished).toBe(true);
      expect(aborted.index).toBe(s.pairs.length);
    });
  });
});
