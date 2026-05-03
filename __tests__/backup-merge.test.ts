/**
 * BackupView マージロジックの純粋テスト（Sprint 7 / 機能 16）。
 */

import { mergeSessions, mergeVocabulary } from '@/modules/reading/backup';
import type { Session } from '@/modules/reading/sessions';
import type { Response, Word } from '@/modules/vocabulary';

function makeWord(id: string, en: string): Word {
  return {
    id,
    en,
    ja: 'x',
    partOfSpeech: '名詞',
    kind: 'word',
    toeicLevel: '500-700',
    source: 'user',
  };
}

function makeResp(wordId: string, at: string, sessionId = 's'): Response {
  return { wordId, response: 'known', at, sessionId };
}

function makeSession(id: string, startedAt: string): Session {
  return {
    id,
    startedAt,
    endedAt: startedAt,
    methods: ['rsvp'],
    avgCpm: 300,
    wordsEncountered: 1,
    responses: { known: 1, unknown: 0, unseen: 0 },
  };
}

describe('mergeVocabulary — overwrite', () => {
  test('既存を全置換', () => {
    const merged = mergeVocabulary(
      {
        userWords: [makeWord('a', 'apple')],
        responses: [makeResp('a', '2026-05-01T00:00:00Z')],
        lastResponse: { a: 'known' },
        encounteredIds: ['a'],
      },
      {
        userWords: [makeWord('b', 'banana')],
        responses: [makeResp('b', '2026-05-02T00:00:00Z')],
        lastResponse: { b: 'unknown' },
        encounteredIds: ['b'],
      },
      'overwrite',
    );
    expect(merged.userWords.map((w) => w.id)).toEqual(['b']);
    expect(merged.responses.length).toBe(1);
    expect(merged.lastResponse).toEqual({ b: 'unknown' });
    expect(merged.encounteredIds).toEqual(['b']);
  });
});

describe('mergeVocabulary — merge', () => {
  test('userWords は ID 重複を除外して結合', () => {
    const merged = mergeVocabulary(
      {
        userWords: [makeWord('a', 'apple'), makeWord('b', 'banana')],
        responses: [],
        lastResponse: {},
        encounteredIds: [],
      },
      {
        userWords: [makeWord('a', 'apple-dup'), makeWord('c', 'cherry')],
        responses: [],
        lastResponse: {},
        encounteredIds: [],
      },
      'merge',
    );
    expect(merged.userWords.map((w) => w.id)).toEqual(['a', 'b', 'c']);
    // a は既存（'apple'）が残る
    expect(merged.userWords[0]?.en).toBe('apple');
  });

  test('responses は (wordId, at, sessionId) で重複除外', () => {
    const r1 = makeResp('a', '2026-05-01T00:00:00Z');
    const r2 = makeResp('a', '2026-05-02T00:00:00Z');
    const merged = mergeVocabulary(
      {
        userWords: [],
        responses: [r1],
        lastResponse: {},
        encounteredIds: [],
      },
      {
        userWords: [],
        responses: [r1, r2], // r1 は重複
        lastResponse: {},
        encounteredIds: [],
      },
      'merge',
    );
    expect(merged.responses.length).toBe(2);
  });

  test('lastResponse は incoming が上書き', () => {
    const merged = mergeVocabulary(
      {
        userWords: [],
        responses: [],
        lastResponse: { a: 'known', b: 'unknown' },
        encounteredIds: [],
      },
      {
        userWords: [],
        responses: [],
        lastResponse: { a: 'unseen', c: 'known' },
        encounteredIds: [],
      },
      'merge',
    );
    expect(merged.lastResponse).toEqual({
      a: 'unseen',
      b: 'unknown',
      c: 'known',
    });
  });

  test('encounteredIds は集合和', () => {
    const merged = mergeVocabulary(
      {
        userWords: [],
        responses: [],
        lastResponse: {},
        encounteredIds: ['a', 'b'],
      },
      {
        userWords: [],
        responses: [],
        lastResponse: {},
        encounteredIds: ['b', 'c'],
      },
      'merge',
    );
    expect(new Set(merged.encounteredIds)).toEqual(new Set(['a', 'b', 'c']));
  });
});

describe('mergeSessions', () => {
  test('overwrite は既存を完全置換', () => {
    const out = mergeSessions(
      [makeSession('a', '2026-05-01T00:00:00Z')],
      [makeSession('b', '2026-05-02T00:00:00Z')],
      'overwrite',
    );
    expect(out.map((s) => s.id)).toEqual(['b']);
  });

  test('merge は既存と incoming を結合し、startedAt 昇順', () => {
    const out = mergeSessions(
      [
        makeSession('a', '2026-05-02T00:00:00Z'),
        makeSession('c', '2026-05-04T00:00:00Z'),
      ],
      [
        makeSession('b', '2026-05-03T00:00:00Z'),
        makeSession('d', '2026-05-01T00:00:00Z'),
      ],
      'merge',
    );
    expect(out.map((s) => s.id)).toEqual(['d', 'a', 'b', 'c']);
  });

  test('merge は ID 重複を除外（既存優先）', () => {
    const existing = makeSession('a', '2026-05-01T00:00:00Z');
    const incoming = { ...makeSession('a', '2026-05-02T00:00:00Z'), avgCpm: 999 };
    const out = mergeSessions([existing], [incoming], 'merge');
    expect(out.length).toBe(1);
    expect(out[0]?.avgCpm).toBe(300); // 既存が残る
  });
});
