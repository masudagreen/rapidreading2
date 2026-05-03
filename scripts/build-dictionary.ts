/**
 * プリセット辞書 JSON を生成する Node スクリプト。
 *
 * 入力：
 *   - scripts/core-words/tier-{1..4}.ts: 高頻度英単語 2150 語（v1.0、kind="word"）
 *   - scripts/core-words/idioms.ts:      英熟語 200 語（v1.1 新規、kind="idiom"）
 *
 * 出力：src/data/dictionary/preset.json
 *      Word[] 形式（仕様書セクション 11 のスキーマ準拠、v1.1）
 *
 * 実行方法：
 *   npx tsx scripts/build-dictionary.ts
 *
 * v1.1 変更点（V5）：
 *   - 各 Word に `kind: "word" | "idiom"` を付与（仕様書 11.0.1）
 *   - 熟語 200 語以上を同梱
 *   - meta に idiomCount を追加（参考表示用）
 */

import { writeFileSync, mkdirSync } from 'node:fs';
import { dirname, resolve } from 'node:path';

import { CORE_WORDS } from './core-words';
import { loadIdioms } from './core-words/idioms';

type TOEICLevel = '<=500' | '500-700' | '700-900' | '900+';
type WordKind = 'word' | 'idiom';

interface Word {
  id: string;
  en: string;
  ja: string;
  partOfSpeech: string;
  kind: WordKind;
  toeicLevel: TOEICLevel;
  source: 'preset';
}

interface DictionaryFile {
  meta: {
    version: string;
    generatedAt: string;
    license: string;
    licenseUrl: string;
    source: string;
    note: string;
    totalWords: number;
    /** v1.1: 熟語数（参考表示・テスト用）。 */
    idiomCount: number;
    /** v1.1: 単語数（参考表示・テスト用）。 */
    wordCount: number;
    distribution: Record<TOEICLevel, number>;
    /** v1.1: 熟語のみの帯分布（参考表示・テスト用）。 */
    idiomDistribution: Record<TOEICLevel, number>;
  };
  words: Word[];
}

function pickLevel(rank: number, total: number): TOEICLevel {
  // 頻度順 4 等分：rank 0..n-1 を 4 帯に均等割当
  const ratio = rank / total;
  if (ratio < 0.25) return '<=500';
  if (ratio < 0.5) return '500-700';
  if (ratio < 0.75) return '700-900';
  return '900+';
}

function slugWordId(en: string, idx: number): string {
  // id は安定キー。en は重複がない前提だが、念のため idx を suffix。
  const base = en.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  return `w-${String(idx + 1).padStart(4, '0')}-${base}`;
}

function slugIdiomId(en: string, idx: number): string {
  // 熟語は別 prefix（i-）で識別。データ管理画面・テストで識別しやすい
  const base = en.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  return `i-${String(idx + 1).padStart(4, '0')}-${base}`;
}

function build(): DictionaryFile {
  // ----- 単語パート（v1.0 互換）-----
  const seen = new Set<string>();
  const filteredWords: typeof CORE_WORDS = CORE_WORDS.filter((row) => {
    const en = row[0];
    if (seen.has(en)) {
      // eslint-disable-next-line no-console
      console.warn(`[build-dictionary] dropping duplicate word: ${en}`);
      return false;
    }
    seen.add(en);
    return true;
  });

  const totalWords = filteredWords.length;
  const wordList: Word[] = filteredWords.map((row, idx) => {
    const [en, ja, pos] = row;
    const level = pickLevel(idx, totalWords);
    return {
      id: slugWordId(en, idx),
      en,
      ja,
      partOfSpeech: pos,
      kind: 'word' as const,
      toeicLevel: level,
      source: 'preset' as const,
    };
  });

  // ----- 熟語パート（v1.1 新規）-----
  const idiomEntries = loadIdioms();
  const idiomList: Word[] = idiomEntries.map((e, idx) => ({
    id: slugIdiomId(e.en, idx),
    en: e.en,
    ja: e.ja,
    partOfSpeech: e.partOfSpeech,
    kind: 'idiom' as const,
    toeicLevel: e.toeicLevel,
    source: 'preset' as const,
  }));

  // ----- 統合 -----
  const words: Word[] = [...wordList, ...idiomList];

  const distribution: Record<TOEICLevel, number> = {
    '<=500': 0,
    '500-700': 0,
    '700-900': 0,
    '900+': 0,
  };
  const idiomDistribution: Record<TOEICLevel, number> = {
    '<=500': 0,
    '500-700': 0,
    '700-900': 0,
    '900+': 0,
  };
  for (const w of words) {
    distribution[w.toeicLevel] += 1;
    if (w.kind === 'idiom') idiomDistribution[w.toeicLevel] += 1;
  }

  return {
    meta: {
      version: '1.1.0',
      generatedAt: new Date().toISOString(),
      license: 'MIT',
      licenseUrl: 'https://opensource.org/licenses/MIT',
      source:
        'rapidreading2 own curated core word list + idiom list. See src/data/dictionary/LICENSE.md for full attribution.',
      note: 'TOEIC level for words is assigned by rank-based 4-quartile bucketing. Idioms are assigned to TOEIC tiers based on common difficulty heuristics.',
      totalWords: words.length,
      idiomCount: idiomList.length,
      wordCount: wordList.length,
      distribution,
      idiomDistribution,
    },
    words,
  };
}

function main(): void {
  const out = build();
  if (out.meta.wordCount < 1500) {
    throw new Error(
      `Dictionary must have >=1500 words. Got ${out.meta.wordCount}.`,
    );
  }
  if (out.meta.idiomCount < 200) {
    throw new Error(
      `Dictionary must have >=200 idioms (v1.1). Got ${out.meta.idiomCount}.`,
    );
  }
  // 帯分布の最低保証：熟語は各帯に最低 1 語以上
  for (const level of Object.keys(out.meta.idiomDistribution)) {
    const n = out.meta.idiomDistribution[level as TOEICLevel];
    if (n < 1) {
      throw new Error(`Idiom tier ${level} has 0 entries.`);
    }
  }

  const outPath = resolve(__dirname, '..', 'src/data/dictionary/preset.json');
  mkdirSync(dirname(outPath), { recursive: true });
  writeFileSync(outPath, JSON.stringify(out, null, 2) + '\n', 'utf8');

  // eslint-disable-next-line no-console
  console.log(
    `[build-dictionary] wrote ${out.words.length} entries (${out.meta.wordCount} words + ${out.meta.idiomCount} idioms) to ${outPath}`,
  );
  // eslint-disable-next-line no-console
  console.log('[build-dictionary] distribution:', out.meta.distribution);
  // eslint-disable-next-line no-console
  console.log('[build-dictionary] idiom distribution:', out.meta.idiomDistribution);
}

main();
