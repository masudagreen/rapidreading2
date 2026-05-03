/**
 * 英熟語コアリスト（v1.1 新規）。
 *
 * - 形式: [熟語, 日本語訳（簡易）, partOfSpeech]（partOfSpeech は常に "idiom"）
 * - 重複なし（en 列でユニーク）
 * - 4 帯（<=500 / 500-700 / 700-900 / 900+）に分けて 50 語ずつ配置
 *   = 合計 200 語。spec 機能 9 の「200+」要件を満たす
 *
 * 単語綴り自体は事実データ（一般的な英熟語）。訳・並びは本プロジェクトの編集。
 * MIT ライセンス（独自編纂）。詳細出典・ライセンスは src/data/dictionary/LICENSE.md を参照。
 */

import type { CoreWordRow } from '../core-words';

/** 基礎（高校〜TOEIC 500 レベル）50 語 */
const TIER_1_IDIOMS: readonly CoreWordRow[] = [
  ['a lot of', 'たくさんの', 'idiom'],
  ['a few', '少しの', 'idiom'],
  ['a little', '少しの', 'idiom'],
  ['for example', '例えば', 'idiom'],
  ['of course', 'もちろん', 'idiom'],
  ['at first', '最初は', 'idiom'],
  ['at last', 'ついに', 'idiom'],
  ['at home', '家で', 'idiom'],
  ['at night', '夜に', 'idiom'],
  ['at school', '学校で', 'idiom'],
  ['in the morning', '朝に', 'idiom'],
  ['in the evening', '夕方に', 'idiom'],
  ['in front of', '〜の前に', 'idiom'],
  ['next to', '〜の隣に', 'idiom'],
  ['such as', '〜のような', 'idiom'],
  ['look at', '〜を見る', 'idiom'],
  ['look for', '〜を探す', 'idiom'],
  ['look like', '〜のように見える', 'idiom'],
  ['listen to', '〜を聞く', 'idiom'],
  ['talk to', '〜と話す', 'idiom'],
  ['talk about', '〜について話す', 'idiom'],
  ['get up', '起きる', 'idiom'],
  ['stand up', '立ち上がる', 'idiom'],
  ['sit down', '座る', 'idiom'],
  ['go to bed', '寝る', 'idiom'],
  ['wake up', '目覚める', 'idiom'],
  ['put on', '〜を身に着ける', 'idiom'],
  ['take off', '〜を脱ぐ／離陸する', 'idiom'],
  ['turn on', '〜をつける', 'idiom'],
  ['turn off', '〜を消す', 'idiom'],
  ['come from', '〜出身である', 'idiom'],
  ['go out', '外出する', 'idiom'],
  ['come back', '戻る', 'idiom'],
  ['go on', '続ける', 'idiom'],
  ['help with', '〜を手伝う', 'idiom'],
  ['wait for', '〜を待つ', 'idiom'],
  ['arrive at', '〜に到着する', 'idiom'],
  ['get to', '〜に到着する', 'idiom'],
  ['be from', '〜出身である', 'idiom'],
  ['be good at', '〜が得意である', 'idiom'],
  ['be interested in', '〜に興味がある', 'idiom'],
  ['be afraid of', '〜を恐れている', 'idiom'],
  ['be late for', '〜に遅れる', 'idiom'],
  ['be ready for', '〜の準備ができている', 'idiom'],
  ['have to', '〜しなければならない', 'idiom'],
  ['want to', '〜したい', 'idiom'],
  ['would like to', '〜したい（丁寧）', 'idiom'],
  ['how about', '〜はどうですか', 'idiom'],
  ['kind of', '〜のような', 'idiom'],
  ['lots of', 'たくさんの', 'idiom'],
];

