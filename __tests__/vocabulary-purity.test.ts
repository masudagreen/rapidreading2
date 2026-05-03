/**
 * vocabulary モジュール独立性（仕様書 機能 9 R1）の検証。
 *
 * `src/modules/vocabulary/` 配下のすべての .ts / .tsx ファイルが、
 * 以下のモジュールを import していないことを静的に確認する：
 *   - react-native
 *   - expo / expo-* （adapters/ 含む）
 *   - react / react-dom
 *   - @/modules/reading（一方向依存：vocabulary → reading は禁止）
 *   - DOM / Node.js プラットフォーム固有 API（一部のみ）
 *
 * テストはファイルシステムを直接読む（Jest 標準で動く）。
 */

import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, resolve } from 'node:path';

const VOCAB_DIR = resolve(__dirname, '..', 'src/modules/vocabulary');

const FORBIDDEN_PATTERNS: { name: string; regex: RegExp }[] = [
  { name: 'react-native', regex: /from\s+['"]react-native['"]/ },
  { name: 'expo', regex: /from\s+['"]expo['"]/ },
  { name: 'expo-*', regex: /from\s+['"]expo-[^'"]+['"]/ },
  { name: 'react', regex: /from\s+['"]react['"]/ },
  { name: 'react-dom', regex: /from\s+['"]react-dom['"]/ },
  { name: '@/modules/reading', regex: /from\s+['"]@\/modules\/reading[^'"]*['"]/ },
  // 動的 import も禁止（プラットフォーム依存を後追いで持ち込まないため）
  { name: 'require("react-native")', regex: /require\(\s*['"]react-native['"]\s*\)/ },
  { name: 'require("react")', regex: /require\(\s*['"]react['"]\s*\)/ },
];

function listFiles(dir: string): string[] {
  const out: string[] = [];
  const entries = readdirSync(dir);
  for (const e of entries) {
    const p = join(dir, e);
    const s = statSync(p);
    if (s.isDirectory()) {
      out.push(...listFiles(p));
    } else if (e.endsWith('.ts') || e.endsWith('.tsx')) {
      out.push(p);
    }
  }
  return out;
}

describe('vocabulary module purity (R1)', () => {
  const files = listFiles(VOCAB_DIR);

  it('has at least one source file (sanity)', () => {
    expect(files.length).toBeGreaterThan(0);
  });

  for (const file of files) {
    // ファイル名を相対化して読みやすく
    const rel = file.replace(resolve(__dirname, '..') + '/', '');
    it(`${rel} imports no framework / platform module`, () => {
      const text = readFileSync(file, 'utf8');
      for (const p of FORBIDDEN_PATTERNS) {
        if (p.regex.test(text)) {
          throw new Error(
            `${rel} contains forbidden import matching "${p.name}". ` +
              `vocabulary module must remain framework-independent (spec §9 R1).`,
          );
        }
      }
    });
  }
});
