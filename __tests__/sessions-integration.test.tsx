/**
 * セッション記録の統合テスト（Sprint 7）。
 *
 * PresetRunnerView がサマリーに到達すると recordSession が呼ばれ、
 * ストレージに永続化されることを直接確認する（モックではなく実モジュールで）。
 */

import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import React from 'react';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { InMemoryStorageAdapter } from '@/modules/vocabulary/adapters/storage';
import { PresetRunnerView } from '@/modules/reading/preset-runner';
import { loadSessions } from '@/modules/reading/sessions';
import * as vocabulary from '@/modules/vocabulary';

import { ThemeProvider } from '@/theme';

const insets = { top: 0, left: 0, right: 0, bottom: 0 };
const metrics = { frame: { x: 0, y: 0, width: 375, height: 800 }, insets };

// このテスト用にプラットフォーム storage を InMemory に差し替え
jest.mock('@/platform/storage', () => {
  const mod = jest.requireActual('@/modules/vocabulary/adapters/storage') as {
    InMemoryStorageAdapter: new () => unknown;
  };
  const memory = new mod.InMemoryStorageAdapter();
  return {
    getDefaultStorageAdapter: () => memory,
    __testMemory: memory,
  };
});

// audio backend をモック（hookable）
jest.mock('@/platform/audio', () => ({
  getDefaultAudioBackend: () => ({ prime: () => Promise.resolve() }),
}));

function getMockStorage(): InMemoryStorageAdapter {
  const platformMod = jest.requireMock('@/platform/storage') as {
    __testMemory: InMemoryStorageAdapter;
  };
  return platformMod.__testMemory;
}

function renderRunner(
  preset: { id: string; label: string; description: string; steps: readonly { method: string; durationSec: number; params?: Record<string, unknown> }[] },
): void {
  render(
    <SafeAreaProvider initialMetrics={metrics}>
      <ThemeProvider initialPreference="dark" systemColorScheme="dark">
        {/* eslint-disable-next-line @typescript-eslint/no-explicit-any */}
        <PresetRunnerView preset={preset as any} onHome={() => {}} />
      </ThemeProvider>
    </SafeAreaProvider>,
  );
}

describe('PresetRunnerView — セッション記録', () => {
  beforeEach(async () => {
    vocabulary.__resetForTests();
    const storage = getMockStorage();
    await storage.removeItem('rapidreading2:sessions:v1');
  });

  test('眼筋ステップを中断するとセッションが 1 件記録される', async () => {
    renderRunner({
      id: 'test-eye',
      label: 'テスト',
      description: '眼筋のみ',
      steps: [
        {
          method: 'eye',
          durationSec: 30,
          params: { eyePattern: 'vertical', eyeSets: 1 },
        },
      ],
    });

    // カウントダウン → スキップ
    await waitFor(() => {
      expect(screen.queryByTestId('rsvp-countdown-skip')).toBeTruthy();
    });
    fireEvent.press(screen.getByTestId('rsvp-countdown-skip'));

    // 眼筋 Runner が表示される
    await waitFor(() => {
      const closeBtn =
        screen.queryByTestId('eye-warmup-close') ||
        screen.queryByTestId('eye-runner-close');
      expect(closeBtn).toBeTruthy();
    });
    const closeBtn =
      screen.queryByTestId('eye-warmup-close') ||
      screen.queryByTestId('eye-runner-close');
    fireEvent.press(closeBtn!);

    // サマリーへ
    await waitFor(() => {
      expect(screen.getByTestId('summary-root')).toBeTruthy();
    });

    // セッションが記録されている
    await waitFor(async () => {
      const sessions = await loadSessions(getMockStorage());
      expect(sessions.length).toBe(1);
      expect(sessions[0]?.methods).toEqual(['eye']);
      expect(sessions[0]?.avgCpm).toBe(0); // 眼筋は CPM 持たない
    });
  });
});
