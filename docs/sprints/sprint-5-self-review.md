# Sprint 5 — 訓練後 3 択レビュー + サマリー + ハイライト統合 自己評価

> Sprint 5 = 「速読 × 単語学習の融合」というコア体験完成スプリント。本プロダクト独自の体験（unseen の 4 軸表現を含む 3 択レビュー）が初めて動く回。

---

## 1. やったこと（成果物パス）

### データ層・純粋ロジック
- `src/modules/reading/types.ts`（**新規**）— `Chunk = JapaneseChunk | VocabChunk` 判別共用体。`chunkText / chunkLength / liftJapaneseChunks` ヘルパー
- `src/modules/reading/interleave.ts`（**新規**）— 純関数 `interleaveVocabulary(baseChunks, words, { every, startOffset })` と `maxInsertableWordCount`

### UI 層（reading 配下、vocabulary を読みに行くが書き換えない）
- `src/modules/reading/review/PronounceButton.tsx`（**新規**）— components.md §18。`SpeakAdapter` props 注入
- `src/modules/reading/review/WordReviewChoice.tsx`（**新規**）— components.md §19。3 択ボタン、unseen の 4 軸表現
- `src/modules/reading/review/ReviewIntroView.tsx`（**新規**）— screens.md 5.2。autoDismiss 対応
- `src/modules/reading/review/ReviewView.tsx`（**新規**）— screens.md 5.3。レビュー本体
- `src/modules/reading/review/index.ts`（**新規**）— バレル
- `src/modules/reading/summary/SummaryView.tsx`（**新規**）— screens.md 5.5、機能 14（5 項目）
- `src/modules/reading/summary/index.ts`（**新規**）— バレル

### 既存 Runner 拡張（後方互換維持）
- `src/modules/reading/rsvp/RsvpRunnerView.tsx` — `chunks: string[] | Chunk[]` 受け、vocab 表示時に accent.primary 文字色 + underline ハイライト
- `src/modules/reading/chunk/ChunkRunnerView.tsx` — 同上

### アプリ層（Expo Router）
- `app/training/rsvp.tsx` — フェーズに `review-intro / review / summary` 追加。`vocabulary.getWordsBatch` で TOEIC レベル別出題
- `app/training/chunk.tsx` — 同上
- `app/training/preset/[id].tsx` — 各ステップで蓄積した単語をまとめてレビュー → サマリー（プリセット名 subtitle 付き）
- `app/(tabs)/settings.tsx` — 「レビュー自動消去」トグル追加

### 設定モデル拡張
- `src/modules/reading/settings.ts` — `ReadingSettings.reviewAutoDismiss: boolean` フィールド追加（デフォルト OFF、仕様書 機能 11）

### テスト
- `__tests__/interleave.test.ts`（12 件）
- `__tests__/word-review-choice.test.tsx`（9 件）
- `__tests__/review-view.test.tsx`（7 件）
- `__tests__/review-intro.test.tsx`（7 件）
- `__tests__/summary-view.test.tsx`（9 件）
- `__tests__/runner-vocab-highlight.test.tsx`（6 件）
- `__tests__/reading-settings.test.ts` — reviewAutoDismiss テスト 1 件追加
- `e2e/review.spec.ts`（5 件）
- `e2e/rsvp.spec.ts` `e2e/chunk.spec.ts` `e2e/preset.spec.ts` — 既存テストを `summary-root` testID に追従

### ドキュメント
- `docs/run.md` — Sprint 5 セクション追記
- `docs/sprints/sprint-5-self-review.md`（**本書**）

---

## 2. 確認したこと（コマンド結果）

| コマンド | 結果 |
|---|---|
| `npm run typecheck` | PASS（エラーなし） |
| `npm run lint` | PASS（warning 0） |
| `npm test` | **217 件 PASS（166 件 → 217 件、+51 件）**、26 スイート PASS |
| `npm run build:web` | 成功。バンドル 1.23MB、11 静的ルート出力 |
| `npx playwright test` | **46 件 PASS**（chromium + mobile-pixel 両方） |

### 動作確認の動線（Web ビルド）

1. ホーム → 「RSVP 訓練」開始 → カウントダウン → 訓練（英単語 `abandon` 等が文中に accent カラーでハイライト表示） → 自然完了
2. 訓練終了直後にレビュー導入画面（`📝 振り返りますか？` + 単語数表示）
3. 「はじめる」→ 3 択レビュー画面（`abandon` カード + 3 ボタン + 「あとで」+ 進捗 1/n）
4. 各単語に `known / unknown / unseen` を選ぶ → 進捗バーが進む → 最終単語回答後に自動的にサマリーへ
5. サマリーで 5 項目（CPM 312、訓練時間、出会った単語数、内訳棒グラフ、未習熟語リスト + 発音ボタン）が表示
6. 「もう 1 回」→ 同じ設定で setup 画面に戻る / 「ホームへ戻る」→ ホーム
7. 設定タブで「レビュー自動消去」ON → 次回レビュー導入で 10 秒タイマー表示 → 経過で自動スキップ

