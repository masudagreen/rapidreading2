/**
 * Z 字読み engine（機能 7）のユニットテスト。
 */

import {
  FIXATION_COUNT_OPTIONS,
  abort,
  chunksToLines,
  createZReading,
  highlightPosition,
  isCompleted,
  lineDurationMs,
  progressRatio,
  remainingMs,
  start,
  totalDurationMs,
} from '@/modules/reading/z-reading/engine';

describe('z-reading engine', () => {
  describe('FIXATION_COUNT_OPTIONS', () => {
    it('2 と 3 の 2 種（仕様書 機能 7）', () => {
      expect(FIXATION_COUNT_OPTIONS).toEqual([2, 3]);
    });
  });

  describe('chunksToLines', () => {
    it('chunksPerLine ごとに行を構成', () => {
      const lines = chunksToLines(['a', 'b', 'c', 'd', 'e'], 2);
      expect(lines).toHaveLength(3);
      expect(lines[0]?.indices).toEqual([0, 1]);
      expect(lines[1]?.indices).toEqual([2, 3]);
      expect(lines[2]?.indices).toEqual([4]);
    });

    it('totalChars に文字数が入る', () => {
      const lines = chunksToLines(['ab', 'cde'], 4);
      expect(lines).toHaveLength(1);
      expect(lines[0]?.totalChars).toBe(5);
    });

    it('空配列は空', () => {
      expect(chunksToLines([], 2)).toEqual([]);
    });
  });

  describe('createZReading', () => {
    it('lines に分割されて初期化される', () => {
      const s = createZReading({
        chunks: ['a', 'b', 'c', 'd'],
        cpm: 600,
        fixationsPerLine: 2,
        chunksPerLine: 2,
      });
      expect(s.lines).toHaveLength(2);
      expect(s.fixationsPerLine).toBe(2);
      expect(s.finished).toBe(false);
    });

    it('chunks 空なら finished', () => {
      const s = createZReading({
        chunks: [],
        cpm: 600,
        fixationsPerLine: 2,
      });
      expect(s.finished).toBe(true);
    });
  });

  describe('lineDurationMs', () => {
    it('文字数 / cpm × 60000、最低 600ms', () => {
      // 10 文字 / 600 cpm = 1000ms
      expect(lineDurationMs({ indices: [], totalChars: 10 }, 600)).toBe(1000);
      // 1 文字 / 600 = 100ms → 600ms にクランプ
      expect(lineDurationMs({ indices: [], totalChars: 1 }, 600)).toBe(600);
    });

    it('cpm <= 0 で 1200ms', () => {
      expect(lineDurationMs({ indices: [], totalChars: 5 }, 0)).toBe(1200);
    });
  });

  describe('highlightPosition', () => {
    const mkState = () => {
      // 2 行 × 各 6 文字 = 600ms/line × 2 = 1200ms 全体
      const chunks = ['ab', 'cd', 'ef', 'gh', 'ij', 'kl'];
      return start(
        createZReading({
          chunks,
          cpm: 600,
          fixationsPerLine: 3,
          chunksPerLine: 3,
        }),
        0,
      );
    };

    it('開始直後は 1 行目の 1 番目の固定点', () => {
      const s = mkState();
      const pos = highlightPosition(s, 0);
      expect(pos).toEqual({ lineIndex: 0, fixationIndex: 0 });
    });

    it('行内中盤で 2 番目の固定点', () => {
      const s = mkState();
      // 1 行 600ms / 3 固定点 = 200ms/固定点
      const pos = highlightPosition(s, 250);
      expect(pos?.lineIndex).toBe(0);
      expect(pos?.fixationIndex).toBe(1);
    });

    it('1 行終了で次の行に進む', () => {
      const s = mkState();
      const pos = highlightPosition(s, 600);
      expect(pos?.lineIndex).toBe(1);
      expect(pos?.fixationIndex).toBe(0);
    });

    it('全完了で null', () => {
      const s = mkState();
      const pos = highlightPosition(s, 1300);
      expect(pos).toBeNull();
    });

    it('finished の状態では null', () => {
      const s = mkState();
      const aborted = abort(s);
      expect(highlightPosition(aborted, 0)).toBeNull();
    });
  });

  describe('isCompleted', () => {
    it('全行表示後に true', () => {
      const chunks = ['ab', 'cd'];
      // 1 行 4 文字 / 600 = 6.67ms → 600ms クランプ
      const s = start(
        createZReading({
          chunks,
          cpm: 600,
          fixationsPerLine: 2,
          chunksPerLine: 4,
        }),
        0,
      );
      expect(isCompleted(s, 0)).toBe(false);
      expect(isCompleted(s, 700)).toBe(true);
    });
  });

  describe('progressRatio / remainingMs', () => {
    it('開始直後 ratio=0、終了で 1', () => {
      const s = start(
        createZReading({
          chunks: ['ab', 'cd'],
          cpm: 600,
          fixationsPerLine: 2,
          chunksPerLine: 4,
        }),
        0,
      );
      const total = totalDurationMs(s);
      expect(progressRatio(s, 0)).toBe(0);
      expect(progressRatio(s, total)).toBe(1);
      expect(remainingMs(s, 0)).toBe(total);
      expect(remainingMs(s, total)).toBe(0);
    });
  });

  describe('abort', () => {
    it('finished=true', () => {
      const s = createZReading({
        chunks: ['a'],
        cpm: 600,
        fixationsPerLine: 2,
      });
      const a = abort(s);
      expect(a.finished).toBe(true);
    });
  });
});
