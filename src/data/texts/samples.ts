/**
 * サンプル文章（パブリックドメイン）。
 *
 * v1.1 (Sprint 9 / V2)：
 *   - 5 作品分を**大幅拡充**（v1.0 の冒頭抜粋 → 全文 or 主要章を全文同梱）
 *   - 青空文庫の振り仮名《》や注釈［＃...］は事前に除去済みのプレーンテキスト
 *   - 機能 1 / 機能 2 は `Settings.readingPositions` で「続きから」が可能
 *
 * バンドルサイズ目安：5 作品合計で約 80〜100KB（plain text）
 *   - 「坊っちゃん」は全文だと ~80KB と大きいため、第 1 章（~15KB）に絞った
 *   - その他は実用的な分量で全文または主要部を同梱
 *   - 大型化の余地：v1.2 以降で残りの章 / 別作品を順次追加可能
 *
 * ライセンス：すべて著者没後 70 年経過のパブリックドメイン作品（青空文庫由来）。
 * 詳細は `LICENSE.md` を参照。
 */

import { BOTCHAN_TEXT } from './sources/botchan';
import { RASHOMON_TEXT } from './sources/rashomon';
import { MEROSU_TEXT } from './sources/merosu';
import { CHUMON_TEXT } from './sources/chumon';
import { GONGITSUNE_TEXT } from './sources/gongitsune';

export interface SampleText {
  id: string;
  title: string;
  author: string;
  /** 著者没年。 */
  authorDeceasedYear: number;
  /** 本文（青空文庫の振り仮名《》・注釈［＃...］は除去済みのプレーンテキスト）。 */
  body: string;
  /** 出典 URL（青空文庫等）。 */
  sourceUrl: string;
  /**
   * v1.1：同梱された本文の範囲を人間向けに説明する文字列。
   * 例：「全文」「第 1 章のみ」など。表示用（spec 6 章「出典は訓練画面下部または作品選択画面で必ず表示」）。
   */
  scope: string;
}

export const SAMPLE_TEXTS: readonly SampleText[] = [
  {
    id: 'botchan',
    title: '坊っちゃん',
    author: '夏目漱石',
    authorDeceasedYear: 1916,
    body: BOTCHAN_TEXT,
    sourceUrl: 'https://www.aozora.gr.jp/cards/000148/card752.html',
    scope: '第一章（全文）',
  },
  {
    id: 'rashomon',
    title: '羅生門',
    author: '芥川龍之介',
    authorDeceasedYear: 1927,
    body: RASHOMON_TEXT,
    sourceUrl: 'https://www.aozora.gr.jp/cards/000879/card127.html',
    scope: '全文',
  },
  {
    id: 'merosu',
    title: '走れメロス',
    author: '太宰治',
    authorDeceasedYear: 1948,
    body: MEROSU_TEXT,
    sourceUrl: 'https://www.aozora.gr.jp/cards/000035/card1567.html',
    scope: '全文',
  },
  {
    id: 'chumon',
    title: '注文の多い料理店',
    author: '宮沢賢治',
    authorDeceasedYear: 1933,
    body: CHUMON_TEXT,
    sourceUrl: 'https://www.aozora.gr.jp/cards/000081/card43754.html',
    scope: '全文',
  },
  {
    id: 'gongitsune',
    title: 'ごん狐',
    author: '新美南吉',
    authorDeceasedYear: 1943,
    body: GONGITSUNE_TEXT,
    sourceUrl: 'https://www.aozora.gr.jp/cards/000121/card628.html',
    scope: '全文',
  },
];

/** デフォルト（初回起動時の選択）。 */
export const DEFAULT_SAMPLE_ID = 'botchan';

export function getSampleById(id: string): SampleText | undefined {
  return SAMPLE_TEXTS.find((t) => t.id === id);
}

/**
 * 既読率（0..1）を計算する。
 *
 * - body の長さに対する position の比率
 * - position >= body.length なら 1（完走）
 * - position <= 0 なら 0
 *
 * v1.1 機能 1 / 機能 2 の Setup 画面（ResumeFromCard）で利用。
 */
export function getReadProgressRatio(text: SampleText, position: number): number {
  if (text.body.length === 0) return 0;
  if (position <= 0) return 0;
  if (position >= text.body.length) return 1;
  return position / text.body.length;
}

/**
 * 既読率をパーセント整数で返す（0..100）。
 *
 * 1〜99% の範囲は 1% 刻み（1 未満は 1% に、99 超は 99% にクランプ。100% / 0% は別途）。
 * 例：1234/12000 = 10%、12000/12000 = 100%。
 */
export function getReadProgressPercent(text: SampleText, position: number): number {
  const ratio = getReadProgressRatio(text, position);
  if (ratio === 0) return 0;
  if (ratio >= 1) return 100;
  return Math.max(1, Math.min(99, Math.round(ratio * 100)));
}
