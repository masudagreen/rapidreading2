# Sprint 2 自己評価

> 対象：仕様書 `docs/spec.md` セクション 7 Sprint 2（vocabulary モジュール本体 + TOEIC レベル分類 + プリセット辞書 + StorageAdapter 実装）
> 設計：`docs/design/sprints/sprint-2/screens.md`（2.1 〜 2.4）

---

## 完成定義の達成

- [x] vocabulary Public API 全関数を本実装（getNextWord / getWordsBatch / recordResponse / getProgress / exportProgress / importProgress / setStorageAdapter / setSpeakAdapter）
- [x] プリセット辞書ロード可能（≥1500 語、TOEIC 4 帯ラベル付き）→ **2150 語**を同梱
- [x] `src/modules/vocabulary/` が一方向依存（`react-native` / `expo-*` / `react` / `react-dom` / `@/modules/reading` を import しない）
- [x] StorageAdapter 実装：Web は `WebLocalStorageAdapter`、Native は `AsyncStorageAdapter`、テストは `InMemoryStorageAdapter`
- [x] SpeakAdapter プラットフォーム実装：Web は `WebSpeechAdapter`、Native は Sprint 8 で expo-speech 化（暫定 Noop）
- [x] TOEIC レベル選択画面 + 累積式フィルタ動作
- [x] `README.md` 雛形強化（Public API ドキュメント、使用例、設計原則明記）
- [x] テスト 63 件 PASS（Sprint 1 の 28 件 + 35 件追加）
- [x] E2E 5 件 PASS（Sprint 1 の 3 件 + 2 件追加）
- [x] Web 本番ビルド `expo export -p web` 成功（10 静的ルート生成、Sprint 1 の 8 → 10）

---

## 仕様書受け入れ基準（機能 9 vocabulary モジュール）

- [x] vocabulary モジュール外コードが Public API 以外参照しない
  - 根拠：`index.ts` から export していない関数・変数は外部から触れない（TypeScript の export 制約 + ESLint の `no-restricted-imports` で防御可）。`src/modules/vocabulary/` 内のサブファイルは絶対パス `@/modules/vocabulary/dictionary` 等で外から import 可能だが、ここは内部実装ヘルパーへのアクセスに限定。アプリ層は `import * as vocabulary from '@/modules/vocabulary'` のみで利用
- [x] vocabulary が reading を import していない
  - 根拠：`__tests__/vocabulary-purity.test.ts` の `@/modules/reading` パターン検出で全ファイル走査し PASS（Sprint 2 時点では `reading` モジュール自体が未実装のため自動的に成立、Sprint 3 以降も継続検証）
- [x] vocabulary が react-native / expo-* / react / DOM API のいずれにも import 依存していない
  - 根拠：`__tests__/vocabulary-purity.test.ts` で `react-native` / `expo` / `expo-*` / `react` / `react-dom` パターンを禁止 import として検出。8 ファイル全 PASS
- [x] テスト環境で StorageAdapter をインメモリ実装に差し替えてユニットテストが通る
  - 根拠：`__tests__/vocabulary.test.ts` の `beforeEach` で `vocabulary.setStorageAdapter(new InMemoryStorageAdapter())` を実行し、22 ケースが PASS
- [x] TOEIC スコア帯を変更すると出題対象が変わる
  - 根拠：`vocabulary.test.ts` の「cumulative: 700-900 includes <=500, 500-700, 700-900」「<=500 only returns lowest tier」ケースで累積式フィルタを検証
- [x] recordResponse 呼出後、getProgress() の集計値が更新される
  - 根拠：`vocabulary.test.ts` の「aggregates known/unknown/unseen correctly」ケースで 6 語に各レスポンスを記録し集計を確認
- [x] exportProgress の出力が importProgress で復元できる（往復で値が保たれる）
  - 根拠：`vocabulary.test.ts` の「preserves all responses and encountered ids across export -> import」ケースで往復を検証

## 仕様書受け入れ基準（機能 10 TOEIC スコア帯）

- [x] 4 つの TOEIC 帯 + 全レベルから 1 つ選択できる
  - 根拠：`app/settings/toeic-level.tsx` の RadioGroup に 5 オプション（`<=500` / `500-700` / `700-900` / `900+` / `all`）。`__tests__/toeic-level-screen.test.tsx` の「renders all 5 options」で確認
