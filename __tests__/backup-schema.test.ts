/**
 * BackupV1 schema / version / summary テスト（Sprint 7 / 機能 16）。
 */

import {
  BACKUP_VERSION,
  buildBackupFilename,
  inspectVersion,
  isBackupShape,
  summarizeBackup,
  type BackupV1,
} from '@/modules/reading/backup';

function makeBackup(overrides: Partial<BackupV1> = {}): BackupV1 {
  return {
    version: BACKUP_VERSION,
    exportedAt: '2026-05-03T10:00:00.000Z',
    settings: {
      toeicLevel: '500-700',
      cpm: 320,
      fontSize: 'M',
      darkMode: 'dark',
      metronome: { enabled: false, bpm: 120, volume: 'M' },
      reviewAutoDismiss: false,
    },
    vocabulary: {
      userWords: [],
      responses: [],
      lastResponse: {},
      encounteredIds: [],
    },
    sessions: [],
    ...overrides,
  };
}

describe('isBackupShape', () => {
  test('正しい形は true', () => {
    expect(isBackupShape(makeBackup())).toBe(true);
  });

  test('null / undefined / プリミティブは false', () => {
    expect(isBackupShape(null)).toBe(false);
    expect(isBackupShape(undefined)).toBe(false);
    expect(isBackupShape('string')).toBe(false);
    expect(isBackupShape(42)).toBe(false);
  });

  test('version フィールドが無いと false', () => {
    const bad = { ...makeBackup() } as Partial<BackupV1>;
    delete bad.version;
    expect(isBackupShape(bad)).toBe(false);
  });

  test('vocabulary.userWords が配列でないと false', () => {
    const bad = makeBackup();
    (bad.vocabulary as { userWords: unknown }).userWords = 'not array';
    expect(isBackupShape(bad)).toBe(false);
  });

  test('sessions が配列でないと false', () => {
    const bad = makeBackup();
    (bad as { sessions: unknown }).sessions = null;
    expect(isBackupShape(bad)).toBe(false);
  });
});

describe('inspectVersion', () => {
  test('現行バージョン (1.1) は match=true / supported=true', () => {
    expect(inspectVersion(makeBackup())).toEqual({
      fileVersion: '1.1',
      appVersion: '1.1',
      match: true,
      supported: true,
    });
  });

  test('1.0 (旧バージョン) は match=false だが supported=true（マイグレーション対象）', () => {
    const v10 = makeBackup({ version: '1.0' });
    expect(inspectVersion(v10)).toEqual({
      fileVersion: '1.0',
      appVersion: '1.1',
      match: false,
      supported: true,
    });
  });

  test('未対応バージョンは match=false / supported=false', () => {
    const bad = makeBackup({ version: '0.9' as never });
    expect(inspectVersion(bad)).toEqual({
      fileVersion: '0.9',
      appVersion: '1.1',
      match: false,
      supported: false,
    });
  });

  test('version フィールドが無ければ fileVersion=null / match=false / supported=false', () => {
    expect(inspectVersion({})).toEqual({
      fileVersion: null,
      appVersion: '1.1',
      match: false,
      supported: false,
    });
  });
});

describe('summarizeBackup', () => {
  test('件数を集計する', () => {
    const bk = makeBackup({
      vocabulary: {
        userWords: [
          {
            id: '1',
            en: 'a',
            ja: 'あ',
            partOfSpeech: 'n',
            toeicLevel: '<=500',
            source: 'user',
          },
        ],
        responses: [
          {
            wordId: '1',
            response: 'known',
            at: '2026-05-01T00:00:00Z',
            sessionId: 'x',
          },
          {
            wordId: '1',
            response: 'unknown',
            at: '2026-05-02T00:00:00Z',
            sessionId: 'x',
          },
        ],
        lastResponse: {},
        encounteredIds: [],
      },
      sessions: [
        {
          id: 's1',
          startedAt: '2026-05-01T00:00:00Z',
          endedAt: '2026-05-01T00:03:00Z',
          methods: ['rsvp'],
          avgCpm: 300,
          wordsEncountered: 5,
          responses: { known: 2, unknown: 2, unseen: 1 },
        },
      ],
    });
    const summary = summarizeBackup(bk);
    expect(summary.userWordCount).toBe(1);
    expect(summary.responseCount).toBe(2);
    expect(summary.sessionCount).toBe(1);
    expect(summary.toeicLevel).toBe('500-700');
    expect(summary.cpm).toBe(320);
  });
});

describe('buildBackupFilename', () => {
  test('YYYYMMDD で命名', () => {
    expect(buildBackupFilename(new Date(2026, 4, 3))).toBe(
      'rapidreading-backup-20260503.json',
    );
    expect(buildBackupFilename(new Date(2026, 11, 31))).toBe(
      'rapidreading-backup-20261231.json',
    );
  });

  test('1 桁月日もゼロ埋め', () => {
    expect(buildBackupFilename(new Date(2026, 0, 1))).toBe(
      'rapidreading-backup-20260101.json',
    );
  });
});
