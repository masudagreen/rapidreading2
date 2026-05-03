import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';

import type { StorageAdapter } from '@/modules/vocabulary/types';

import { buildTheme, type ThemeMode, type ThemeTokens } from './tokens';

/**
 * ThemeProvider — 機能 17 の本実装。
 *
 * 仕様（spec.md 機能 17 受け入れ基準）：
 * - 初回起動時はダーク
 * - 設定で「ダーク / ライト / システム連動」の 3 択切替
 * - 切替が即時に画面全体に反映される
 * - 永続化（StorageAdapter 経由）
 *
 * StorageAdapter は呼び出し側（app/_layout.tsx）が DI する。
 * （AsyncStorage / localStorage / インメモリ — テスト時はモックを渡す）
 */

export type ThemePreference = ThemeMode | 'system';

const STORAGE_KEY = 'rapidreading2:theme:preference';

interface ThemeContextValue {
  /** 現在のトークン（モード解決済み）。 */
  theme: ThemeTokens;
  /** 実際に表示中のモード。`preference === 'system'` の場合は OS 連動の結果。 */
  mode: ThemeMode;
  /** ユーザーが設定した好み。3 択。 */
  preference: ThemePreference;
  /** 好みを設定し、永続化する。即時反映。 */
  setPreference: (pref: ThemePreference) => void;
  /** dark ⇄ light のトグル（system 中なら現在の解決結果を起点に切替）。 */
  toggleMode: () => void;
}

const ThemeContext = createContext<ThemeContextValue | undefined>(undefined);

interface ThemeProviderProps {
  children: React.ReactNode;
  /**
   * 初期 preference。Storage からの読込が完了するまでの暫定値として使う。
   * 既定は `'dark'`（仕様 機能 17：初回起動はダーク）。
   */
  initialPreference?: ThemePreference;
  /**
   * OS のカラースキーム。`useColorScheme()` を Provider 外側で受けて渡す。
   * `null` / `undefined` 時は dark にフォールバック（夜間使用優先）。
   */
  systemColorScheme?: ThemeMode | null | undefined;
  /**
   * 永続化アダプタ。未指定時は無永続（メモリのみ）。
   */
  storage?: StorageAdapter;
}

function resolveSystem(scheme: ThemeMode | null | undefined): ThemeMode {
  return scheme === 'light' ? 'light' : 'dark';
}

function isThemePreference(value: unknown): value is ThemePreference {
  return value === 'dark' || value === 'light' || value === 'system';
}

export function ThemeProvider({
  children,
  initialPreference = 'dark',
  systemColorScheme,
  storage,
}: ThemeProviderProps): React.ReactElement {
  const [preference, setPreferenceState] = useState<ThemePreference>(initialPreference);

  // hydrate from storage（クライアント起動時のみ）
  const hydratedRef = useRef(false);
  useEffect(() => {
    if (!storage || hydratedRef.current) return;
    hydratedRef.current = true;
    let cancelled = false;
    void (async () => {
      try {
        const raw = await storage.getItem(STORAGE_KEY);
        if (!cancelled && isThemePreference(raw)) {
          setPreferenceState(raw);
        }
      } catch {
        // 永続化読込失敗時は initialPreference のままで起動
        // screens.md 1.2 の error 状態に該当（Toast は Sprint 7 で実装）
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [storage]);

  const setPreference = useCallback(
    (pref: ThemePreference) => {
      setPreferenceState(pref);
      if (storage) {
        // fire-and-forget。失敗してもアプリ動作は継続。
        void storage.setItem(STORAGE_KEY, pref).catch(() => {});
      }
    },
    [storage],
  );

  const mode: ThemeMode =
    preference === 'system' ? resolveSystem(systemColorScheme) : preference;

  const toggleMode = useCallback(() => {
    setPreferenceState((prev) => {
      const current: ThemeMode =
        prev === 'system' ? resolveSystem(systemColorScheme) : prev;
      const next: ThemeMode = current === 'dark' ? 'light' : 'dark';
      if (storage) {
        void storage.setItem(STORAGE_KEY, next).catch(() => {});
      }
      return next;
    });
  }, [storage, systemColorScheme]);

  const value = useMemo<ThemeContextValue>(
    () => ({
      theme: buildTheme(mode),
      mode,
      preference,
      setPreference,
      toggleMode,
    }),
    [mode, preference, setPreference, toggleMode],
  );

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useTheme(): ThemeContextValue {
  const ctx = useContext(ThemeContext);
  if (!ctx) {
    throw new Error('useTheme must be used inside ThemeProvider');
  }
  return ctx;
}

/** テスト・SSR 用：ストレージキー名（外部から参照する場合のみ）。 */
export const THEME_STORAGE_KEY = STORAGE_KEY;