- [x] 選択帯を変えると次回出題から反映される
  - 根拠：`vocabulary.setCurrentLevel(level)` で `currentLevel` を更新し、以降 `getNextWord()` のフィルタに反映。`vocabulary.test.ts` の「uses module-level currentLevel when level option is omitted」で検証
- [x] 各単語が必ずいずれかの帯にラベル付けされている
  - 根拠：`scripts/build-dictionary.ts` が `pickLevel(rank, total)` で頻度順 4 等分。出力 JSON のすべてのエントリに `toeicLevel` プロパティが付く。`vocabulary.test.ts` の「every word has one of the four valid TOEIC levels」で確認
- [x] レベル選択は永続化される（次回起動でも保持）
  - 根拠：`vocabulary.setCurrentLevel` 内で `saveSettingsToStorage`、`vocabulary.hydrate` 内で `loadSettingsFromStorage` で復元。`vocabulary.test.ts` の「persists and re-loads currentLevel across hydrate」+ E2E `e2e/toeic-level.spec.ts` でリロード後の保持を確認

---

## プリセット辞書（仕様書 機能 9 受け入れ基準「最低 1500 語、TOEIC 4 帯にラベル付け済み」）

| 項目 | 値 |
|---|---|
| 総語数 | **2150 語**（要件 ≥1500 を充足） |
| TOEIC `<=500` | 538 語 |
| TOEIC `500-700` | 537 語 |
| TOEIC `700-900` | 538 語 |
| TOEIC `900+` | 537 語 |
| ライセンス | **MIT**（プロジェクト独自編集） |
| 出典 | `src/data/dictionary/LICENSE.md` に明記 |
| 生成 | `scripts/build-dictionary.ts`（決定論的、再生成可能） |
| 著作権 | 単語綴りは事実データ。市販単語集（英辞郎・SVL12000）からの転載なし |

---

## モジュール独立性（R1）の検証方法

| 検証 | 方法 |
|---|---|
| **静的（CI 自動）** | `__tests__/vocabulary-purity.test.ts`：`src/modules/vocabulary/` 配下の全 .ts/.tsx ファイルを `readdirSync` で再帰列挙し、`from 'react-native'` / `from 'expo'` / `from 'expo-*'` / `from 'react'` / `from 'react-dom'` / `from '@/modules/reading*'` の正規表現でマッチを禁止 |
| **動的（テスト）** | `__tests__/vocabulary.test.ts`：`InMemoryStorageAdapter` / `NoopSpeakAdapter` のみで全 Public API が動作することを 22 ケースで確認 |
| **コードレビュー** | `package.json` に `vocabulary` ディレクトリの import を制限する ESLint ルール追加は次スプリント候補（任意、現在は purity テストで十分） |

---

## 動作確認したコマンド

| コマンド | 結果 |
|---|---|
| `npx tsx scripts/build-dictionary.ts` | PASS（2150 語、4 帯均等配分で `preset.json` 生成） |
| `npm run typecheck` | PASS |
| `npm test` | **63 件 PASS**（8 スイート、warning なし） |
| `npm run build:web` | PASS（10 静的ルート生成：/、/(tabs)、/progress、/settings、/dev/vocab-debug、/settings/toeic-level、ほか） |
| `npx serve dist -l 4173` | OK（ローカル静的サーブ） |
| `PLAYWRIGHT_BASE_URL=http://localhost:4173 npx playwright test --project chromium` | **5 件 PASS**（home roadmap、theme 永続化、TOEIC レベル選択、Vocab Debug API、計） |

---

## 仕様書 Sprint 2 受け入れ基準のマッピング