/** 中級（TOEIC 500-700 レベル）50 語 */
const TIER_2_IDIOMS: readonly CoreWordRow[] = [
  ['look forward to', '〜を楽しみにしている', 'idiom'],
  ['take care of', '〜の世話をする', 'idiom'],
  ['get along with', '〜とうまくやる', 'idiom'],
  ['give up', 'あきらめる', 'idiom'],
  ['put off', '延期する', 'idiom'],
  ['take place', '行われる', 'idiom'],
  ['make sense', '意味をなす', 'idiom'],
  ['as soon as', '〜するとすぐに', 'idiom'],
  ['as well as', '〜と同様に', 'idiom'],
  ['so far', 'これまでのところ', 'idiom'],
  ['by the way', 'ところで', 'idiom'],
  ['on time', '時間通りに', 'idiom'],
  ['in time', '間に合って', 'idiom'],
  ['in fact', '実際は', 'idiom'],
  ['for sure', '確実に', 'idiom'],
  ['right away', 'すぐに', 'idiom'],
  ['all of a sudden', '突然', 'idiom'],
  ['after all', '結局', 'idiom'],
  ['at the same time', '同時に', 'idiom'],
  ['at least', '少なくとも', 'idiom'],
  ['at most', '多くとも', 'idiom'],
  ['according to', '〜によれば', 'idiom'],
  ['because of', '〜のために', 'idiom'],
  ['thanks to', '〜のおかげで', 'idiom'],
  ['due to', '〜のために', 'idiom'],
  ['instead of', '〜の代わりに', 'idiom'],
  ['in addition to', '〜に加えて', 'idiom'],
  ['on the other hand', '一方で', 'idiom'],
  ['on the way', '途中で', 'idiom'],
  ['point out', '〜を指摘する', 'idiom'],
  ['find out', '〜を見つけ出す', 'idiom'],
  ['figure out', '〜を理解する', 'idiom'],
  ['work out', 'うまくいく／運動する', 'idiom'],
  ['hand in', '〜を提出する', 'idiom'],
  ['hand out', '〜を配布する', 'idiom'],
  ['hold on', '待って', 'idiom'],
  ['hang up', '電話を切る', 'idiom'],
  ['call back', '折り返し電話する', 'idiom'],
  ['catch up with', '〜に追いつく', 'idiom'],
  ['keep up with', '〜に遅れずについていく', 'idiom'],
  ['run out of', '〜を切らす', 'idiom'],
  ['take advantage of', '〜を活用する', 'idiom'],
  ['make up for', '〜を埋め合わせる', 'idiom'],
  ['look up', '〜を調べる', 'idiom'],
  ['set up', '〜を設立する', 'idiom'],
  ['show up', '現れる', 'idiom'],
  ['turn out', '結果として〜になる', 'idiom'],
  ['put up with', '〜を我慢する', 'idiom'],
  ['come up with', '〜を思いつく', 'idiom'],
  ['look up to', '〜を尊敬する', 'idiom'],
];

/** 上級（TOEIC 700-900 レベル）50 語 */
const TIER_3_IDIOMS: readonly CoreWordRow[] = [
  ['in spite of', '〜にもかかわらず', 'idiom'],
  ['by means of', '〜の手段で', 'idiom'],
  ['on behalf of', '〜を代表して', 'idiom'],
  ['in terms of', '〜の観点から', 'idiom'],
  ['in regard to', '〜に関して', 'idiom'],
  ['with regard to', '〜に関して', 'idiom'],
  ['as a result', '結果として', 'idiom'],
  ['as a matter of fact', '実は', 'idiom'],
  ['for the sake of', '〜のために', 'idiom'],
  ['in case of', '〜の場合に', 'idiom'],
  ['in the long run', '長期的には', 'idiom'],
  ['in the short term', '短期的には', 'idiom'],
  ['in advance', '前もって', 'idiom'],
  ['in charge of', '〜を担当して', 'idiom'],
  ['in favor of', '〜に賛成して', 'idiom'],
  ['in line with', '〜に沿って', 'idiom'],
  ['in response to', '〜に応じて', 'idiom'],
  ['in addition', 'さらに', 'idiom'],
  ['by no means', '決して〜ない', 'idiom'],
  ['by all means', 'ぜひとも', 'idiom'],
  ['take into account', '〜を考慮に入れる', 'idiom'],
  ['take into consideration', '〜を考慮する', 'idiom'],
  ['take part in', '〜に参加する', 'idiom'],
  ['be aware of', '〜に気づいている', 'idiom'],
  ['be capable of', '〜ができる', 'idiom'],
  ['be in charge of', '〜を担当している', 'idiom'],
  ['be involved in', '〜に関わっている', 'idiom'],
  ['be subject to', '〜の対象となる', 'idiom'],
  ['be supposed to', '〜することになっている', 'idiom'],
  ['be willing to', '〜する意志がある', 'idiom'],
  ['be entitled to', '〜の権利がある', 'idiom'],
  ['be eligible for', '〜の資格がある', 'idiom'],
  ['carry out', '〜を実行する', 'idiom'],
  ['bring about', '〜をもたらす', 'idiom'],
  ['put up with', '〜を我慢する', 'idiom'], // 重複は自動排除
  ['look into', '〜を調査する', 'idiom'],
  ['account for', '〜を説明する', 'idiom'],
  ['call for', '〜を必要とする', 'idiom'],
  ['cope with', '〜に対処する', 'idiom'],
  ['deal with', '〜を扱う', 'idiom'],
  ['focus on', '〜に集中する', 'idiom'],
  ['rely on', '〜に頼る', 'idiom'],
  ['count on', '〜を当てにする', 'idiom'],
  ['depend on', '〜に依存する', 'idiom'],
  ['result in', '〜という結果になる', 'idiom'],
  ['lead to', '〜につながる', 'idiom'],
  ['contribute to', '〜に貢献する', 'idiom'],
  ['refer to', '〜を参照する', 'idiom'],
  ['apply for', '〜に応募する', 'idiom'],
  ['look down on', '〜を見下す', 'idiom'],
  ['stand for', '〜を表す', 'idiom'],
  ['stand out', '目立つ', 'idiom'],
  ['put forward', '〜を提案する', 'idiom'],
];

