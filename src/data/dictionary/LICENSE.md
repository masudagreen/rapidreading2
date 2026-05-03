# プリセット辞書ライセンスと出典

## ファイル

- `preset.json` — RapidReading2 同梱の英単語コアリスト（2150 語、TOEIC 4 帯ラベル付き）

## ライセンス

**MIT License**（プロジェクト全体と同一）。

```
Copyright (c) 2026 RapidReading2 Contributors

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in
all copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN
THE SOFTWARE.
```

## 出典・収録方針

このリストは RapidReading2 が**独自に編集**した高頻度英単語コアリストである。
既存の市販単語集（英辞郎、SVL12000 等）からの転載は一切含まない。

### 単語綴り（en 列）

英語の高頻度単語の綴りは事実データであり、特定の著作物からの転載・派生ではない。
頻度順に並べて 4 帯にバケット化したのは本プロジェクトによる編集行為である。

参考にした公開リソース（リストそのものの転載ではない、頻度感覚の参考のため）：

- COCA top word list（公開要約のみ参照）
- Oxford Learner's Dictionary 3000 / 5000（語の存在確認のみ）
- Wiktionary 英語版（CC-BY-SA、品詞の確認）

### 日本語訳（ja 列）

各単語の日本語訳は本プロジェクトが独自に付与した簡易訳である。複雑な多義語については代表的な 1 訳のみを記載する。学習用途を想定しており、ニュアンスの厳密性は犠牲にしている場合がある。

### TOEIC 帯ラベル（toeicLevel 列）

頻度ランクの 4 等分による機械的割当：

| 帯 | 頻度ランク | 語数 |
|---|---|---|
| `<=500` | 1〜25%（最高頻度） | 538 |
| `500-700` | 25〜50% | 537 |
| `700-900` | 50〜75% | 538 |
| `900+` | 75〜100%（最低頻度） | 537 |

これは「頻度順 4 等分」による機械的な分類であり、TOEIC の正式な語彙ガイドラインに準拠したものではない。学習者の体感としての目安として使う。

### 品詞（partOfSpeech 列）

主要な品詞 1 つを記載。多品詞語は最も典型的な品詞を選択。

## 仕様書との整合

仕様書 機能 9 の「プリセット辞書 ≥1500 語、TOEIC 4 帯にラベル付け済み」要件、および「英辞郎・SVL12000 等の市販リストは使わない」「出典明確なオープンライセンスのみ」要件に準拠する。

## 改変・再配布

MIT に従い、複製・改変・再配布が可能。再配布時は本 LICENSE.md と著作権表示を維持すること。

## 生成方法

`scripts/build-dictionary.ts` が `scripts/core-words/tier-{1..4}.ts` を結合して `preset.json` を生成する。

```sh
npx tsx scripts/build-dictionary.ts
```
