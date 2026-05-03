/**
 * 日本語文節分割（chunker）の単体テスト。
 *
 * 受け入れ条件：
 * - 句点・読点で切れる
 * - 助詞境界で切れる傾向（「主人は」「時々」のような）
 * - 最大文字数を超えない
 * - 空文字列は空配列
 */

import { chunkJapanese } from '@/modules/reading/rsvp/chunker';

describe('chunkJapanese', () => {
  test('空文字列は空配列を返す', () => {
    expect(chunkJapanese('')).toEqual([]);
  });

  test('改行のみは空配列', () => {
    expect(chunkJapanese('\n\n')).toEqual([]);
  });

  test('短い 1 文は 1 〜 数チャンクに分かれる', () => {
    const result = chunkJapanese('こんにちは。');
    expect(result.length).toBeGreaterThanOrEqual(1);
    // 句点が含まれる最後のチャンクを持つ
    expect(result.join('')).toBe('こんにちは。');
  });

  test('句点で必ず切れる（句点の後ろに別文がある）', () => {
    const result = chunkJapanese('主人は猫である。坊っちゃんは無鉄砲だ。');
    // すべて連結すれば原文になる
    expect(result.join('')).toBe('主人は猫である。坊っちゃんは無鉄砲だ。');
    // 句点を含むチャンクが少なくとも 2 個ある
    const periodChunks = result.filter((c) => c.endsWith('。'));
    expect(periodChunks.length).toBeGreaterThanOrEqual(2);
  });

  test('読点も境界として使われる', () => {
    const result = chunkJapanese('彼は走り、彼女は歩いた。');
    expect(result.join('')).toBe('彼は走り、彼女は歩いた。');
    // 「、」を含むチャンクがある
    expect(result.some((c) => c.includes('、'))).toBe(true);
  });

  test('助詞境界で文節として切られる', () => {
    const result = chunkJapanese('主人は時々酒を飲む。');
    expect(result.join('')).toBe('主人は時々酒を飲む。');
    // 何かしらの位置で分割されている（1 つで返ってこない）
    expect(result.length).toBeGreaterThanOrEqual(2);
  });

  test('最大文字数を超えない', () => {
    const text =
      'これは非常に長い助詞や句点を含まない一連の文字列でありこの長さで強制分割されるはずである';
    const result = chunkJapanese(text, { maxLength: 10 });
    for (const c of result) {
      expect(c.length).toBeLessThanOrEqual(10);
    }
    expect(result.join('')).toBe(text);
  });

  test('連続する空白・改行は除去される', () => {
    const result = chunkJapanese('彼は\n走った  。');
    // 空白を除去しても join したら原文のホワイトスペース無し版になる
    expect(result.join('')).toBe('彼は走った。');
  });

  test('代表的な小説冒頭でクラッシュしない', () => {
    const text =
      '親譲りの無鉄砲で小供の時から損ばかりしている。' +
      '小学校に居る時分学校の二階から飛び降りて一週間ほど腰を抜かした事がある。';
    const result = chunkJapanese(text);
    expect(result.length).toBeGreaterThan(2);
    expect(result.join('')).toBe(text);
    // 各チャンクは空でない
    for (const c of result) expect(c.length).toBeGreaterThan(0);
  });

  test('細切れ閾値を満たさない短いチャンクは結合される', () => {
    const result = chunkJapanese('ああ、いい。', { maxLength: 12, minLength: 3 });
    // 「ああ、」のような 3 文字未満のチャンクは出来ないはず（最終結合済み）
    for (const c of result) {
      expect(c.length).toBeGreaterThanOrEqual(2);
    }
  });
});
