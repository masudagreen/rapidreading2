import { render, screen, fireEvent, act } from '@testing-library/react-native';
import React from 'react';
import { Text, Pressable } from 'react-native';

import { InMemoryStorageAdapter } from '@/modules/vocabulary/adapters/storage';
import {
  THEME_STORAGE_KEY,
  ThemeProvider,
  useTheme,
  type ThemePreference,
} from '@/theme';

function ThemeProbe(): React.ReactElement {
  const { mode, preference, setPreference, toggleMode, theme } = useTheme();
  return (
    <>
      <Text testID="probe-mode">{mode}</Text>
      <Text testID="probe-preference">{preference}</Text>
      <Text testID="probe-bg-primary">{theme.colors.bg.primary}</Text>
      <Text testID="probe-fg-primary">{theme.colors.fg.primary}</Text>
      <Pressable testID="probe-toggle" onPress={toggleMode}>
        <Text>toggle</Text>
      </Pressable>
      <Pressable testID="probe-set-light" onPress={() => setPreference('light')}>
        <Text>light</Text>
      </Pressable>
      <Pressable testID="probe-set-dark" onPress={() => setPreference('dark')}>
        <Text>dark</Text>
      </Pressable>
      <Pressable
        testID="probe-set-system"
        onPress={() => setPreference('system')}
      >
        <Text>system</Text>
      </Pressable>
    </>
  );
}

describe('ThemeProvider — 機能 17', () => {
  it('defaults to dark mode (initialPreference=dark)', () => {
    render(
      <ThemeProvider initialPreference="dark" systemColorScheme="dark">
        <ThemeProbe />
      </ThemeProvider>,
    );
    expect(screen.getByTestId('probe-mode').props.children).toBe('dark');
    expect(screen.getByTestId('probe-preference').props.children).toBe('dark');
    // ダークモードの bg.primary は system.md の値
    expect(screen.getByTestId('probe-bg-primary').props.children).toBe('#0E1116');
  });

  it('toggleMode switches between dark and light', () => {
    render(
      <ThemeProvider initialPreference="dark" systemColorScheme="dark">
        <ThemeProbe />
      </ThemeProvider>,
    );

    expect(screen.getByTestId('probe-mode').props.children).toBe('dark');
    fireEvent.press(screen.getByTestId('probe-toggle'));
    expect(screen.getByTestId('probe-mode').props.children).toBe('light');
    expect(screen.getByTestId('probe-bg-primary').props.children).toBe('#FAFBFC');
    fireEvent.press(screen.getByTestId('probe-toggle'));
    expect(screen.getByTestId('probe-mode').props.children).toBe('dark');
  });

  it('setPreference accepts dark/light/system (3 択)', () => {
    render(
      <ThemeProvider initialPreference="dark" systemColorScheme="light">
        <ThemeProbe />
      </ThemeProvider>,
    );
    // light 設定
    fireEvent.press(screen.getByTestId('probe-set-light'));
    expect(screen.getByTestId('probe-preference').props.children).toBe('light');
    expect(screen.getByTestId('probe-mode').props.children).toBe('light');

    // system 設定（systemColorScheme=light なので mode=light）
    fireEvent.press(screen.getByTestId('probe-set-system'));
    expect(screen.getByTestId('probe-preference').props.children).toBe('system');
    expect(screen.getByTestId('probe-mode').props.children).toBe('light');

    // dark 設定（明示）
    fireEvent.press(screen.getByTestId('probe-set-dark'));
    expect(screen.getByTestId('probe-preference').props.children).toBe('dark');
    expect(screen.getByTestId('probe-mode').props.children).toBe('dark');
  });

  it('preference=system follows OS color scheme', () => {
    // systemColorScheme=dark のときは dark
    const { rerender } = render(
      <ThemeProvider initialPreference="system" systemColorScheme="dark">
        <ThemeProbe />
      </ThemeProvider>,
    );
    expect(screen.getByTestId('probe-mode').props.children).toBe('dark');

    // systemColorScheme=light に変わると mode=light に追従
    rerender(
      <ThemeProvider initialPreference="system" systemColorScheme="light">
        <ThemeProbe />
      </ThemeProvider>,
    );
    expect(screen.getByTestId('probe-mode').props.children).toBe('light');
  });

  it('persists preference via StorageAdapter (setItem on change)', async () => {
    const storage = new InMemoryStorageAdapter();
    render(
      <ThemeProvider
        initialPreference="dark"
        systemColorScheme="dark"
        storage={storage}
      >
        <ThemeProbe />
      </ThemeProvider>,
    );
    // 何も操作しない時点では未書込
    expect(await storage.getItem(THEME_STORAGE_KEY)).toBeNull();

    fireEvent.press(screen.getByTestId('probe-set-light'));
    // 書込はマイクロタスクで行われるため次 tick まで待つ
    await Promise.resolve();
    expect(await storage.getItem(THEME_STORAGE_KEY)).toBe('light');

    fireEvent.press(screen.getByTestId('probe-set-system'));
    await Promise.resolve();
    expect(await storage.getItem(THEME_STORAGE_KEY)).toBe('system');
  });

  it('hydrates preference from StorageAdapter on mount', async () => {
    const storage = new InMemoryStorageAdapter();
    await storage.setItem(THEME_STORAGE_KEY, 'light');

    let resolveRender!: () => void;
    const rendered = new Promise<void>((r) => {
      resolveRender = r;
    });

    render(
      <ThemeProvider
        initialPreference="dark"
        systemColorScheme="dark"
        storage={storage}
      >
        <ThemeProbe />
      </ThemeProvider>,
    );

    // hydrate は useEffect → async getItem。マイクロタスクを 2 回流して反映を待つ。
    await act(async () => {
      await Promise.resolve();
      await Promise.resolve();
      resolveRender();
      await rendered;
    });

    expect(screen.getByTestId('probe-preference').props.children).toBe('light' satisfies ThemePreference);
    expect(screen.getByTestId('probe-mode').props.children).toBe('light');
  });
});
