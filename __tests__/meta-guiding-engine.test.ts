/**
 * メタガイディング engine（機能 3）のユニットテスト。
 */

import {
  abort,
  chunkCountForWidthLines,
  createMetaGuiding,
  guidePosition,
  highlightRange,
  isCompleted,
  progressRatio,
  remainingMs,
  start,
  totalDurationMs,
} from '@/modules/reading/meta-guiding/engine';

describe('meta-guiding engine', () => {
  describe('chunkCountForWidthLines', () => {
    it('1 行 = 3 文節、2 行 = 6 文節、3 行 = 9 文節', () => {
      expect(chunkCountForWidthLines(1)).toBe(3);
      expect(chunkCountForWidthLines(2)).toBe(6);
      expect(chunkCountForWidthLines(3)).toBe(9);
    });
  });

  describe('createMetaGuiding', () => {
    it('初期状態：startedAtMs=0、finished=false', () => {
      const s = createMetaGuiding({ chunks: ['a', 'b'], cpm: 300 });
      expect(s.startedAtMs).toBe(0);
      expect(s.finished).toBe(false);
      expect(s.cpm).toBe(300);
      expect(s.highlightChunkCount).toBe(3);
    });

    it('highlightChunkCount を上書きできる', () => {
      const s = createMetaGuiding({
        chunks: ['a'],
        cpm: 300,
        highlightChunkCount: 6,
      });
      expect(s.highlightChunkCount).toBe(6);
    });

    it('highlightChunkCount は最低 1 にクランプ', () => {
      const s = createMetaGuiding({
        chunks: ['a'],
        cpm: 300,
        highlightChunkCount: 0,
      });
      expect(s.highlightChunkCount).toBe(1);
    });
  });

  describe('start', () => {
    it('startedAtMs に nowMs を設定', () => {
      const s = start(createMetaGuiding({ chunks: ['a'], cpm: 300 }), 1234);
      expect(s.startedAtMs).toBe(1234);
    });
  });

  describe('guidePosition', () => {
    // CPM 600 = 10 文字/秒。文節「あいう」(3 字)= 300ms
    const chunks = ['あいう', 'えおか', 'きくけ']; // 9 文字

    it('開始直後 = 0', () => {
      const s = start(createMetaGuiding({ chunks, cpm: 600 }), 0);
      expect(guidePosition(s, 0)).toBe(0);
    });

    it('1 文節分（300ms）経過で 1.0', () => {
      const s = start(createMetaGuiding({ chunks, cpm: 600 }), 0);
      expect(guidePosition(s, 300)).toBeCloseTo(1, 5);
    });

    it('文節の途中（150ms）で 0.5', () => {
      const s = start(createMetaGuiding({ chunks, cpm: 600 }), 0);
      expect(guidePosition(s, 150)).toBeCloseTo(0.5, 5);
    });

    it('全文経過後は chunks.length 以上にならない', () => {
      const s = start(createMetaGuiding({ chunks, cpm: 600 }), 0);
      expect(guidePosition(s, 999_999)).toBe(chunks.length);
    });

    it('cpm <= 0 では 0', () => {
      const s = start(createMetaGuiding({ chunks, cpm: 0 }), 0);
      expect(guidePosition(s, 1000)).toBe(0);
    });

    it('CPM の変更でガイド速度が反映される（受け入れ基準）', () => {
      const slow = start(createMetaGuiding({ chunks, cpm: 300 }), 0);
      const fast = start(createMetaGuiding({ chunks, cpm: 900 }), 0);
      expect(guidePosition(fast, 200)).toBeGreaterThan(
        guidePosition(slow, 200),
      );
    });
  });

  describe('highlightRange', () => {
    const chunks = ['ab', 'cd', 'ef', 'gh', 'ij']; // 各 2 文字 = 10 文字

    it('開始直後は [0, highlightChunkCount)', () => {
      const s = start(
        createMetaGuiding({ chunks, cpm: 600, highlightChunkCount: 2 }),
        0,
      );
      const r = highlightRange(s, 0);
      expect(r).toEqual({ start: 0, end: 2 });
    });

    it('進行に伴って範囲が下にずれる', () => {
      // CPM 600 = 10 文字/秒。1 文節 2 文字 = 200ms
      const s = start(
        createMetaGuiding({ chunks, cpm: 600, highlightChunkCount: 2 }),
        0,
      );
      const r = highlightRange(s, 250); // 1.25 文節進行
      expect(r.start).toBe(1);
      expect(r.end).toBe(3);
    });

    it('末尾は chunks.length を超えない', () => {
      const s = start(
        createMetaGuiding({ chunks, cpm: 600, highlightChunkCount: 5 }),
        0,
      );
      const r = highlightRange(s, 999_999);
      expect(r.start).toBeLessThanOrEqual(chunks.length);
      expect(r.end).toBeLessThanOrEqual(chunks.length);
    });
  });

  describe('isCompleted', () => {
    const chunks = ['ab', 'cd']; // 4 文字

    it('開始直後は false', () => {
      const s = start(createMetaGuiding({ chunks, cpm: 600 }), 0);
      expect(isCompleted(s, 0)).toBe(false);
    });

    it('全文時間経過で true', () => {
      const s = start(createMetaGuiding({ chunks, cpm: 600 }), 0);
      // 4 文字 / 600 cpm = 0.4 秒 = 400ms
      expect(isCompleted(s, 500)).toBe(true);
    });

    it('abort 後は常に true', () => {
      const s = start(createMetaGuiding({ chunks, cpm: 600 }), 0);
      const aborted = abort(s);
      expect(isCompleted(aborted, 0)).toBe(true);
    });
  });

  describe('remainingMs / totalDurationMs', () => {
    const chunks = ['あいう', 'えおか']; // 6 文字

    it('CPM 600 で全 600ms', () => {
      const s = start(createMetaGuiding({ chunks, cpm: 600 }), 0);
      expect(totalDurationMs(s)).toBeCloseTo(600);
      expect(remainingMs(s, 0)).toBeCloseTo(600);
      expect(remainingMs(s, 300)).toBeCloseTo(300);
      expect(remainingMs(s, 600)).toBeCloseTo(0);
      expect(remainingMs(s, 999_999)).toBe(0);
    });

    it('finished では 0', () => {
      const s = start(createMetaGuiding({ chunks, cpm: 600 }), 0);
      const a = abort(s);
      expect(remainingMs(a, 0)).toBe(0);
    });
  });

  describe('progressRatio', () => {
    it('0..1 の範囲で進む', () => {
      const chunks = ['ab', 'cd']; // 4 文字
      const s = start(createMetaGuiding({ chunks, cpm: 600 }), 0);
      expect(progressRatio(s, 0)).toBe(0);
      expect(progressRatio(s, 200)).toBeCloseTo(0.5);
      expect(progressRatio(s, 400)).toBe(1);
      expect(progressRatio(s, 999_999)).toBe(1);
    });
  });
});