/** 最上級（TOEIC 900+ レベル）50 語 */
const TIER_4_IDIOMS: readonly CoreWordRow[] = [
  ['in lieu of', '〜の代わりに', 'idiom'],
  ['in light of', '〜を考慮して', 'idiom'],
  ['by virtue of', '〜のおかげで', 'idiom'],
  ['for the time being', '当分の間', 'idiom'],
  ['at the expense of', '〜を犠牲にして', 'idiom'],
  ['at the mercy of', '〜のなすがままに', 'idiom'],
  ['on the verge of', '〜の瀬戸際で', 'idiom'],
  ['on the brink of', '〜の寸前で', 'idiom'],
  ['in the wake of', '〜の結果として', 'idiom'],
  ['in the midst of', '〜の真っ只中で', 'idiom'],
  ['in the absence of', '〜がない場合に', 'idiom'],
  ['in the face of', '〜に直面して', 'idiom'],
  ['in conjunction with', '〜と連携して', 'idiom'],
  ['in compliance with', '〜に従って', 'idiom'],
  ['in pursuit of', '〜を追求して', 'idiom'],
  ['in the vicinity of', '〜の近くで', 'idiom'],
  ['for fear of', '〜を恐れて', 'idiom'],
  ['for lack of', '〜の不足のため', 'idiom'],
  ['by way of', '〜を経由して', 'idiom'],
  ['with the exception of', '〜を除いて', 'idiom'],
  ['take it for granted', '〜を当然と思う', 'idiom'],
  ['take liberties with', '〜を勝手に扱う', 'idiom'],
  ['take issue with', '〜に異議を唱える', 'idiom'],
  ['hold accountable', '〜の責任を負わせる', 'idiom'],
  ['weigh in on', '〜について意見を述べる', 'idiom'],
  ['shed light on', '〜を明らかにする', 'idiom'],
  ['bring to light', '〜を明るみに出す', 'idiom'],
  ['come to terms with', '〜を受け入れる', 'idiom'],
  ['get the hang of', '〜のコツをつかむ', 'idiom'],
  ['get to grips with', '〜に取り組む', 'idiom'],
  ['put a damper on', '〜に水を差す', 'idiom'],
  ['put into perspective', '〜を正しく理解する', 'idiom'],
  ['cut corners', '手を抜く', 'idiom'],
  ['break the ice', '緊張をほぐす', 'idiom'],
  ['hit the nail on the head', '的を射る', 'idiom'],
  ['call it a day', '今日はおしまいにする', 'idiom'],
  ['under the weather', '体調が悪い', 'idiom'],
  ['off the record', '非公式に', 'idiom'],
  ['out of the blue', '突然に', 'idiom'],
  ['in a nutshell', '要するに', 'idiom'],
  ['rule of thumb', '経験則', 'idiom'],
  ['food for thought', '考える材料', 'idiom'],
  ['piece of cake', 'とても簡単なこと', 'idiom'],
  ['blessing in disguise', '不幸中の幸い', 'idiom'],
  ['by and large', '概して', 'idiom'],
  ['for all intents and purposes', '事実上', 'idiom'],
  ['to all intents and purposes', '事実上', 'idiom'],
  ['take to task', '〜を叱責する', 'idiom'],
  ['bring to bear', '〜を活用する', 'idiom'],
  ['leave no stone unturned', 'あらゆる手を尽くす', 'idiom'],
  ['cut to the chase', '本題に入る', 'idiom'],
  ['tip of the iceberg', '氷山の一角', 'idiom'],
];

/**
 * 全熟語（TOEIC 帯ラベル付きで返す）。
 *
 * 重複は最初の出現を採用する（build-dictionary.ts の重複排除に渡す前の準備）。
 */
export interface IdiomEntry {
  en: string;
  ja: string;
  partOfSpeech: 'idiom';
  toeicLevel: '<=500' | '500-700' | '700-900' | '900+';
}

const TIER_LABELS: ReadonlyArray<{
  rows: readonly CoreWordRow[];
  level: IdiomEntry['toeicLevel'];
}> = [
  { rows: TIER_1_IDIOMS, level: '<=500' },
  { rows: TIER_2_IDIOMS, level: '500-700' },
  { rows: TIER_3_IDIOMS, level: '700-900' },
  { rows: TIER_4_IDIOMS, level: '900+' },
];

export function loadIdioms(): IdiomEntry[] {
  const seen = new Set<string>();
  const out: IdiomEntry[] = [];
  for (const tier of TIER_LABELS) {
    for (const row of tier.rows) {
      const en = row[0];
      if (seen.has(en)) continue;
      seen.add(en);
      out.push({
        en,
        ja: row[1],
        partOfSpeech: 'idiom',
        toeicLevel: tier.level,
      });
    }
  }
  return out;
}

/**
 * 各帯の語数（重複排除後の実数）。
 *
 * テスト・LICENSE.md の整合確認に使う。
 */
export function getIdiomDistribution(): Record<IdiomEntry['toeicLevel'], number> {
  const dist: Record<IdiomEntry['toeicLevel'], number> = {
    '<=500': 0,
    '500-700': 0,
    '700-900': 0,
    '900+': 0,
  };
  for (const e of loadIdioms()) dist[e.toeicLevel] += 1;
  return dist;
}
