import { render, screen } from '@testing-library/react-native';
import React from 'react';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { ThemeProvider } from '@/theme';

import HomeTab from '../app/(tabs)/index';

/**
 * ホーム画面のスモークテスト。
 * Sprint 1 でホームは Hello, World! + Sprint 計画の案内を表示する。
 */
describe('HomeTab (Sprint 1 home placeholder)', () => {
  it('renders the title and Hello, World!', () => {
    render(
      <SafeAreaProvider initialMetrics={{ frame: { x: 0, y: 0, width: 375, height: 800 }, insets: { top: 0, left: 0, right: 0, bottom: 0 } }}>
        <ThemeProvider initialPreference="dark" systemColorScheme="dark">
          <HomeTab />
        </ThemeProvider>
      </SafeAreaProvider>,
    );

    expect(screen.getByTestId('hello-world')).toBeTruthy();
    expect(screen.getByText('Hello, World!')).toBeTruthy();
    expect(screen.getByText('RapidReading2')).toBeTruthy();
    // Sprint 8 から時刻別挨拶（greetingForHour）を表示。
    // 「おはようございます」「こんにちは」「こんばんは」「お疲れさまです」のいずれか。
    const greeting = screen.getByTestId('home-greeting');
    expect(greeting.props.children?.toString() ?? '').toMatch(
      /おはようございます|こんにちは|こんばんは|お疲れさまです/,
    );
  });
});
