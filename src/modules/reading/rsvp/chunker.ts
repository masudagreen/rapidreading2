/**
 * 日本語文節分割
 *
 * RSVP 訓練（仕様書 機能 1）で文章を「自然なチャンク」に分けるための純粋関数。
 * 形態素解析器（kuromoji 等）はバンドルサイズが大きく、Sprint 3 ではオーバースペック。
 * 句読点 + 助詞・助動詞っぽい簡易ルール + 最大文字数で粗く分割する。
 *
 * 分割ポリシー：
 * 1) 句読点（。、！？「」『』）を強い境界として最優先で切る
 * 2) 区切り候補（助詞・助動詞・接続表現の代表的なもの）の直後で切る候補とする
 * 3) ただし極端に短いチャンク（2 文字以下）はその次のチャンクと結合
 * 4) 1 チャンクの最大長を超える場合は強制的に最大長で分割
 *
 * RN / DOM API に依存しない純粋 TypeScript（reading モジュールも純粋を維持しておく）。
 */

/** 句読点・括弧などの「強い」境界文字。 */
const HARD_BOUNDARIES = new Set<string>([
  '。',
  '、',
  '！',
  '？',
  '!',
  '?',
  '「',
  '」',
  '『',
  '』',
  '（',
  '）',
  '(',
  ')',
  '・',
]);

/**
 * 文節境界の候補となる助詞・助動詞・接続表現。
 * 完全な形態素解析はしないが、これらのトークンの「直後」を切れ目候補とする。
 *
 * 注意：日本語の助詞は前後文脈で品詞が変わるため、ここでの判定は簡易ヒューリスティック。
 * 受け入れ基準は「自然なチャンクで読める」程度であり、正確性ではなく可読性を優先する。
 */
const PARTICLES = [
  // 格助詞
  'が',
  'を',
  'に',
  'へ',
  'と',
  'より',
  'から',
  'で',
  'や',
  // 副助詞・係助詞
  'は',
  'も',
  'こそ',
  'さえ',
  'しか',
  'まで',
  'だけ',
  'ばかり',
  'ほど',
  'ぐらい',
  'くらい',
  'など',
  // 接続助詞
  'ので',
  'のに',
  'けれど',
  'けれども',
  'けど',
  'ながら',
  // 終助詞・断定
  'です',
  'ます',
  'だ',
  'である',
];

/** 1 チャンクの最大文字数（M フォントで画面に収まる目安）。 */
const DEFAULT_MAX_CHUNK_LENGTH = 12;
/** これ未満のチャンクは前後と結合する（細切れ防止）。 */
const MIN_CHUNK_LENGTH = 2;

export interface ChunkOptions {
  /** 1 チャンクの最大文字数。既定 12。 */
  maxLength?: number;
  /** 細切れ閾値。これ未満は結合。既定 2。 */
  minLength?: number;
}

/**
 * 文章を文節列に分割する。
 *
 * 改行・連続空白は除去・正規化される。空文字列は空配列。
 */
export function chunkJapanese(text: string, options: ChunkOptions = {}): string[] {
  const maxLength = options.maxLength ?? DEFAULT_MAX_CHUNK_LENGTH;
  const minLength = options.minLength ?? MIN_CHUNK_LENGTH;

  // 改行・連続空白を 1 個の空白に正規化（ただし通常テキスト用の空白は残らない想定）
  const normalized = text.replace(/[\r\n　\s]+/g, '');
  if (normalized.length === 0) return [];

  // ステップ 1: ハード境界で粗く分割
  const segments: string[] = [];
  let buffer = '';
  for (const ch of normalized) {
    if (HARD_BOUNDARIES.has(ch)) {
      // 句読点はその前のチャンクに含める（読みのリズム上、自然）
      buffer += ch;
      if (buffer.length > 0) {
        segments.push(buffer);
        buffer = '';
      }
    } else {
      buffer += ch;
    }
  }
  if (buffer.length > 0) segments.push(buffer);

  // ステップ 2: 各セグメントを助詞境界 + 最大長でさらに分割
  const result: string[] = [];
  for (const seg of segments) {
    result.push(...splitByParticles(seg, maxLength));
  }

  // ステップ 3: 最大長を超えるものを強制分割
  const enforced: string[] = [];
  for (const c of result) {
    if (c.length <= maxLength) {
      enforced.push(c);
    } else {
      for (let i = 0; i < c.length; i += maxLength) {
        enforced.push(c.slice(i, i + maxLength));
      }
    }
  }

  // ステップ 4: 短すぎるチャンクを次（または前）のチャンクと結合
  return mergeShortChunks(enforced, minLength, maxLength);
}

