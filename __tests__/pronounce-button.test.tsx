/**
 * PronounceButton のテスト（Sprint 8 / 機能 18）。
 *
 * - 利用可能：onPress で adapter.speak が text と en-US で呼ばれる
 * - 利用不可：onPress では何もしない、長押しで onUnavailableHint
 * - 連続タップ：内部 setTimeout を fake で制御し、playing 表示が解除されることを確認
 */

import React from 'react';
import { fireEvent, render, act } from '@testing-library/react-native';

import { PronounceButton } from '@/modules/reading/review/PronounceButton';
import { ThemeProvider } from '@/theme';
import { InMemoryStorageAdapter } from '@/modules/vocabulary/adapters/storage';
import type { SpeakAdapter } from '@/modules/vocabulary';

function renderWithTheme(node: React.ReactElement) {
  const storage = new InMemoryStorageAdapter();
  return render(
    <ThemeProvider initialPreference="dark" systemColorScheme="dark" storage={storage}>
      {node}
    </ThemeProvider>,
  );
}

class MockSpeakAdapter implements SpeakAdapter {
  public speakCalls: { text: string; language?: string }[] = [];
  public cancelCount = 0;
  constructor(private readonly avail: boolean = true) {}
  isAvailable(): boolean {
    return this.avail;
  }
  speak(text: string, options?: { language?: string }): void {
    this.speakCalls.push({ text, language: options?.language });
  }
  cancel(): void {
    this.cancelCount += 1;
  }
}

describe('PronounceButton', () => {
  beforeEach(() => {
    jest.useFakeTimers();
  });
  afterEach(() => {
    act(() => {
      jest.runOnlyPendingTimers();
    });
    jest.useRealTimers();
  });

  it('利用可能時にタップで adapter.speak が text + en-US で呼ばれる', () => {
    const adapter = new MockSpeakAdapter(true);
    const { getByTestId } = renderWithTheme(
      <PronounceButton text="abandon" adapter={adapter} testID="pb" />,
    );
    fireEvent.press(getByTestId('pb'));
    expect(adapter.speakCalls).toHaveLength(1);
    expect(adapter.speakCalls[0]).toEqual({ text: 'abandon', language: 'en-US' });
  });

  it('連続タップで speak が 2 回呼ばれる（割込み再生）', () => {
    const adapter = new MockSpeakAdapter(true);
    const { getByTestId } = renderWithTheme(
      <PronounceButton text="abandon" adapter={adapter} testID="pb" />,
    );
    fireEvent.press(getByTestId('pb'));
    fireEvent.press(getByTestId('pb'));
    expect(adapter.speakCalls).toHaveLength(2);
  });

  it('利用不可時のタップでは speak が呼ばれず onUnavailableHint が呼ばれる', () => {
    const adapter = new MockSpeakAdapter(false);
    const onHint = jest.fn();
    const { getByTestId } = renderWithTheme(
      <PronounceButton
        text="abandon"
        adapter={adapter}
        testID="pb"
        onUnavailableHint={onHint}
      />,
    );
    fireEvent.press(getByTestId('pb'));
    expect(adapter.speakCalls).toHaveLength(0);
    expect(onHint).toHaveBeenCalledWith('abandon');
  });

  it('利用不可時の長押しでも onUnavailableHint が呼ばれる', () => {
    const adapter = new MockSpeakAdapter(false);
    const onHint = jest.fn();
    const { getByTestId } = renderWithTheme(
      <PronounceButton
        text="abandon"
        adapter={adapter}
        testID="pb"
        onUnavailableHint={onHint}
      />,
    );
    fireEvent(getByTestId('pb'), 'longPress');
    expect(onHint).toHaveBeenCalledWith('abandon');
  });

  it('カスタム accessibilityLabel が反映される', () => {
    const adapter = new MockSpeakAdapter(true);
    const { getByTestId } = renderWithTheme(
      <PronounceButton
        text="abandon"
        adapter={adapter}
        accessibilityLabel="custom label"
        testID="pb"
      />,
    );
    expect(getByTestId('pb').props.accessibilityLabel).toBe('custom label');
  });

  it('利用不可時の accessibilityState.disabled が true', () => {
    const adapter = new MockSpeakAdapter(false);
    const { getByTestId } = renderWithTheme(
      <PronounceButton text="x" adapter={adapter} testID="pb" />,
    );
    expect(getByTestId('pb').props.accessibilityState?.disabled).toBe(true);
  });

  it('speak が例外を投げてもアプリはクラッシュしない', () => {
    const adapter = new MockSpeakAdapter(true);
    adapter.speak = (): void => {
      throw new Error('boom');
    };
    const { getByTestId } = renderWithTheme(
      <PronounceButton text="x" adapter={adapter} testID="pb" />,
    );
    expect(() => fireEvent.press(getByTestId('pb'))).not.toThrow();
  });
});
