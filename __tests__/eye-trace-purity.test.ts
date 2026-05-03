/**
 * eye-trace モジュールのうち、純粋ロジック層（patterns.ts / engine.ts / index.ts）が
 * react-native / expo / react / DOM API に依存しないことを検証。
 *
 * View 層（EyeTraceSetupView / EyeTraceRunnerView）は除外。
 */

import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

const PURE_FILES = [
  'src/modules/reading/eye-trace/patterns.ts',
  'src/modules/reading/eye-trace/engine.ts',
];

const FORBIDDEN_PATTERNS: { name: string; regex: RegExp }[] = [
  { name: 'react-native', regex: /from\s+['"]react-native['"]/ },
  { name: 'expo', regex: /from\s+['"]expo['"]/ },
  { name: 'expo-*', regex: /from\s+['"]expo-[^'"]+['"]/ },
  { name: 'react', regex: /from\s+['"]react['"]/ },
  { name: 'react-dom', regex: /from\s+['"]react-dom['"]/ },
  { name: '@/components', regex: /from\s+['"]@\/components[^'"]*['"]/ },
  { name: 'document', regex: /\bdocument\.\w/ },
  { name: 'window.', regex: /\bwindow\.\w/ },
];

describe('eye-trace pure layer purity', () => {
  for (const rel of PURE_FILES) {
    it(`${rel} imports no framework / platform module`, () => {
      const path = resolve(__dirname, '..', rel);
      const text = readFileSync(path, 'utf8');
      for (const p of FORBIDDEN_PATTERNS) {
        if (p.regex.test(text)) {
          throw new Error(
            `${rel} contains forbidden import or reference matching "${p.name}". ` +
              `eye-trace pure layer must remain framework-independent (V1.1 機能 20).`,
          );
        }
      }
    });
  }
});
