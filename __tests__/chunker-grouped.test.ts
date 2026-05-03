/**
 * チャンク読み（機能 2）用の N 文節グルーピングのテスト。
 *
 * 検証要件：
 * - groupSize=2,3,4,5 で正しくグループ化される
 * - 末尾の余り（< groupSize）はそのまま 1 グループとして含める
 * - 空文字列は空配列
 * - groupSize<=0 は 1 にフォールバック
 * - groupSize=1 は chunkJapanese と同じ結果
 * - グループ内は半角スペースで連結（screens.md 4.2 の「区切りが見える」原則）
 */

import { chunkJapanese, chunkJapaneseGrouped } from '@/modules/reading/rsvp/chunker';

describe('chunkJapaneseGrouped', () => {
  test('空文字列は空配列を返す', () => {
    expect(chunkJapaneseGrouped('', 3)).toEqual([]);
  });

  test('groupSize=1 は chunkJapanese と同じ結果', () => {
    const text = '主人は時々酒を飲む。';
    const base = chunkJapanese(text);
    expect(chunkJapaneseGrouped(text, 1)).toEqual(base);
  });

  test('groupSize=2 は 2 文節ずつまとめられる', () => {
    const text = '主人は時々酒を飲む。';
    const base = chunkJapanese(text);
    const grouped = chunkJapaneseGrouped(text, 2);
    expect(grouped.length).toBe(Math.ceil(base.length / 2));
    // すべてのグループはスペース連結 → 元の base に復元できる
    const joined = grouped.flatMap((g) => g.split(' ')).join('');
    expect(joined).toBe(base.join(''));
  });

  test('groupSize=3 で 3 文節ずつまとめられる（末尾の余りは短いグループ）', () => {
    const text = '彼は走り、彼女は歩いた。私たちは飛んだ。';
    const base = chunkJapanese(text);
    const grouped = chunkJapaneseGrouped(text, 3);
    expect(grouped.length).toBe(Math.ceil(base.length / 3));
  });

  test('groupSize=4 でも join したら base と等しい（区切りスペース除外）', () => {
    const text = '親譲りの無鉄砲で小供の時から損ばかりしている。';
    const base = chunkJapanese(text);
    const grouped = chunkJapaneseGrouped(text, 4);
    const recovered = grouped.flatMap((g) => g.split(' ')).join('');
    expect(recovered).toBe(base.join(''));
  });

  test('groupSize=5 でグループサイズが文節数を超えても全文を含む 1 グループになる', () => {
    const text = '吾輩は猫だ。';
    const base = chunkJapanese(text);
    if (base.length < 5) {
      const grouped = chunkJapaneseGrouped(text, 5);
      expect(grouped.length).toBe(1);
      expect(grouped[0]).toBe(base.join(' '));
    }
  });

  test('groupSize=0 / 負数は 1 文節グループにフォールバック', () => {
    const text = '主人は時々酒を飲む。';
    const base = chunkJapanese(text);
    expect(chunkJapaneseGrouped(text, 0)).toEqual(base);
    expect(chunkJapaneseGrouped(text, -3)).toEqual(base);
  });

  test('小数の groupSize は floor で扱う', () => {
    const text = '主人は時々酒を飲む。';
    const a = chunkJapaneseGrouped(text, 2);
    const b = chunkJapaneseGrouped(text, 2.7);
    expect(b).toEqual(a);
  });

  test('グループ内は半角スペースで連結される', () => {
    const text = '主人は時々酒を飲む。';
    const grouped = chunkJapaneseGrouped(text, 2);
    // すべての要素は スペースを含む or 元から 1 文節
    for (const g of grouped) {
      // 1 文節グループ（末尾余り）は空白を含まない可能性あり
      expect(typeof g).toBe('string');
      expect(g.length).toBeGreaterThan(0);
    }
    // 少なくとも 1 グループには空白が含まれる（2 文節以上をまとめているため）
    const hasSpace = grouped.some((g) => g.includes(' '));
    expect(hasSpace).toBe(true);
  });

  test('すべての groupSize で文字数の合計（スペース除外）が原文と等しい', () => {
    const text = '親譲りの無鉄砲で小供の時から損ばかりしている。';
    const baseTotal = chunkJapanese(text).reduce((s, c) => s + c.length, 0);
    for (const size of [1, 2, 3, 4, 5]) {
      const grouped = chunkJapaneseGrouped(text, size);
      const charTotal = grouped.reduce(
        (s, g) => s + g.replace(/\s+/g, '').length,
        0,
      );
      expect(charTotal).toBe(baseTotal);
    }
  });

  test('代表的な小説冒頭でクラッシュしない', () => {
    const text =
      'メロスは激怒した。必ず、かの邪智暴虐の王を除かなければならぬと決意した。' +
      'メロスには政治がわからぬ。メロスは、村の牧人である。';
    for (const size of [2, 3, 4, 5]) {
      const grouped = chunkJapaneseGrouped(text, size);
      expect(grouped.length).toBeGreaterThan(0);
      for (const g of grouped) expect(g.length).toBeGreaterThan(0);
    }
  });
});