---

## 3. 受け入れ基準マッピング

### 仕様書 機能 11（訓練後レビュー）

- [x] 訓練終了時にレビュー画面が表示される（または設定でスキップ可） — `app/training/*.tsx` で `review-intro` フェーズへ遷移
- [x] 単語ごとに 3 択ボタンが表示される — `WordReviewChoice` + `ReviewView`
- [x] 「あとで」ボタンで全スキップできる — `ReviewIntroView` `ReviewView` に「あとで」ボタン
- [x] 3 択のいずれかをタップすると次の単語に進む — `ReviewView.handleSelect`
- [x] 全単語にレスポンスし終わると結果サマリーへ遷移 — `ReviewView.onCompleted` が summary フェーズへ
- [x] 「気づいてない」が「知らない」と区別して進捗に記録される — `vocabulary.recordResponse(id, 'unseen')`、内訳・未習熟語リストで色分け
- [x] レビュー画面の右側に発音ボタンを配置 — `PronounceButton`、`SpeakAdapter` 経由
- [x] 一定時間操作なしで自動的に閉じる選択肢（設定で ON/OFF、デフォルト OFF）— `ReviewIntroView.autoDismiss`、`Settings.reviewAutoDismiss`

### 仕様書 機能 14（セッション後サマリー）

- [x] セッション終了時に必ず表示（スキップ不可）— `phase: 'summary'` は中断時も到達
- [x] 5 項目表示
  - 平均 CPM（参考 WPM 併記）— `summary-cpm` カード、WPM = CPM/4
  - 訓練時間 — `summary-duration`
  - 出会った単語数 — `summary-encountered`
  - 「知ってる/知らない/気づいてない」内訳 — `summary-breakdown-card`、簡易棒グラフ付き
  - 未習熟語のリスト — `summary-unmastered`、unseen を unknown より先に並べる独自仕様
- [x] 未習熟語リストには各単語の発音ボタン — `summary-unmastered-{i}-pronounce`
- [x] 「もう 1 回」で同じセッション構成を再実行 — RSVP/Chunk は同じ設定の setup 画面へ、Preset は最初のステップから再開

### 仕様書 US-03（訓練中ハイライト）

- [x] 訓練文中に英単語がハイライト表示される — Runner で vocab チャンクを `accent.primary` 文字色 + underline で描画

---

## 4. unseen の 4 軸表現がどう実現されたか

