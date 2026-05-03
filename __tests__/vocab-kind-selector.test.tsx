/**
 * VocabKindSelector — components.md セクション 27（v1.1 新規）。
 *
 * - 3 値（word / idiom / any）が表示される
 * - onChange が呼ばれる
 * - helperText が表示される
 * - a11y label が SR 向けの説明文
 */

import { fireEvent, render, screen } from '@testing-library/react-native';
import React from 'react';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { VocabKindSelector } from '@/components';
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

describe('VocabKindSelector', () => {
  test('3 択ラベル（単語/熟語/両方）が表示される', () => {
    renderWith(
      <VocabKindSelector value="any" onChange={() => {}} testID="vk" />,
    );
    expect(screen.getByText('単語')).toBeTruthy();
    expect(screen.getByText('熟語')).toBeTruthy();
    expect(screen.getByText('両方')).toBeTruthy();
  });

  test('セグメントを押すと onChange が呼ばれる', () => {
    const onChange = jest.fn();
    renderWith(
      <VocabKindSelector value="any" onChange={onChange} testID="vk" />,
    );
    fireEvent.press(screen.getByTestId('vk-word'));
    expect(onChange).toHaveBeenCalledWith('word');
    fireEvent.press(screen.getByTestId('vk-idiom'));
    expect(onChange).toHaveBeenCalledWith('idiom');
  });

  test('既定値 any を渡すと any セグメントが selected', () => {
    renderWith(
      <VocabKindSelector value="any" onChange={() => {}} testID="vk" />,
    );
    expect(screen.getByTestId('vk-any').props.accessibilityState?.selected).toBe(
      true,
    );
    expect(screen.getByTestId('vk-word').props.accessibilityState?.selected).toBe(
      false,
    );
  });

  test('helperText が指定されると表示される', () => {
    renderWith(
      <VocabKindSelector
        value="any"
        onChange={() => {}}
        helperText="両方を出題対象にします。"
        testID="vk"
      />,
    );
    expect(screen.getByTestId('vk-helper')).toBeTruthy();
    expect(screen.getByText('両方を出題対象にします。')).toBeTruthy();
  });

  test('a11y label が SR 用の説明文', () => {
    renderWith(
      <VocabKindSelector value="any" onChange={() => {}} testID="vk" />,
    );
    expect(screen.getByTestId('vk-any').props.accessibilityLabel).toContain(
      '両方',
    );
    expect(screen.getByTestId('vk-idiom').props.accessibilityLabel).toContain(
      '熟語',
    );
  });
});
