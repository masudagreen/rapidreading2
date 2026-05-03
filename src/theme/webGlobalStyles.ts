/**
 * Web 専用のグローバル CSS 注入。
 *
 * RN Web の Pressable は :focus-visible で outline を出すが、ブラウザ標準の
 * 細い outline では Sprint 1 評価で「focus ring が薄い」と指摘された。
 *
 * 仕様書 8.2 a11y 要件：
 * - フォーカスが視認可能
 * - WCAG AA 相当
 *
 * 2px outline + 2px offset のフォーカスリングをグローバルに適用する。
 * Web 専用なので、ネイティブビルドでは何もしない。
 */

import { Platform } from 'react-native';

let injected = false;

export function ensureWebGlobalStyles(): void {
  if (Platform.OS !== 'web') return;
  if (injected) return;
  if (typeof document === 'undefined') return;
  injected = true;

  const css = `
*:focus-visible {
  outline: 2px solid #5EA0FF;
  outline-offset: 2px;
  border-radius: 4px;
}
@media (prefers-color-scheme: light) {
  *:focus-visible {
    outline-color: #1560C8;
  }
}
`;
  const style = document.createElement('style');
  style.setAttribute('data-rapidreading2-focus-styles', '');
  style.appendChild(document.createTextNode(css));
  document.head.appendChild(style);
}