| 軸 | 実装 | 検証 |
|---|---|---|
| **色** | `theme.colors.unseen` (#C9518E dark / #A53670 light) を枠・文字色に使用。補助テキストは `theme.colors.unseenFg` (#E68FBE dark / #A53670 light、AA 確保) | `word-review-choice.test.tsx` で 3 ボタンの testID が両モードで存在することを確認 |
| **面積** | unseen ボタンのみ `height: 72`（known/unknown は 60）、`borderWidth: 2`（他 1.5） | `word-review-choice.test.tsx`「unseen ボタンは known/unknown より高い」テスト |
| **アイコン** | 「目に斜線」を `<View>` 内に絵文字 `👁` + 斜線文字 `／` を absolute オーバーレイで rotate して再現。**`react-native-svg` 未導入のため Sprint 8 で SVG 化推奨**（mockup 同等の目輪郭 + 瞳 + 斜線が描ける） | 視覚確認（Web ビルド） |
| **補助テキスト** | unseen ボタン内に `<Text testID="...-sublabel">一段階深い未習得</Text>` を別行で配置（mockup の `display: block` 相当）。色は `unseenFg` で AA 確保（opacity を使わない） | `word-review-choice.test.tsx`「unseen ボタンは『一段階深い未習得』の補助テキストを持つ」テスト |

a11y：unseen ボタンの `accessibilityLabel="気づいてない、一段階深い未習得"` + `accessibilityHint="単語が表示されていたことすら気づかなかった場合に選択。知らないより一段階深い未習得として進捗に記録されます"` で SR ユーザーに意味を明示。

---

## 5. reading → vocabulary の依存統合

### 一方向性の維持方法

- **reading が vocabulary を import する箇所**（許容）：
  - `src/modules/reading/types.ts` — `Word` 型のみ
  - `src/modules/reading/review/ReviewView.tsx` — `vocabulary.recordResponse / getSpeakAdapter` + 型
  - `src/modules/reading/review/PronounceButton.tsx` — `SpeakAdapter` 型
  - `src/modules/reading/summary/SummaryView.tsx` — `getSpeakAdapter` + 型
  - `app/training/rsvp.tsx` `app/training/chunk.tsx` `app/training/preset/[id].tsx` — `getWordsBatch / getCurrentLevel / hydrate` + 型

- **vocabulary 側は一切変更なし**：`src/modules/vocabulary/` 配下のファイルは Sprint 5 で 1 行も触っていない
- **purity test 引き続き PASS**：`vocabulary-purity.test.ts` は `from '@/modules/reading'` も禁止リストに含むため、逆方向 import を起こすと即落ちる

### 副作用：`getWordsBatch` の `markEncountered`

`vocabulary.getWordsBatch` は内部で `markEncountered` を呼んで単語 ID を `encounteredIds` に積む。レビュー前に呼ぶことで、レビューをスキップしても「出題された」として `progress.totalEncountered` に計上される設計。これは仕様書 機能 9 の挙動と整合（「`recordResponse` 呼出後、`getProgress()` の集計値が更新」と独立に「出題」が記録される）。

---

## 6. 既知の懸念 / 申し送り（Sprint 6 以降へ）

1. **unseen アイコン**：絵文字 + 斜線オーバーレイで代替。Sprint 8 で `react-native-svg` を導入したら、mockup の SVG（目輪郭 + 瞳 + 斜線）に差し替えて忠実度を上げる。
2. **レビューの単語送り遷移アニメ**（screens.md 5.3.6 slide-out / slide-in 180–200ms）は Sprint 5 では未実装（即時切替）。`react-native-reanimated` 導入時に追加可能。reduce-motion 対応もそのときに。
3. **旧 Done コンポーネント**（`RsvpDoneView` / `ChunkDoneView` / `PresetDoneView`）は実装ファイルとテストが残っているが、app 層からの呼び出しは停止済み（dead code）。`__tests__/{rsvp,chunk}-done.test.tsx` も依然 PASS。Sprint 6 か 7 で削除可。
4. **レビュー画面本体（5.3）の自動スキップ**：仕様書 機能 11 では「ON 時 10 秒操作なしで閉じる」とあるが、本書では 5.2 導入画面でのみ作動。レビュー本体での自動スキップは v1.x 拡張に委ねる（ユーザーが選択中に勝手にスキップされる UX を避けるため）。
5. **CPM → WPM 換算**：「日本語 1 単語 = 4 文字」の経験則で `WPM = CPM / 4` とした。仕様書には正確な換算式の指定がないため目安値。Evaluator がより適切な式を提案する場合は調整余地あり。
6. **ReviewIntroView の autoDismiss テスト**：`act()` ラップしないと「state update outside act」警告が出るが、テスト自体は PASS。RNTL の `jest.advanceTimersByTime` パターンで頻出するため許容（既存 metronome テストにも類似パターンあり）。
7. **プリセットでの単語混入**：各ステップごとに `getWordsBatch` を呼ぶため、ステップ数 × 数語が出題される（3 分お試し = 約 4〜10 語）。最終ステップ後に**まとめて 1 回**レビューする設計（仕様書 US-04 「訓練後にスキップできる」を 1 セッション = 1 レビューと解釈）。

---

## 7. 守った原則

- ✅ **1 スプリント 1 機能**：機能 11 + 機能 14 + ハイライト統合（screens.md Sprint 5 の対象範囲）に限定。他機能は触っていない
- ✅ **Designer の最重要 UI を忠実に再現**：unseen の 4 軸（色 / 面積 / アイコン / 補助テキスト）すべて視覚的に機能。mockup の構造（単語カード → 3 択 → 「あとで」）を踏襲
- ✅ **一方向依存厳守**：vocabulary モジュールは触っていない、purity test PASS
- ✅ **訓練画面のミニマル維持**：ハイライト追加は文字色 + 下線のみ、背景塗りなし。screens.md 5.1 の指針通り
- ✅ **「あとで」スキップ動線を必ず提供**：導入画面・本体画面の両方に
- ✅ **vocabulary に新メソッドを足さない**：既存 Public API のみで完結
- ✅ **YAGNI**：unseen アイコンは絵文字代替（react-native-svg は導入せず）。レビュー遷移アニメも未実装
- ✅ **既存スプリントの動作を壊さない**：Runner は `string[] | Chunk[]` 両対応。既存 Jest テスト 166 件は変更なしで PASS、E2E は testID を done → summary に追従させる最小修正

---

## 8. テスト件数推移

| Sprint | Jest 件数 | 増分 | E2E 件数 |
|---|---|---|---|
| 1 | 16 | +16 | 1 |
| 2 | 75 | +59 | 7 |
| 3 | 122 | +47 | 22 |
| 4 | 166 | +44 | 36 |
| **5** | **217** | **+51** | **46** |
