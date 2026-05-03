/**
 * SessionBuilderView の UI テスト（Sprint 7 / 機能 12）。
 */

import { fireEvent, render, screen } from '@testing-library/react-native';
import React from 'react';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import {
  __resetCustomSession,
  SessionBuilderView,
  type BuilderStep,
} from '@/modules/reading/builder';
import { ThemeProvider } from '@/theme';

const insets = { top: 0, left: 0, right: 0, bottom: 0 };
const metrics = { frame: { x: 0, y: 0, width: 375, height: 800 }, insets };

function renderView(
  onStart: (steps: readonly BuilderStep[]) => void = () => {},
  initialSteps?: readonly BuilderStep[],
): void {
  render(
    <SafeAreaProvider initialMetrics={metrics}>
      <ThemeProvider initialPreference="dark" systemColorScheme="dark">
        <SessionBuilderView
          onStart={onStart}
          {...(initialSteps ? { initialSteps } : {})}
        />
      </ThemeProvider>
    </SafeAreaProvider>,
  );
}

const opts = { includeHiddenElements: true } as const;

describe('SessionBuilderView — empty state', () => {
  beforeEach(() => __resetCustomSession());

  test('初期状態は EmptyState、開始ボタン disabled', () => {
    renderView();
    expect(screen.getByTestId('builder-empty')).toBeTruthy();
    expect(screen.queryByTestId('builder-added-list', opts)).toBeNull();
    const start = screen.getByTestId('builder-start');
    expect(start.props.accessibilityState?.disabled).toBe(true);
  });

  test('カタログには 5 つの手法が表示される', () => {
    renderView();
    expect(screen.getByTestId('builder-catalog-rsvp')).toBeTruthy();
    expect(screen.getByTestId('builder-catalog-chunk')).toBeTruthy();
    expect(screen.getByTestId('builder-catalog-meta')).toBeTruthy();
    expect(screen.getByTestId('builder-catalog-tachist')).toBeTruthy();
    expect(screen.getByTestId('builder-catalog-eye')).toBeTruthy();
  });
});

describe('SessionBuilderView — add / remove / move', () => {
  test('カタログから追加するとリストに表示され、開始ボタンが有効', () => {
    renderView();
    fireEvent.press(screen.getByTestId('builder-add-rsvp'));
    expect(screen.getByTestId('builder-added-0')).toBeTruthy();
    expect(screen.getByTestId('builder-total')).toBeTruthy();
    const start = screen.getByTestId('builder-start');
    expect(start.props.accessibilityState?.disabled).toBe(false);
  });

  test('同じ手法を複数回追加できる（仕様書 機能 12）', () => {
    renderView();
    fireEvent.press(screen.getByTestId('builder-add-eye'));
    fireEvent.press(screen.getByTestId('builder-add-rsvp'));
    fireEvent.press(screen.getByTestId('builder-add-eye'));
    expect(screen.getByTestId('builder-added-0')).toBeTruthy();
    expect(screen.getByTestId('builder-added-1')).toBeTruthy();
    expect(screen.getByTestId('builder-added-2')).toBeTruthy();
  });

  test('削除ボタンで除去', () => {
    renderView();
    fireEvent.press(screen.getByTestId('builder-add-rsvp'));
    fireEvent.press(screen.getByTestId('builder-add-chunk'));
    fireEvent.press(screen.getByTestId('builder-remove-0'));
    // 1 件残る
    expect(screen.getByTestId('builder-added-0')).toBeTruthy();
    expect(screen.queryByTestId('builder-added-1', opts)).toBeNull();
  });

  test('上下ボタンで並替え', () => {
    renderView();
    fireEvent.press(screen.getByTestId('builder-add-rsvp'));
    fireEvent.press(screen.getByTestId('builder-add-chunk'));
    // 0 番目を下に：[chunk, rsvp]
    fireEvent.press(screen.getByTestId('builder-down-0'));
    // 全部存在
    expect(screen.getByTestId('builder-added-0')).toBeTruthy();
    expect(screen.getByTestId('builder-added-1')).toBeTruthy();
    // 1 番目を上に戻す
    fireEvent.press(screen.getByTestId('builder-up-1'));
    expect(screen.getByTestId('builder-added-0')).toBeTruthy();
  });

  test('先頭の上ボタンは disabled', () => {
    renderView();
    fireEvent.press(screen.getByTestId('builder-add-rsvp'));
    fireEvent.press(screen.getByTestId('builder-add-chunk'));
    const up = screen.getByTestId('builder-up-0');
    expect(up.props.accessibilityState?.disabled).toBe(true);
  });

  test('末尾の下ボタンは disabled', () => {
    renderView();
    fireEvent.press(screen.getByTestId('builder-add-rsvp'));
    fireEvent.press(screen.getByTestId('builder-add-chunk'));
    const down = screen.getByTestId('builder-down-1');
    expect(down.props.accessibilityState?.disabled).toBe(true);
  });
});

describe('SessionBuilderView — start callback', () => {
  test('開始ボタンで onStart が呼ばれ、組んだステップが渡る', () => {
    const onStart = jest.fn();
    renderView(onStart);
    fireEvent.press(screen.getByTestId('builder-add-eye'));
    fireEvent.press(screen.getByTestId('builder-add-rsvp'));
    fireEvent.press(screen.getByTestId('builder-start'));
    expect(onStart).toHaveBeenCalledTimes(1);
    const passed = onStart.mock.calls[0]?.[0] as readonly BuilderStep[];
    expect(passed.length).toBe(2);
    expect(passed[0]?.method).toBe('eye');
    expect(passed[1]?.method).toBe('rsvp');
  });
});