/** 1 セグメント内を助詞の直後で切る候補に分ける。 */
function splitByParticles(seg: string, maxLength: number): string[] {
  if (seg.length <= maxLength / 2) {
    // 元から短ければ、無理に分割しない
    return [seg];
  }
  const out: string[] = [];
  let current = '';
  let i = 0;
  while (i < seg.length) {
    const ch = seg[i] ?? '';
    current += ch;
    // 助詞マッチを最長一致で確認
    const matched = matchParticleAtEnd(current);
    if (matched && current.length >= 3) {
      out.push(current);
      current = '';
    } else if (current.length >= maxLength) {
      out.push(current);
      current = '';
    }
    i += 1;
  }
  if (current.length > 0) out.push(current);
  return out.length > 0 ? out : [seg];
}

/** 末尾が助詞で終わっているか（最長一致）。 */
function matchParticleAtEnd(s: string): boolean {
  // 長いものから順にマッチ（"けれども" を "けれど" より優先）
  const sorted = PARTICLES.slice().sort((a, b) => b.length - a.length);
  for (const p of sorted) {
    if (s.endsWith(p)) return true;
  }
  return false;
}

/**
 * `chunkJapanese` の結果を N 文節ずつまとめる（Sprint 4 機能 2 チャンク読み用）。
 *
 * 例：`chunkJapanese("...") = ["主人は", "時々", "私の方を", "見て"]` のとき
 *     `chunkJapaneseGrouped(text, 2)` は `["主人は 時々", "私の方を 見て"]` を返す。
 *
 * - 文節間は半角スペース 1 文字で連結（screens.md 4.2「区切りが見えるように」）
 * - 末尾の余り文節数 < groupSize の場合は最後のグループとしてそのまま返す
 *   （短いチャンクで終わっても可。仕様上、表示時間は文字数比例なので短くて OK）
 * - groupSize <= 0 の異常値は 1 にフォールバック（グルーピングなし）
 *
 * 純粋関数。テスト容易性を最優先。
 */
export function chunkJapaneseGrouped(
  text: string,
  groupSize: number,
  options: ChunkOptions = {},
): string[] {
  const size = Math.max(1, Math.floor(groupSize));
  const base = chunkJapanese(text, options);
  if (base.length === 0) return [];
  if (size === 1) return base;

  const out: string[] = [];
  for (let i = 0; i < base.length; i += size) {
    const slice = base.slice(i, i + size);
    out.push(slice.join(' '));
  }
  return out;
}

/** 短すぎるチャンクを前後と結合（ただし最大長は超えない）。 */
function mergeShortChunks(chunks: string[], minLength: number, maxLength: number): string[] {
  if (chunks.length === 0) return chunks;
  const out: string[] = [];
  for (let i = 0; i < chunks.length; i += 1) {
    const cur = chunks[i] ?? '';
    if (cur.length === 0) continue;
    if (cur.length < minLength) {
      // 句読点だけの短いチャンクは「前のチャンク」に結合するのが自然
      // （「猫である」+「。」→「猫である。」）
      const prev = out[out.length - 1];
      if (prev !== undefined && prev.length + cur.length <= maxLength) {
        out[out.length - 1] = prev + cur;
        continue;
      }
      // 前が無い / オーバーする場合は次のチャンクに繰り上げる
      const next = chunks[i + 1];
      if (next !== undefined && cur.length + next.length <= maxLength) {
        chunks[i + 1] = cur + next;
        continue;
      }
    }
    out.push(cur);
  }
  return out;
}
