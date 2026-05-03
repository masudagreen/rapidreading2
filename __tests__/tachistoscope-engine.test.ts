/**
 * タキストスコープ engine（機能 5）のユニットテスト。
 *
 * - blank → flash → blank → ... → finished の遷移
 * - 受け入れ基準：表示時間 0.1〜0.5 秒選択、出題数 10/20/30
 * - extractShortWordsFromJapanese / pickTachistItems の純関数
 */

import {
  DEFAULT_BLANK_MS,
  FLASH_MS_OPTIONS,
  ROUND_COUNT_OPTIONS,
  abortTachist,
  createTachist,
  currentItem,
  extractShortWordsFromJapanese,
  pickTachistItems,
  progressRatio,
  remaining,
  tickTachist,
} from '@/modules/reading/tachistoscope/engine';

describe('tachistoscope engine', () => {
  describe('FLASH_MS_OPTIONS', () => {
    it('0.1 / 0.2 / 0.3 / 0.5 秒の 4 種類（仕様書 機能 5）', () => {
      expect(FLASH_MS_OPTIONS).toEqual([100, 200, 300, 500]);
    });
  });

  describe('ROUND_COUNT_OPTIONS', () => {
    it('10 / 20 / 30 の 3 種類（仕様書 機能 5）', () => {
      expect(ROUND_COUNT_OPTIONS).toEqual([10, 20, 30]);
    });
  });

  describe('createTachist', () => {
    it('items 配列があれば最初は blank フェーズ', () => {
      const s = createTachist({
        items: ['abandon', 'achieve'],
        flashMs: 200,
      });
      expect(s.phase).toBe('blank');
      expect(s.index).toBe(0);
      expect(s.items).toHaveLength(2);
      expect(s.flashMs).toBe(200);
      expect(s.blankMs).toBe(DEFAULT_BLANK_MS);
    });

    it('items が空なら最初から finished', () => {
      const s = createTachist({ items: [], flashMs: 200 });
      expect(s.phase).toBe('finished');
    });

    it('blankMs を上書きできる', () => {
      const s = createTachist({ items: ['a'], flashMs: 200, blankMs: 1000 });
      expect(s.blankMs).toBe(1000);
    });
  });

  describe('tickTachist', () => {
    const items = ['cat', 'dog', 'bird'];

    it('blank 中で blankMs 未満は変化なし', () => {
      const s0 = createTachist({ items, flashMs: 200, blankMs: 700, startedAtMs: 0 });
      const s1 = tickTachist(s0, 500);
      expect(s1).toBe(s0);
      expect(s1.phase).toBe('blank');
    });

    it('blank → blankMs 経過で flash に遷移、index は据え置き', () => {
      const s0 = createTachist({ items, flashMs: 200, blankMs: 700, startedAtMs: 0 });
      const s1 = tickTachist(s0, 700);
      expect(s1.phase).toBe('flash');
      expect(s1.index).toBe(0);
      expect(currentItem(s1)).toBe('cat');
    });

    it('flash → flashMs 経過で次語の blank に遷移', () => {
      const s0 = createTachist({ items, flashMs: 200, blankMs: 700, startedAtMs: 0 });
      const flash = tickTachist(s0, 700);
      const next = tickTachist(flash, 700 + 200);
      expect(next.phase).toBe('blank');
      expect(next.index).toBe(1);
    });

    it('全語完了で finished', () => {
      const s0 = createTachist({ items, flashMs: 200, blankMs: 100, startedAtMs: 0 });
      // 1 周期 = blank(100) + flash(200) = 300ms
      // 3 語完了 = 900ms
      const done = tickTachist(s0, 1000);
      expect(done.phase).toBe('finished');
      expect(done.index).toBe(3);
    });

    it('フレームが飛んでも複数遷移を一度に処理できる', () => {
      const s0 = createTachist({ items, flashMs: 200, blankMs: 100, startedAtMs: 0 });
      // 1 周期 300ms。750ms = 2 語目の flash 中
      const s1 = tickTachist(s0, 750);
      expect(s1.phase).toBe('flash');
      expect(s1.index).toBe(2);
    });

    it('finished からは変化しない', () => {
      const s0 = createTachist({ items: ['x'], flashMs: 100, blankMs: 100, startedAtMs: 0 });
      const done = tickTachist(s0, 999_999);
      const again = tickTachist(done, 999_999 + 100);
      expect(again).toBe(done);
    });
  });

  describe('currentItem / remaining / progressRatio', () => {
    it('blank 中は currentItem === undefined', () => {
      const s = createTachist({ items: ['a'], flashMs: 200, startedAtMs: 0 });
      expect(currentItem(s)).toBeUndefined();
    });

    it('flash 中は対応する語', () => {
      const s = createTachist({ items: ['a', 'b'], flashMs: 200, blankMs: 100, startedAtMs: 0 });
      const flash = tickTachist(s, 100);
      expect(currentItem(flash)).toBe('a');
    });

    it('remaining は items.length - index', () => {
      const s = createTachist({ items: ['a', 'b', 'c'], flashMs: 100, blankMs: 100, startedAtMs: 0 });
      expect(remaining(s)).toBe(3);
      const after2 = tickTachist(s, 410); // 2 語完了 = 400ms 過ぎ
      expect(after2.index).toBe(2);
      expect(remaining(after2)).toBe(1);
    });

    it('progressRatio は 0..1', () => {
      const s = createTachist({ items: ['a', 'b'], flashMs: 100, blankMs: 100, startedAtMs: 0 });
      expect(progressRatio(s)).toBe(0);
      const done = tickTachist(s, 500);
      expect(progressRatio(done)).toBe(1);
    });
  });

  describe('abortTachist', () => {
    it('phase=finished、index=items.length', () => {
      const s = createTachist({ items: ['a', 'b'], flashMs: 200, startedAtMs: 0 });
      const aborted = abortTachist(s);
      expect(aborted.phase).toBe('finished');
      expect(aborted.index).toBe(2);
    });
  });
});

