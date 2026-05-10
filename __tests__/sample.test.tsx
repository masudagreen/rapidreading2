import { render, screen } from '@testing-library/react-native';
import React from 'react';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { ThemeProvider } from '@/theme';

import HomeTab from '../app/(tabs)/index';

/**
 * ホーム画面のスモークテスト。
 * Sprint 1 でホームは Hello, World! + Sprint 計画の案内を表示する。
 */
describe('HomeTab — タイトル / 挨拶（v1.3）', () => {
  it('renders title "RapidReading" and a greeting', () => {
    render(
      <SafeAreaProvider initialMetrics={{ frame: { x: 0, y: 0, width: 375, height: 800 }, insets: { top: 0, left: 0, right: 0, bottom: 0 } }}>
        <ThemeProvider initialPreference="dark" systemColorScheme="dark">
          <HomeTab />
        </ThemeProvider>
      </SafeAreaProvider>,
    );

    // v1.3: タイトルは "RapidReading"（"2" 削除、中央揃え）
    expect(screen.getByText('RapidReading')).toBeTruthy();
    const greeting = screen.getByTestId('home-greeting');
    expect(greeting.props.children?.toString() ?? '').toMatch(
      /おはようございます|こんにちは|こんばんは|お疲れさまです/,
    );
  });
});
