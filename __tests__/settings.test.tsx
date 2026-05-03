// expo-constants は ESM ビルドで Jest がパースできないため、最小モックで差し替える。
// 設定画面のバージョン表示にしか使っていないため副作用なし。
jest.mock('expo-constants', () => ({
  __esModule: true,
  default: { expoConfig: { version: '1.0.0' } },
}));
// expo-router は jest.setup.ts でグローバルにモック済み（router.push 等は jest.fn）

// eslint-disable-next-line import/first
import { render, screen, fireEvent, act } from '@testing-library/react-native';
// eslint-disable-next-line import/first
import React from 'react';
// eslint-disable-next-line import/first
import { SafeAreaProvider } from 'react-native-safe-area-context';
// eslint-disable-next-line import/first
import * as vocabulary from '@/modules/vocabulary';
// eslint-disable-next-line import/first
import { InMemoryStorageAdapter } from '@/modules/vocabulary/adapters/storage';
// eslint-disable-next-line import/first
import { THEME_STORAGE_KEY, ThemeProvider } from '@/theme';
// eslint-disable-next-line import/first
import SettingsTab from '../app/(tabs)/settings';

const SAFE_METRICS = {
  frame: { x: 0, y: 0, width: 375, height: 800 },
  insets: { top: 0, left: 0, right: 0, bottom: 0 },
};

function renderSettings(opts?: { storage?: InMemoryStorageAdapter }) {
  const storage = opts?.storage ?? new InMemoryStorageAdapter();
  const utils = render(
    <SafeAreaProvider initialMetrics={SAFE_METRICS}>
      <ThemeProvider
        initialPreference="dark"
        systemColorScheme="light"
        storage={storage}
      >
        <SettingsTab />
      </ThemeProvider>
    </SafeAreaProvider>,
  );
  return { ...utils, storage };
}

async function flushHydrate(): Promise<void> {
  await act(async () => {
    await Promise.resolve();
    await Promise.resolve();
    await Promise.resolve();
  });
}

describe('SettingsTab — 機能 17 テーマ切替', () => {
  it('renders header and theme section', async () => {
    renderSettings();
    await flushHydrate();
    expect(screen.getByText('設定')).toBeTruthy();
    expect(screen.getByText('表示')).toBeTruthy();
    expect(screen.getByTestId('theme-segmented')).toBeTruthy();
    // 既定はダーク
    expect(screen.getByTestId('theme-current-value').props.children).toBe('ダーク');
  });

  it('switches preference to light and persists', async () => {
    const { storage } = renderSettings();
    await flushHydrate();
    fireEvent.press(screen.getByTestId('theme-segmented-light'));
    expect(screen.getByTestId('theme-current-value').props.children).toBe('ライト');
    await Promise.resolve();
    expect(await storage.getItem(THEME_STORAGE_KEY)).toBe('light');
  });

  it('switches to system and persists', async () => {
    const { storage } = renderSettings();
    await flushHydrate();
    fireEvent.press(screen.getByTestId('theme-segmented-system'));
    expect(screen.getByTestId('theme-current-value').props.children).toBe('システム連動');
    await Promise.resolve();
    expect(await storage.getItem(THEME_STORAGE_KEY)).toBe('system');
  });

  it('shows planned-feature rows (TOEIC / data) as ListItems', async () => {
    renderSettings();
    await flushHydrate();
    expect(screen.getByText('TOEIC レベル')).toBeTruthy();
    expect(screen.getByText('エクスポート / インポート')).toBeTruthy();
  });
});

describe('SettingsTab — Sprint 2 TOEIC row', () => {
  beforeEach(() => {
    vocabulary.__resetForTests();
    vocabulary.setStorageAdapter(new InMemoryStorageAdapter());
  });

  it('shows "未設定" before any level is set', async () => {
    renderSettings();
    await flushHydrate();
    const subtitleNodes = screen.getAllByText('未設定');
    expect(subtitleNodes.length).toBeGreaterThan(0);
  });

  it('reflects the persisted level after setCurrentLevel', async () => {
    await vocabulary.setCurrentLevel('500-700');
    renderSettings();
    await flushHydrate();
    expect(screen.getByText('500〜700（中級）')).toBeTruthy();
  });

  it('navigates to TOEIC level screen when row is pressed', async () => {
    const { router } = jest.requireMock('expo-router') as {
      router: { push: jest.Mock };
    };
    router.push.mockClear();
    renderSettings();
    await flushHydrate();
    fireEvent.press(screen.getByTestId('row-toeic'));
    expect(router.push).toHaveBeenCalledWith('/settings/toeic-level');
  });
});
