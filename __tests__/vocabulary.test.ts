/**
 * vocabulary モジュール本実装の網羅テスト（Sprint 2）。
 *
 * Public API 全関数を、StorageAdapter をインメモリに DI した状態で検証する。
 * 仕様書 機能 9 受け入れ基準と機能 10 の累積式フィルタを抑える。
 */

import { InMemoryStorageAdapter } from '@/modules/vocabulary/adapters/storage';
import { NoopSpeakAdapter } from '@/modules/vocabulary/adapters/speak';
import * as vocabulary from '@/modules/vocabulary';

beforeEach(() => {
  vocabulary.__resetForTests();
  vocabulary.setStorageAdapter(new InMemoryStorageAdapter());
  vocabulary.setSpeakAdapter(new NoopSpeakAdapter());
});

describe('vocabulary — Public API export', () => {
  it('exposes all functions from spec section 9', () => {
    const expected = [
      'getNextWord',
      'getWordsBatch',
      'recordResponse',
      'getProgress',
      'exportProgress',
      'importProgress',
      'setStorageAdapter',
      'setSpeakAdapter',
    ];
    for (const name of expected) {
      expect(typeof (vocabulary as Record<string, unknown>)[name]).toBe('function');
    }
  });
});

describe('vocabulary — preset dictionary metadata', () => {
  it('preset dictionary has at least 1500 words across all four TOEIC tiers', () => {
    const meta = vocabulary.getDictionaryMeta();
    expect(meta.totalWords).toBeGreaterThanOrEqual(1500);
    expect(meta.license).toBeTruthy();
    expect(meta.distribution['<=500']).toBeGreaterThan(0);
    expect(meta.distribution['500-700']).toBeGreaterThan(0);
    expect(meta.distribution['700-900']).toBeGreaterThan(0);
    expect(meta.distribution['900+']).toBeGreaterThan(0);
  });

  it('every word has one of the four valid TOEIC levels', () => {
    const valid = new Set(['<=500', '500-700', '700-900', '900+']);
    // 全レベルから 100 語ぐらい引いて検証
    const sample = vocabulary.getWordsBatch(100, { level: 'all' });
    expect(sample.length).toBeGreaterThan(0);
    for (const w of sample) {
      expect(valid.has(w.toeicLevel)).toBe(true);
    }
  });
});

describe('vocabulary.getNextWord', () => {
  it('returns a word from preset', () => {
    const w = vocabulary.getNextWord({ level: 'all' });
    expect(w).toBeTruthy();
    expect(typeof w.en).toBe('string');
    expect(typeof w.ja).toBe('string');
    expect(w.source).toBe('preset');
  });

  it('respects level filter (cumulative): <=500 only returns lowest tier', () => {
    // <=500 で 30 語引いて全部 <=500 になることを期待
    for (let i = 0; i < 30; i += 1) {
      const w = vocabulary.getNextWord({ level: '<=500' });
      expect(w.toeicLevel).toBe('<=500');
    }
  });

  it('cumulative: 500-700 includes <=500 and 500-700', () => {
    const allowed = new Set(['<=500', '500-700']);
    for (let i = 0; i < 50; i += 1) {
      const w = vocabulary.getNextWord({ level: '500-700' });
      expect(allowed.has(w.toeicLevel)).toBe(true);
    }
  });

  it('cumulative: 700-900 includes <=500, 500-700, 700-900', () => {
    const allowed = new Set(['<=500', '500-700', '700-900']);
    for (let i = 0; i < 50; i += 1) {
      const w = vocabulary.getNextWord({ level: '700-900' });
      expect(allowed.has(w.toeicLevel)).toBe(true);
    }
  });

  it('respects excludeIds', () => {
    const first = vocabulary.getNextWord({ level: 'all' });
    // 同じ id を 100 回試行してすべて除外されることを期待
    for (let i = 0; i < 30; i += 1) {
      const w = vocabulary.getNextWord({
        level: 'all',
        excludeIds: [first.id],
      });
      expect(w.id).not.toBe(first.id);
    }
  });

  it('throws when no candidates remain', () => {
    // 全語を excludeIds で除外する
    const allWords = vocabulary.getWordsBatch(10000, { level: 'all' });
    const allIds = allWords.map((w) => w.id);
    expect(() =>
      vocabulary.getNextWord({ level: 'all', excludeIds: allIds }),
    ).toThrow(/no words available/);
  });

  it('uses module-level currentLevel when level option is omitted', async () => {
    await vocabulary.setCurrentLevel('<=500');
    for (let i = 0; i < 20; i += 1) {
      const w = vocabulary.getNextWord();
      expect(w.toeicLevel).toBe('<=500');
    }
  });
});

describe('vocabulary.getWordsBatch', () => {
  it('returns the requested count without duplicates', () => {
    const batch = vocabulary.getWordsBatch(50, { level: 'all' });
    expect(batch).toHaveLength(50);
    const ids = new Set(batch.map((w) => w.id));
    expect(ids.size).toBe(50);
  });

  it('returns at most as many as the candidate pool', () => {
    // 圧倒的に小さい候補プールを作るため <=500 帯を選び大量要求
    const batch = vocabulary.getWordsBatch(100000, { level: '<=500' });
    expect(batch.length).toBeGreaterThan(0);
    // 2000 語規模の辞書なので 1 帯あたりは 600 程度
    expect(batch.length).toBeLessThan(2000);
  });

  it('returns [] when count <= 0', () => {
    expect(vocabulary.getWordsBatch(0)).toEqual([]);
    expect(vocabulary.getWordsBatch(-1)).toEqual([]);
  });

  it('marks all returned words as encountered (totalEncountered increases)', () => {
    const before = vocabulary.getProgress().totalEncountered;
    vocabulary.getWordsBatch(20, { level: 'all' });
    const after = vocabulary.getProgress().totalEncountered;
    expect(after - before).toBe(20);
  });
});

