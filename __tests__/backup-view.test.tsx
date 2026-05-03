/**
 * BackupView 統合テスト（Sprint 7 / 機能 16）。
 *
 * - export → JSON 往復
 * - import 確認モーダル
 * - 不正 JSON エラー
 * - バージョン不一致警告
 */

import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import React from 'react';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { BackupView } from '@/modules/reading/backup';
import * as vocabulary from '@/modules/vocabulary';
import type { BackupAdapter } from '@/platform/backup';
import { ThemeProvider } from '@/theme';

const insets = { top: 0, left: 0, right: 0, bottom: 0 };
const metrics = { frame: { x: 0, y: 0, width: 375, height: 800 }, insets };

class FakeAdapter implements BackupAdapter {
  exported: { filename: string; content: string }[] = [];
  pickedText: string | null = null;
  available = true;

  isAvailable(): boolean {
    return this.available;
  }
  async exportText(filename: string, content: string): Promise<boolean> {
    this.exported.push({ filename, content });
    return true;
  }
  async pickAndReadText(): Promise<string | null> {
    return this.pickedText;
  }
}

function renderView(adapter: BackupAdapter): void {
  render(
    <SafeAreaProvider initialMetrics={metrics}>
      <ThemeProvider initialPreference="dark" systemColorScheme="dark">
        <BackupView adapter={adapter} />
      </ThemeProvider>
    </SafeAreaProvider>,
  );
}

const opts = { includeHiddenElements: true } as const;

describe('BackupView — export', () => {
  beforeEach(() => {
    vocabulary.__resetForTests();
  });

  test('エクスポートボタンを押すと adapter.exportText が呼ばれる', async () => {
    const adapter = new FakeAdapter();
    renderView(adapter);
    fireEvent.press(screen.getByTestId('backup-export-btn'));
    await waitFor(() => {
      expect(adapter.exported.length).toBe(1);
    });
    const exp = adapter.exported[0]!;
    expect(exp.filename).toMatch(/^rapidreading-backup-\d{8}\.json$/);
    const parsed = JSON.parse(exp.content);
    expect(parsed.version).toBe('1.1');
    expect(parsed.settings).toBeDefined();
    expect(parsed.vocabulary).toBeDefined();
    expect(Array.isArray(parsed.sessions)).toBe(true);
  });

  test('利用不可なら export ボタンが disabled', () => {
    const adapter = new FakeAdapter();
    adapter.available = false;
    renderView(adapter);
    const btn = screen.getByTestId('backup-export-btn');
    expect(btn.props.accessibilityState?.disabled).toBe(true);
    expect(screen.getByTestId('backup-unavailable-hint')).toBeTruthy();
  });
});

describe('BackupView — import flow', () => {
  beforeEach(() => {
    vocabulary.__resetForTests();
  });

  test('不正 JSON だとエラーモーダル', async () => {
    const adapter = new FakeAdapter();
    adapter.pickedText = 'not json';
    renderView(adapter);
    fireEvent.press(screen.getByTestId('backup-import-btn'));
    await waitFor(() => {
      expect(screen.getByTestId('backup-import-error')).toBeTruthy();
    });
    expect(screen.getByTestId('backup-error-detail').props.children).toMatch(
      /有効な RapidReading2 のバックアップではありません/,
    );
  });

  test('シェイプ不一致だとエラーモーダル', async () => {
    const adapter = new FakeAdapter();
    adapter.pickedText = JSON.stringify({ version: '1.0', foo: 'bar' });
    renderView(adapter);
    fireEvent.press(screen.getByTestId('backup-import-btn'));
    await waitFor(() => {
      expect(screen.getByTestId('backup-import-error')).toBeTruthy();
    });
  });

  test('バージョン不一致だと警告モーダル', async () => {
    const adapter = new FakeAdapter();
    adapter.pickedText = JSON.stringify({
      version: '0.9',
      exportedAt: '2026-05-01T00:00:00Z',
      settings: {},
      vocabulary: { userWords: [], responses: [] },
      sessions: [],
    });
    renderView(adapter);
    fireEvent.press(screen.getByTestId('backup-import-btn'));
    await waitFor(() => {
      expect(screen.getByTestId('backup-version-warning')).toBeTruthy();
    });
    expect(screen.getByTestId('backup-version-detail').props.children).toEqual([
      'ファイルのバージョン: ',
      '0.9',
    ]);
  });

  test('正常 JSON だと確認モーダルが表示される', async () => {
    const adapter = new FakeAdapter();
    adapter.pickedText = JSON.stringify({
      version: '1.1',
      exportedAt: '2026-05-01T00:00:00Z',
      settings: { cpm: 300 },
      vocabulary: { userWords: [], responses: [] },
      sessions: [
        {
          id: 's1',
          startedAt: '2026-05-01T10:00:00Z',
          endedAt: '2026-05-01T10:03:00Z',
          methods: ['rsvp'],
          avgCpm: 300,
          wordsEncountered: 0,
          responses: { known: 0, unknown: 0, unseen: 0 },
        },
      ],
    });
    renderView(adapter);
    fireEvent.press(screen.getByTestId('backup-import-btn'));
    await waitFor(() => {
      expect(screen.getByTestId('backup-import-confirm')).toBeTruthy();
    });
    expect(screen.getByTestId('backup-import-summary').props.children).toEqual([
      '・ユーザー単語 ',
      0,
      ' 件',
    ]);
    // overwrite 既定 → 警告枠表示
    expect(screen.getByTestId('backup-overwrite-warning')).toBeTruthy();
    // merge に切り替え → 警告消える
    fireEvent.press(screen.getByTestId('backup-strategy-merge'));
    expect(screen.queryByTestId('backup-overwrite-warning', opts)).toBeNull();
  });
});

describe('BackupView — JSON ラウンドトリップ', () => {
  beforeEach(() => {
    vocabulary.__resetForTests();
  });

  test('export して同じ JSON を import すれば import エラーにならない', async () => {
    const adapter = new FakeAdapter();
    renderView(adapter);
    fireEvent.press(screen.getByTestId('backup-export-btn'));
    await waitFor(() => {
      expect(adapter.exported.length).toBe(1);
    });
    // export したファイルを読み込ませる
    adapter.pickedText = adapter.exported[0]!.content;
    fireEvent.press(screen.getByTestId('backup-import-btn'));
    await waitFor(() => {
      expect(screen.getByTestId('backup-import-confirm')).toBeTruthy();
    });
    // 確認 → インポート実行
    fireEvent.press(screen.getByTestId('backup-import-confirm-btn'));
    await waitFor(() => {
      expect(screen.getByTestId('backup-toast-success')).toBeTruthy();
    });
  });
});
