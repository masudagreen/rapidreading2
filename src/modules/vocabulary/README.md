# vocabulary

英単語・英熟語の出題と進捗管理を担う**独立モジュール**（仕様書 機能 9）。

将来的に npm パッケージとして切り出して別アプリで利用することを想定して、純粋 TypeScript で書かれている。

## 設計原則（R1：モジュール独立性）

- **フレームワーク非依存**：`react-native` / `expo-*` / `react` / `react-dom` / DOM API のいずれにも import 依存しない。純粋 TypeScript のみ。
- **一方向依存**：`reading` 側からは import 可、`vocabulary` から `reading` を import するのは不可。
- **永続化と発音再生は DI**：`StorageAdapter` / `SpeakAdapter` を呼び出し側（アプリ層）から注入する。本モジュールは AsyncStorage / localStorage / expo-speech / Web Speech API を直接呼ばない。
- **将来 npm パッケージ化**：このフォルダ単体で切り出して別アプリに組み込める構造を維持する。
- **CI で違反検出**：`__tests__/vocabulary-purity.test.ts` がディレクトリ内のすべてのファイルを走査し、禁止 import を検出する。

## ファイル構成

```
src/modules/vocabulary/
├─ index.ts            # Public API（外部から import するエントリ）
├─ types.ts            # 型定義（Word / Response / Progress / TOEICLevel / StorageAdapter / SpeakAdapter）
├─ dictionary.ts       # プリセット辞書のロード・累積式フィルタ
├─ state.ts            # 内部状態（progress / responses）と集計ロジック
├─ storage.ts          # StorageAdapter ラッパー（永続化キーの管理）
├─ adapters/
│  ├─ storage.ts       # InMemoryStorageAdapter（テスト・SSR フォールバック）
│  └─ speak.ts         # NoopSpeakAdapter（テスト・非対応環境フォールバック）
└─ README.md           # 本ファイル
```

## Public API

```ts
import * as vocabulary from '@/modules/vocabulary';

// 型
import type {
  Word,                  // { id, en, ja, partOfSpeech, toeicLevel, source, examples?, audioHint? }
  TOEICLevel,            // '<=500' | '500-700' | '700-900' | '900+'
  ResponseValue,         // 'known' | 'unknown' | 'unseen'
  Progress,              // 集計結果（totalEncountered / totalKnown / ... / byLevel）
  StorageAdapter,        // 永続化抽象
  SpeakAdapter,          // 発音再生抽象
  GetNextWordOptions,    // { level?: TOEICLevel | 'all'; excludeIds?: string[] }
} from '@/modules/vocabulary';
```

### 出題

```ts
vocabulary.getNextWord(options?): Word
vocabulary.getWordsBatch(count, options?): Word[]
```

- `level` 未指定時は `setCurrentLevel()` で指定された値、なければ `'all'`。
- `excludeIds` で出題から除外する語の id を渡せる。
- 累積式：`level: '500-700'` を指定すると `<=500` の語も含めて出題。
- 候補が空のときは `Error('vocabulary: no words available ...')` を投げる。

### 進捗記録

```ts
vocabulary.recordResponse(wordId, response: 'known' | 'unknown' | 'unseen', meta?: { sessionId?, at? }): void
vocabulary.getProgress(): Progress
```

- `recordResponse` は同期。`Storage` への書込みは fire-and-forget。
- `getProgress` は `lastResponse` ベースで集計（同じ単語に複数回応答した場合は最後の値で計上）。

### JSON 往復（仕様書 機能 16）

```ts
const json = vocabulary.exportProgress();      // string
const result = vocabulary.importProgress(json);  // { ok: boolean; error?: string }
```

- スキーマバージョン `'1.0'` を必須チェック。
- 不正な JSON / 未対応 version は `{ ok: false, error: ... }` を返す。

### DI（呼び出し側がアプリ起動時に 1 回呼ぶ）

```ts
vocabulary.setStorageAdapter(adapter);  // AsyncStorage / localStorage / インメモリ
vocabulary.setSpeakAdapter(adapter);    // expo-speech / Web Speech / Noop
await vocabulary.hydrate();              // 永続化された state と TOEIC レベルを読み込む
```

### TOEIC レベル設定（仕様書 機能 10）

```ts
await vocabulary.setCurrentLevel('500-700');     // 永続化される
vocabulary.getCurrentLevel();                     // TOEICLevel | 'all' | undefined
vocabulary.countAvailableWords('500-700');        // 候補語数（デバッグ用）
```

### 辞書メタ（ライセンス・統計）

```ts
const meta = vocabulary.getDictionaryMeta();
// { version, license, totalWords, distribution: { '<=500': n, ... } }
```

## 使用例

```ts
import * as vocabulary from '@/modules/vocabulary';
import { getDefaultStorageAdapter } from '@/platform/storage';

// アプリ起動時
vocabulary.setStorageAdapter(getDefaultStorageAdapter());
await vocabulary.hydrate();

// セッション中
const words = vocabulary.getWordsBatch(10, { level: '500-700' });

// レビュー画面
vocabulary.recordResponse(words[0].id, 'known');
vocabulary.recordResponse(words[1].id, 'unseen');

// サマリー
const progress = vocabulary.getProgress();
console.log(progress.totalKnown, progress.totalUnseen);

// バックアップ
const backup = vocabulary.exportProgress();
localStorage.setItem('backup', backup);
```

## プリセット辞書

`src/data/dictionary/preset.json` に同梱（2150 語、TOEIC 4 帯ラベル付き）。

- ライセンス：MIT（`src/data/dictionary/LICENSE.md` 参照）
- 出典：プロジェクト独自編集（市販単語集の転載なし）
- 生成スクリプト：`scripts/build-dictionary.ts`

## ライセンス

MIT（プロジェクト全体に追従）。npm パッケージ化時もこのライセンスを引き継ぐ予定。

## バージョニング

- 状態のシリアライズ形式は `version: '1.0'` で固定（`src/modules/vocabulary/state.ts`）。
- 互換性を破る変更は `version` を上げ、`importProgress` 側でマイグレーションパスを追加する（v2 以降）。
