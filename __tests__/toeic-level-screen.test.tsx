/**
 * TOEIC レベル選択画面（screens.md 2.1 / 機能 10）のテスト。
 */

// expo-router は jest.setup.ts でグローバルにモック済み

import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import React from 'react';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import * as vocabulary from '@/modules/vocabulary';
import { InMemoryStorageAdapter } from '@/modules/vocabulary/adapters/storage';
import { ThemeProvider } from '@/theme';

import ToeicLevelScreen from '../app/settings/toeic-level';

const SAFE_METRICS = {
  frame: { x: 0, y: 0, width: 375, height: 800 },
  insets: { top: 0, left: 0, right: 0, bottom: 0 },
};

function renderScreen() {
  return render(
    <SafeAreaProvider initialMetrics={SAFE_METRICS}>
      <ThemeProvider initialPreference="dark" systemColorScheme="dark">
        <ToeicLevelScreen />
      </ThemeProvider>
    </SafeAreaProvider>,
  );
}

describe('ToeicLevelScreen', () => {
  beforeEach(() => {
    vocabulary.__resetForTests();
    vocabulary.setStorageAdapter(new InMemoryStorageAdapter());
  });

  it('renders all 5 options', () => {
    renderScreen();
    expect(screen.getByTestId('toeic-option-<=500')).toBeTruthy();
    expect(screen.getByTestId('toeic-option-500-700')).toBeTruthy();
    expect(screen.getByTestId('toeic-option-700-900')).toBeTruthy();
    expect(screen.getByTestId('toeic-option-900+')).toBeTruthy();
    expect(screen.getByTestId('toeic-option-all')).toBeTruthy();
  });

  it('selects a level with accessibilityState=selected when pressed', () => {
    renderScreen();
    const opt = screen.getByTestId('toeic-option-700-900');
    fireEvent.press(opt);
    expect(opt.props.accessibilityState).toEqual(
      expect.objectContaining({ selected: true }),
    );
    // 他のオプションは selected: false
    expect(
      screen.getByTestId('toeic-option-<=500').props.accessibilityState,
    ).toEqual(expect.objectContaining({ selected: false }));
  });

  it('saves the selected level to vocabulary on save and navigates back', async () => {
    const { router } = jest.requireMock('expo-router') as {
      router: { back: jest.Mock };
    };
    router.back.mockClear();
    renderScreen();

    fireEvent.press(screen.getByTestId('toeic-option-500-700'));
    fireEvent.press(screen.getByTestId('toeic-save'));

    await waitFor(() => {
      expect(vocabulary.getCurrentLevel()).toBe('500-700');
    });
    expect(router.back).toHaveBeenCalled();
  });

  it('all radio rows have radio role and label', () => {
    renderScreen();
    const all = screen.getByTestId('toeic-option-all');
    expect(all.props.accessibilityRole).toBe('radio');
    expect(typeof all.props.accessibilityLabel).toBe('string');
    expect(all.props.accessibilityLabel).toMatch(/全レベル/);
  });
});