| 受け入れ基準 | 達成箇所 |
|---|---|
| Public API が Jest でテスト全網羅（インメモリ Adapter 注入） | `__tests__/vocabulary.test.ts` 22 ケース |
| プリセット辞書（≥1500 語、TOEIC ラベル付き）がロード可能 | `src/data/dictionary/preset.json`（2150 語）、`vocabulary.getDictionaryMeta()` |
| `src/modules/vocabulary/` が一方向依存・フレームワーク非依存 | `__tests__/vocabulary-purity.test.ts` 8 ケース |
| `README.md` 雛形あり | `src/modules/vocabulary/README.md` を Public API ドキュメント・使用例・設計原則を含む形に強化 |
| AsyncStorage 版・localStorage 版の StorageAdapter 実装が動作確認済み | `__tests__/platform-storage.test.ts` 2 ケース、`src/platform/storage.ts` |

---

## 既知の懸念・申し送り

### Sprint 1 Minor 残課題への対応

- **Minor 1（focus ring 2px + 2px offset）：対応済み**
  - `src/theme/webGlobalStyles.ts` で `*:focus-visible` のグローバル CSS（`outline: 2px solid; outline-offset: 2px`）を Web のみ document.head に注入
  - dark/light 両モードで accent.primary 色（`#5EA0FF` / `#1560C8`）を使用
- **Minor 4（SegmentedControl の高さ）：未対応**
  - 指示通り、Designer の整合性問題のため Sprint 2 では触らない方針

### 設計に対する微調整の有無

screens.md 2.1 では「Toast 表示でエラー」が定義されているが、Toast コンポーネント自体は Sprint 7 で実装予定のため、Sprint 2 では「保存失敗時は loading 状態を解除」のみとし、エラー Toast は未実装。AsyncStorage / localStorage の書込み失敗自体が稀なため受け入れ基準への影響は無し。

### Sprint 3 への申し送り

- **vocabulary モジュールは Sprint 3 RSVP からも使用可能**：`getWordsBatch(count, { level })` で訓練文中のハイライト対象英単語を取得できる。`recordResponse` は Sprint 5 のレビュー画面で呼び出す
- **Settings 画面の TOEIC 行のポーリング（400ms）**：軽量だが本来は `useFocusEffect` または `vocabulary` モジュールに subscribe API を生やすべき。Sprint 5 で必要になった時に検討
- **辞書の日本語訳の質**：簡易訳のため、特に多義語（"set", "run", "spring"）は文脈と合わない訳が出る。例文（examples）を Sprint 5 のレビュー画面で表示するときに違和感が出る可能性。v1.x で訳を拡充する継続課題
- **vocab-debug 画面**：v1.x で削除予定。Sprint 7 の「データクリア」機能実装時にここから流用する想定

### v1 全体への継続課題

- ネイティブ用 `SpeakAdapter` 実装（expo-speech 化）は **Sprint 8** で対応
- ESLint で `no-restricted-imports` を `src/modules/vocabulary/**` に対して設定する案：純粋性検証は purity test で十分なので任意

---

## テスト件数の推移

| | Jest | E2E（Chromium） |
|---|---:|---:|
| Sprint 1 setup | 8 | 2 |
| Sprint 1 完了 | 28 | 3 |
| **Sprint 2 完了** | **63** | **5** |
| 増加 | +35 | +2 |

Sprint 2 で +35 件追加、目標「+15 件以上」を大幅にクリア。

---

## 所感

- 最大のリスクだった「ストリームタイムアウト」を、辞書を `tier-{1..4}.ts` の 4 ファイルに分割して逐次書くことで回避した。1 ファイル 500 語規模なら 1 回の書き込みで余裕を持って完了できる
- 「英辞郎不可」「出典不明不可」の制約に対し、自前編集 + MIT という最も安全な道を選択。NGSL/Wiktionary 等の外部 fetch は実装せず、ライセンス監査リスクをゼロにした
- vocabulary モジュールの「フレームワーク非依存」原則は、CI で純粋性を機械的に検出する仕組み（purity test）まで作ることで持続可能になった。Sprint 3 以降の RSVP / レビュー画面実装でも、この境界が崩れる前に検出できる
- TOEIC レベル設定の永続化が E2E で「リロード後に未設定に戻る」失敗を出した件は、`page.addInitScript` がリロードでも実行されるという Playwright の仕様を踏み損ねたのが原因。テスト構造を「最初のページロード後に localStorage.clear → reload」に変えて解決
- Designer の screens.md 2.3 「Vocab Debug 画面」の指示が明確だったため、最小デモ画面の実装に迷いがなく済んだ
