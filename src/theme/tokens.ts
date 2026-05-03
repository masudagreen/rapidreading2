/**
 * デザイントークン
 *
 * Designer の `docs/design/system.md` を完全転写したもの。
 * 値（hex / 数値）・コントラスト基準・命名はすべて system.md に従う。
 * 値の変更は Designer の amendment フローを経由すること（Generator 独断で変更しない）。
 *
 * 本ファイルはアプリ全層から参照されるため React Native / DOM API などに
 * 直接依存しない（純データ）。
 */

export type ThemeMode = 'dark' | 'light';

// ------------------------------------------------------------
// 1. カラートークン
// ------------------------------------------------------------

/**
 * system.md セクション 1.1 の命名規則 `color.<role>.<modifier>` に従う。
 * フラット表現（`bgPrimary` ではなく `bg.primary`）に近い形を JS オブジェクトで再現する。
 */
export interface ColorTokens {
  bg: {
    primary: string;
    secondary: string;
  };
  surface: {
    primary: string;
    elevated: string;
  };
  fg: {
    primary: string;
    secondary: string;
    muted: string;
    disabled: string;
    inverse: string;
  };
  border: {
    subtle: string;
    default: string;
    focus: string;
  };
  accent: {
    primary: string;
    secondary: string;
  };
  success: string;
  warning: string;
  danger: string;
  unseen: string;
  unseenFg: string;
  info: string;
  overlay: string;
  training: {
    bg: string;
    fg: string;
    fgDim: string;
  };
}

const darkColors: ColorTokens = {
  bg: {
    primary: '#0E1116',
    secondary: '#161A21',
  },
  surface: {
    primary: '#1C2027',
    elevated: '#252A33',
  },
  fg: {
    primary: '#F2F4F7',
    secondary: '#B8BFCC',
    muted: '#9098A8',
    disabled: '#4A5160',
    inverse: '#0E1116',
  },
  border: {
    subtle: '#262B33',
    default: '#3A414C',
    focus: '#7BB7FF',
  },
  accent: {
    primary: '#5EA0FF',
    secondary: '#8E7DFF',
  },
  success: '#3DD68C',
  warning: '#FFB851',
  danger: '#FF6B6B',
  unseen: '#C9518E',
  unseenFg: '#E68FBE',
  info: '#5EA0FF',
  overlay: 'rgba(0,0,0,0.6)',
  training: {
    bg: '#000000',
    fg: '#FFFFFF',
    fgDim: '#9AA1AC',
  },
};

const lightColors: ColorTokens = {
  bg: {
    primary: '#FAFBFC',
    secondary: '#F1F3F6',
  },
  surface: {
    primary: '#FFFFFF',
    elevated: '#FFFFFF',
  },
  fg: {
    primary: '#0E1116',
    secondary: '#3A414C',
    muted: '#5C6470',
    disabled: '#B8BFCC',
    inverse: '#FFFFFF',
  },
  border: {
    subtle: '#E5E8EC',
    default: '#CFD4DC',
    focus: '#1560C8',
  },
  accent: {
    primary: '#1560C8',
    secondary: '#5840C0',
  },
  success: '#0E7A40',
  warning: '#9C5A00',
  danger: '#C12E2E',
  unseen: '#A53670',
  // ライト時の unseen.fg は system.md に明示無し。`unseen` と同値で AA を確保。
  unseenFg: '#A53670',
  info: '#1560C8',
  overlay: 'rgba(15,17,22,0.45)',
  training: {
    bg: '#FFFFFF',
    fg: '#0E1116',
    fgDim: '#5C6470',
  },
};

export const colorsByMode: Record<ThemeMode, ColorTokens> = {
  dark: darkColors,
  light: lightColors,
};

// ------------------------------------------------------------
// 2. タイポグラフィ
// ------------------------------------------------------------

export interface TypeToken {
  size: number;
  lineHeight: number;
  weight: '400' | '500' | '600' | '700';
}

export const typography = {
  display: { size: 32, lineHeight: 40, weight: '700' as const },
  h1: { size: 24, lineHeight: 32, weight: '700' as const },
  h2: { size: 20, lineHeight: 28, weight: '600' as const },
  h3: { size: 17, lineHeight: 24, weight: '600' as const },
  body: { size: 15, lineHeight: 22, weight: '400' as const },
  bodyStrong: { size: 15, lineHeight: 22, weight: '600' as const },
  caption: { size: 13, lineHeight: 18, weight: '400' as const },
  micro: { size: 11, lineHeight: 14, weight: '500' as const },
} as const satisfies Record<string, TypeToken>;