describe('vocabulary.recordResponse + getProgress', () => {
  it('aggregates known/unknown/unseen correctly', () => {
    const batch = vocabulary.getWordsBatch(6, { level: 'all' });
    expect(batch).toHaveLength(6);
    const [w1, w2, w3, w4, w5, w6] = batch as [
      vocabulary.Word,
      vocabulary.Word,
      vocabulary.Word,
      vocabulary.Word,
      vocabulary.Word,
      vocabulary.Word,
    ];
    vocabulary.recordResponse(w1.id, 'known');
    vocabulary.recordResponse(w2.id, 'known');
    vocabulary.recordResponse(w3.id, 'known');
    vocabulary.recordResponse(w4.id, 'unknown');
    vocabulary.recordResponse(w5.id, 'unknown');
    vocabulary.recordResponse(w6.id, 'unseen');

    const progress = vocabulary.getProgress();
    expect(progress.totalKnown).toBe(3);
    expect(progress.totalUnknown).toBe(2);
    expect(progress.totalUnseen).toBe(1);
    expect(progress.totalEncountered).toBe(6);
    // 4 帯の集計が単独で出ている
    expect(progress.byLevel).toHaveLength(4);
    const totalKnown = progress.byLevel.reduce((acc, b) => acc + b.known, 0);
    expect(totalKnown).toBe(3);
  });

  it('lastResponse overwrites earlier responses', () => {
    const w = vocabulary.getNextWord({ level: 'all' });
    vocabulary.recordResponse(w.id, 'unknown');
    vocabulary.recordResponse(w.id, 'known');
    const progress = vocabulary.getProgress();
    expect(progress.totalKnown).toBe(1);
    expect(progress.totalUnknown).toBe(0);
  });
});

describe('vocabulary.export / import (round-trip)', () => {
  it('preserves all responses and encountered ids across export -> import', () => {
    const batch = vocabulary.getWordsBatch(4, { level: 'all' });
    const [w1, w2, w3, w4] = batch as [
      vocabulary.Word,
      vocabulary.Word,
      vocabulary.Word,
      vocabulary.Word,
    ];
    vocabulary.recordResponse(w1.id, 'known');
    vocabulary.recordResponse(w2.id, 'unknown');
    vocabulary.recordResponse(w3.id, 'unseen');
    vocabulary.recordResponse(w4.id, 'known');

    const json = vocabulary.exportProgress();
    const before = vocabulary.getProgress();

    // リセットしてから import
    vocabulary.__resetForTests();
    vocabulary.setStorageAdapter(new InMemoryStorageAdapter());

    const result = vocabulary.importProgress(json);
    expect(result.ok).toBe(true);

    const after = vocabulary.getProgress();
    expect(after.totalKnown).toBe(before.totalKnown);
    expect(after.totalUnknown).toBe(before.totalUnknown);
    expect(after.totalUnseen).toBe(before.totalUnseen);
    expect(after.totalEncountered).toBe(before.totalEncountered);
  });

  it('rejects malformed JSON', () => {
    const r = vocabulary.importProgress('not a json');
    expect(r.ok).toBe(false);
    expect(r.error).toMatch(/Invalid JSON/i);
  });

  it('rejects valid JSON with wrong schema', () => {
    const r = vocabulary.importProgress(JSON.stringify({ foo: 'bar' }));
    expect(r.ok).toBe(false);
    expect(r.error).toMatch(/Invalid format|version/i);
  });
});

describe('vocabulary — StorageAdapter DI persistence', () => {
  it('writes state to adapter on recordResponse and re-loads via hydrate', async () => {
    const storage = new InMemoryStorageAdapter();
    vocabulary.setStorageAdapter(storage);

    const w = vocabulary.getNextWord({ level: 'all' });
    vocabulary.recordResponse(w.id, 'known');

    // 書込みは fire-and-forget なので microtask 待機
    await Promise.resolve();
    await Promise.resolve();

    // ストレージにキーが入っている
    const raw = await storage.getItem(vocabulary.VOCAB_STATE_KEY);
    expect(raw).not.toBeNull();

    // 別スコープから hydrate（リセット → 同じ storage を再 DI）
    vocabulary.__resetForTests();
    vocabulary.setStorageAdapter(storage);
    await vocabulary.hydrate();

    const progress = vocabulary.getProgress();
    expect(progress.totalKnown).toBe(1);
  });

  it('persists and re-loads currentLevel across hydrate', async () => {
    const storage = new InMemoryStorageAdapter();
    vocabulary.setStorageAdapter(storage);
    await vocabulary.setCurrentLevel('700-900');

    vocabulary.__resetForTests();
    vocabulary.setStorageAdapter(storage);
    await vocabulary.hydrate();

    expect(vocabulary.getCurrentLevel()).toBe('700-900');
  });
});

describe('vocabulary.countAvailableWords', () => {
  it('returns smaller count for stricter levels', () => {
    const all = vocabulary.countAvailableWords('all');
    const lowest = vocabulary.countAvailableWords('<=500');
    expect(all).toBeGreaterThan(lowest);
    // <=500 → 500-700 → 700-900 → 900+ で語数が増える（累積式）
    expect(vocabulary.countAvailableWords('500-700')).toBeGreaterThan(lowest);
    expect(
      vocabulary.countAvailableWords('700-900'),
    ).toBeGreaterThan(vocabulary.countAvailableWords('500-700'));
    expect(
      vocabulary.countAvailableWords('900+'),
    ).toBeGreaterThanOrEqual(vocabulary.countAvailableWords('700-900'));
  });
});