describe('extractShortWordsFromJapanese', () => {
  it('句読点で語が区切られる', () => {
    const out = extractShortWordsFromJapanese('猫は、犬と遊ぶ。');
    // 「猫は」「犬と遊ぶ」が候補。後者は 5 文字以下
    expect(out).toContain('猫は');
    expect(out).toContain('犬と遊ぶ');
  });

  it('5 文字を超える語は分割される', () => {
    const out = extractShortWordsFromJapanese('あいうえおかきくけこ。', 5);
    // 「あいうえお」「かきくけこ」に分割される
    expect(out).toContain('あいうえお');
    expect(out).toContain('かきくけこ');
  });

  it('5 文字以内の語のみ返す', () => {
    const out = extractShortWordsFromJapanese('短い。', 5);
    expect(out).toEqual(['短い']);
  });

  it('空文字 / null 安全', () => {
    expect(extractShortWordsFromJapanese('')).toEqual([]);
  });

  it('連続句読点でも空文字を返さない', () => {
    const out = extractShortWordsFromJapanese('、、犬。');
    expect(out).toEqual(['犬']);
  });
});

describe('pickTachistItems', () => {
  it('count を超えない', () => {
    const out = pickTachistItems(['a', 'b', 'c'], 2);
    expect(out).toHaveLength(2);
  });

  it('プールが count より少なければプール全件', () => {
    const out = pickTachistItems(['a'], 5);
    expect(out).toEqual(['a']);
  });

  it('seed 化された乱数で決定論的に動作', () => {
    let seed = 0;
    const det = (): number => {
      seed = (seed * 9301 + 49297) % 233280;
      return seed / 233280;
    };
    const a = pickTachistItems(['a', 'b', 'c', 'd', 'e'], 3, det);
    seed = 0;
    const b = pickTachistItems(['a', 'b', 'c', 'd', 'e'], 3, det);
    expect(a).toEqual(b);
  });

  it('count=0 で空配列', () => {
    expect(pickTachistItems(['a', 'b'], 0)).toEqual([]);
  });

  it('全要素ユニーク（重複しない）', () => {
    const out = pickTachistItems(['a', 'b', 'c', 'd', 'e'], 5);
    expect(new Set(out).size).toBe(5);
  });
});