export type TypeName = keyof typeof typography;

/** 訓練文用ダイナミックサイズ（system.md 2.3）。 */
export const trainingFontSize = {
  rsvp: { S: 24, M: 32, L: 44 },
  taki: { S: 28, M: 40, L: 56 },
} as const;

// ------------------------------------------------------------
// 3. スペーシング（8pt グリッド）
// ------------------------------------------------------------

export const spacing = {
  xxs: 2,
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  '2xl': 32,
  '3xl': 48,
} as const;

export type SpacingToken = keyof typeof spacing;

// ------------------------------------------------------------
// 4. 角丸
// ------------------------------------------------------------

export const radius = {
  sm: 6,
  md: 10,
  lg: 14,
  xl: 20,
  pill: 9999,
} as const;

export type RadiusToken = keyof typeof radius;

// ------------------------------------------------------------
// 5. シャドウ／エレベーション
// ------------------------------------------------------------

export interface ElevationToken {
  /** iOS 系 shadow 値（react-native style 互換）。 */
  ios: {
    shadowColor: string;
    shadowOffset: { width: number; height: number };
    shadowOpacity: number;
    shadowRadius: number;
  };
  /** Android elevation。 */
  android: number;
  /** Web の box-shadow 文字列（react-native-web は style.boxShadow を解釈）。 */
  web: string;
}

export const elevation: Record<'0' | '1' | '2' | '3', ElevationToken> = {
  '0': {
    ios: {
      shadowColor: '#000',
      shadowOffset: { width: 0, height: 0 },
      shadowOpacity: 0,
      shadowRadius: 0,
    },
    android: 0,
    web: 'none',
  },
  '1': {
    ios: {
      shadowColor: '#000',
      shadowOffset: { width: 0, height: 1 },
      shadowOpacity: 0.08,
      shadowRadius: 2,
    },
    android: 1,
    web: '0 1px 2px rgba(0,0,0,.08)',
  },
  '2': {
    ios: {
      shadowColor: '#000',
      shadowOffset: { width: 0, height: 2 },
      shadowOpacity: 0.12,
      shadowRadius: 6,
    },
    android: 3,
    web: '0 2px 6px rgba(0,0,0,.12)',
  },
  '3': {
    ios: {
      shadowColor: '#000',
      shadowOffset: { width: 0, height: 4 },
      shadowOpacity: 0.16,
      shadowRadius: 12,
    },
    android: 6,
    web: '0 4px 12px rgba(0,0,0,.16)',
  },
};

// ------------------------------------------------------------
// 6. アニメーション・モーション
// ------------------------------------------------------------

export const motion = {
  duration: {
    fast: 120,
    medium: 220,
    slow: 360,
  },
  easing: {
    easeOut: 'cubic-bezier(0.16, 1, 0.3, 1)',
    easeIn: 'cubic-bezier(0.7, 0, 0.84, 0)',
    standard: 'cubic-bezier(0.2, 0, 0.2, 1)',
    linear: 'linear',
  },
} as const;

// ------------------------------------------------------------
// 7. アイコンサイズ
// ------------------------------------------------------------

export const iconSize = {
  xs: 16,
  sm: 20,
  md: 24,
  lg: 32,
} as const;

// ------------------------------------------------------------
// 9. レスポンシブ／ブレークポイント
// ------------------------------------------------------------

export const breakpoints = {
  xs: 0,
  sm: 360,
  md: 375,
  lg: 768,
  xl: 1280,
} as const;

// ------------------------------------------------------------
// テーマ集約オブジェクト
// ------------------------------------------------------------

export interface ThemeTokens {
  mode: ThemeMode;
  colors: ColorTokens;
  spacing: typeof spacing;
  radius: typeof radius;
  typography: typeof typography;
  trainingFontSize: typeof trainingFontSize;
  elevation: typeof elevation;
  motion: typeof motion;
  iconSize: typeof iconSize;
  breakpoints: typeof breakpoints;
}

export function buildTheme(mode: ThemeMode): ThemeTokens {
  return {
    mode,
    colors: colorsByMode[mode],
    spacing,
    radius,
    typography,
    trainingFontSize,
    elevation,
    motion,
    iconSize,
    breakpoints,
  };
}
