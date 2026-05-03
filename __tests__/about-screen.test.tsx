/**
 * AboutScreen のレンダリングテスト（Sprint 8 / screens.md 8.7）。
 */
/* eslint-disable import/first */

// expo-router を react-test-renderer 環境用にモック（router.push / canGoBack / back）
jest.mock('expo-router', () => ({
  router: {
    canGoBack: jest.fn(() => true),
    back: jest.fn(),
    replace: jest.fn(),
  },
}));

// expo-constants はビルド時の値しか持たないため、必要最小限をモック
jest.mock('expo-constants', () => ({
  __esModule: true,
  default: { expoConfig: { version: '1.0.0' } },
}));

import { render } from '@testing-library/react-native';
import React from 'react';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import AboutScreen from '@/../app/settings/about';
import { InMemoryStorageAdapter } from '@/modules/vocabulary/adapters/storage';
import { ThemeProvider } from '@/theme';

const insets = { top: 0, left: 0, right: 0, bottom: 0 };
const metrics = { frame: { x: 0, y: 0, width: 375, height: 800 }, insets };

function renderAbout() {
  const storage = new InMemoryStorageAdapter();
  return render(
    <SafeAreaProvider initialMetrics={metrics}>
      <ThemeProvider initialPreference="dark" systemColorScheme="dark" storage={storage}>
        <AboutScreen />
      </ThemeProvider>
    </SafeAreaProvider>,
  );
}

describe('AboutScreen', () => {
  it('バージョン表示が出る', () => {
    const { getByTestId, getByText } = renderAbout();
    expect(getByTestId('about-version')).toBeTruthy();
    expect(getByText(/RapidReading2/)).toBeTruthy();
    expect(getByText(/バージョン 1\.0\.0/)).toBeTruthy();
  });

  it('5 作品の出典が並ぶ', () => {
    const { getByTestId, getAllByText } = renderAbout();
    expect(getByTestId('about-samples')).toBeTruthy();
    expect(getAllByText(/夏目漱石/).length).toBeGreaterThan(0);
    expect(getAllByText(/芥川龍之介/).length).toBeGreaterThan(0);
    expect(getAllByText(/太宰治/).length).toBeGreaterThan(0);
    expect(getAllByText(/宮沢賢治/).length).toBeGreaterThan(0);
    expect(getAllByText(/新美南吉/).length).toBeGreaterThan(0);
  });

  it('プライバシーセクションがある', () => {
    const { getByTestId, getByText } = renderAbout();
    expect(getByTestId('about-privacy')).toBeTruthy();
    expect(getByText(/個人情報は一切収集しません/)).toBeTruthy();
  });

  it('OSS セクションがある', () => {
    const { getByTestId } = renderAbout();
    expect(getByTestId('about-oss')).toBeTruthy();
  });

  it('辞書ライセンスセクションが出る', () => {
    const { getByTestId } = renderAbout();
    expect(getByTestId('about-dictionary')).toBeTruthy();
  });
});
