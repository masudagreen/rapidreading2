/**
 * elevation トークンを RN/Web 共通の style オブジェクトに展開するヘルパ。
 *
 * `Platform.select` の overload 型が iOS/Android/Web で揃わないため、
 * 直接 `Platform.OS` で分岐する。
 */

import { Platform, type ViewStyle } from 'react-native';

import type { ElevationToken } from './tokens';

export function elevationStyle(token: ElevationToken): ViewStyle | undefined {
  if (Platform.OS === 'ios') {
    return token.ios;
  }
  if (Platform.OS === 'android') {
    return { elevation: token.android } as ViewStyle;
  }
  if (Platform.OS === 'web') {
    // react-native-web は style.boxShadow を解釈する
    return { boxShadow: token.web } as unknown as ViewStyle;
  }
  return undefined;
}
