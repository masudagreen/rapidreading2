/**
 * MiniProgressBar — components.md セクション 28（v1.1 新規）。
 *
 * - value のクランプ（負値/1超）
 * - パーセント表示の出し分け（showPercent）
 * - a11y（progressbar role + accessibilityValue）
 * - 親で説明済みのとき accessibilityLabel="" で SR 抑止できる
 */

import { render, screen } from '@testing-library/react-native';
import React from 'react';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { MiniProgressBar } from '@/components';
import { ThemeProvider } from '@/theme';

const insets = { top: 0, left: 0, right: 0, bottom: 0 };
const metrics = { frame: { x: 0, y: 0, width: 375, height: 800 }, insets };

function renderWith(node: React.ReactElement): void {
  render(
    <SafeAreaProvider initialMetrics={metrics}>
      <ThemeProvider initialPreference="dark" systemColorScheme="dark">
        {node}
      </ThemeProvider>
    </SafeAreaProvider>,
  );
}

describe('MiniProgressBar', () => {
  // パーセント Text は accessibilityElementsHidden なので hidden を含めて取得する
  const opts = { includeHiddenElements: true } as const;

  test('value=0.13 で 13% を表示する', () => {
    renderWith(<MiniProgressBar value={0.13} testID="mini" />);
    const t = screen.getByTestId('mini-percent', opts);
    // children は ["13", "%"] の配列に分割される
    expect(JSON.stringify(t.props.children)).toContain('13');
  });

  test('value=0 では 0% を表示する', () => {
    renderWith(<MiniProgressBar value={0} testID="mini" />);
    const t = screen.getByTestId('mini-percent', opts);
    expect(JSON.stringify(t.props.children)).toContain('0');
  });

  test('value=1.5 は 100% にクランプされる', () => {
    renderWith(<MiniProgressBar value={1.5} testID="mini" />);
    const t = screen.getByTestId('mini-percent', opts);
    expect(JSON.stringify(t.props.children)).toContain('100');
  });

  test('負値は 0% にクランプされる', () => {
    renderWith(<MiniProgressBar value={-0.5} testID="mini" />);
    const t = screen.getByTestId('mini-percent', opts);
    expect(JSON.stringify(t.props.children)).toContain('0');
  });

  test('showPercent=false ならテキストを描画しない', () => {
    renderWith(<MiniProgressBar value={0.5} showPercent={false} testID="mini" />);
    expect(screen.queryByTestId('mini-percent', opts)).toBeNull();
  });

  test('accessibilityLabel が空文字なら SR ロールも無効化される', () => {
    renderWith(
      <MiniProgressBar value={0.5} accessibilityLabel="" testID="mini" />,
    );
    const root = screen.getByTestId('mini');
    // role が undefined になる（progressbar として読み上げられない）
    expect(root.props.accessibilityRole).toBeUndefined();
  });

  test('既定 accessibilityLabel は「N パーセント完了」', () => {
    renderWith(<MiniProgressBar value={0.42} testID="mini" />);
    const root = screen.getByTestId('mini');
    expect(root.props.accessibilityRole).toBe('progressbar');
    expect(root.props.accessibilityValue?.now).toBe(42);
    expect(root.props.accessibilityValue?.text).toContain('42');
  });
});
