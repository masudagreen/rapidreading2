/**
 * interleaveVocabulary（pure 関数）の単体テスト。
 *
 * Sprint 5：訓練文中に英単語をハイライトとして混入させる。
 */

import {
  interleaveVocabulary,
  maxInsertableWordCount,
} from '@/modules/reading/interleave';
import type { Word } from '@/modules/vocabulary';

function makeWord(id: string, en: string): Word {
  return {
    id,
    en,
    ja: `${en} の訳`,
    partOfSpeech: '名詞',
    kind: 'word',
    toeicLevel: '500-700',
    source: 'preset',
  };
}

describe('interleaveVocabulary', () => {
  test('words が空のときは元のチャンクを japanese として返す', () => {
    const r = interleaveVocabulary(['a', 'b', 'c'], []);
    expect(r.chunks).toHaveLength(3);
    for (const c of r.chunks) {
      expect(c.kind).toBe('japanese');
    }
    expect(r.insertedWordIds).toEqual([]);
  });

  test('chunks が空のときは vocab も差し込まれない', () => {
    const r = interleaveVocabulary([], [makeWord('w1', 'apple')]);
    expect(r.chunks).toEqual([]);
    expect(r.insertedWordIds).toEqual([]);
  });

  test('every=2 / startOffset=2 で 2 文節おきに挿入', () => {
    const chunks = ['a', 'b', 'c', 'd', 'e', 'f'];
    const words = [makeWord('w1', 'one'), makeWord('w2', 'two')];
    const r = interleaveVocabulary(chunks, words, { every: 2, startOffset: 2 });

    // 期待：a, b, VOCAB(w1), c, d, VOCAB(w2), e, f, [+ end vocab none]
    const kinds = r.chunks.map((c) => c.kind);
    // 順序チェック
    expect(kinds).toEqual([
      'japanese', // a
      'japanese', // b
      'vocab', // w1
      'japanese', // c
      'japanese', // d
      'vocab', // w2
      'japanese', // e
      'japanese', // f
    ]);
    expect(r.insertedWordIds).toEqual(['w1', 'w2']);
  });

  test('every=4 既定の startOffset で 4 文節進んだ位置の前に最初の vocab', () => {
    const chunks = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h', 'i', 'j'];
    const words = [makeWord('w1', 'first'), makeWord('w2', 'second')];
    const r = interleaveVocabulary(chunks, words, { every: 4 });
    // startOffset = every = 4 のため index 4 の前に w1 が挿入され、
    // index 8 の前に w2 が挿入される
    const kinds = r.chunks.map((c) => c.kind);
    // 出力：[a,b,c,d, VOCAB, e,f,g,h, VOCAB, i,j]
    expect(kinds).toEqual([
      'japanese', // a (i=0)
      'japanese', // b (i=1)
      'japanese', // c (i=2)
      'japanese', // d (i=3)
      'vocab', // w1 (before i=4)
      'japanese', // e (i=4)
      'japanese', // f (i=5)
      'japanese', // g (i=6)
      'japanese', // h (i=7)
      'vocab', // w2 (before i=8)
      'japanese', // i (i=8)
      'japanese', // j (i=9)
    ]);
    expect(r.insertedWordIds).toEqual(['w1', 'w2']);
  });

  test('words が足りない場合は不足分はスキップ（重複出題しない）', () => {
    const chunks = ['a', 'b', 'c', 'd', 'e', 'f'];
    const words = [makeWord('only', 'only')];
    const r = interleaveVocabulary(chunks, words, { every: 2, startOffset: 2 });
    // 1 つだけ vocab が入り、それ以降は japanese のみ
    const vocabCount = r.chunks.filter((c) => c.kind === 'vocab').length;
    expect(vocabCount).toBe(1);
    expect(r.insertedWordIds).toEqual(['only']);
  });

  test('every<=0 はフォールバックして最低 1', () => {
    const r = interleaveVocabulary(['a', 'b'], [makeWord('w', 'w')], { every: 0 });
    // every が 1 として扱われるはず
    const vocabCount = r.chunks.filter((c) => c.kind === 'vocab').length;
    expect(vocabCount).toBeGreaterThan(0);
  });

  test('結果は決定論的（同じ入力なら同じ出力）', () => {
    const chunks = ['a', 'b', 'c', 'd'];
    const words = [makeWord('w1', 'one')];
    const r1 = interleaveVocabulary(chunks, words, { every: 2 });
    const r2 = interleaveVocabulary(chunks, words, { every: 2 });
    expect(r1.chunks.map((c) => c.kind)).toEqual(r2.chunks.map((c) => c.kind));
    expect(r1.insertedWordIds).toEqual(r2.insertedWordIds);
  });

  test('vocab チャンクは正しい Word を保持する', () => {
    const w = makeWord('w1', 'abandon');
    const r = interleaveVocabulary(['a', 'b'], [w], { every: 2, startOffset: 2 });
    const vocab = r.chunks.find((c) => c.kind === 'vocab');
    expect(vocab).toBeDefined();
    if (vocab && vocab.kind === 'vocab') {
      expect(vocab.word.id).toBe('w1');
      expect(vocab.word.en).toBe('abandon');
    }
  });
});

describe('maxInsertableWordCount', () => {
  test('0 文節なら 0', () => {
    expect(maxInsertableWordCount(0)).toBe(0);
  });

  test('startOffset 未満の文節数なら 0', () => {
    expect(maxInsertableWordCount(2, { every: 4, startOffset: 4 })).toBe(0);
  });

  test('every=4 で 8 文節 → 2 個挿入可能', () => {
    // index 4 と index 8 の前に挿入可能（後者は末尾追加扱い）
    expect(maxInsertableWordCount(8, { every: 4 })).toBe(2);
  });

  test('every=2 で 6 文節 → 3 個挿入可能', () => {
    expect(maxInsertableWordCount(6, { every: 2, startOffset: 2 })).toBe(3);
  });
});
