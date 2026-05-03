# Sprint 4 自己評価 — チャンク読み + プリセットセッション最小

**対象機能**：機能 2（チャンク読み）+ 機能 13 の一部（プリセット最小）
**Sprint 完成定義**（spec.md 7 章 Sprint 4）：
- チャンクサイズ選択可
- 「3 分お試し」プリセットが動作（眼筋未実装の場合は RSVP のみで構成）

## 1. やったこと

### 1.1 データ層 / 純粋ロジック層

- `src/modules/reading/rsvp/chunker.ts` に `chunkJapaneseGrouped(text, groupSize, options?)` を**追加**。
  - 既存 `chunkJapanese` の結果を N 文節ずつ束ねる純粋関数。
  - 文節間は半角スペース 1 つで連結（screens.md 4.2「区切りが見える」原則）。
  - groupSize <= 0、空文字列、文節数 < groupSize の境界をすべて処理。
- `src/modules/reading/presets.ts` を新規作成。
  - `Preset` / `PresetStep` / `PresetStepParams` 型。
  - `PRESET_3MIN_TRY`（RSVP 90 秒 + チャンク 90 秒、`chunkSize=3`、`cpm=300`）。
  - 純粋データ + 純粋ヘルパー（`totalDurationSec` / `formatDuration` / `getPresetById`）。
  - Sprint 7 で `5 分標準 / 10 分しっかり / 単語フォーカス` を追加するためのデータ駆動構造。

### 1.2 UI 層 — チャンク読み

- `src/modules/reading/chunk/ChunkSetupView.tsx`
  - サンプル選択 / **チャンクサイズ SegmentedControl（2/3/4/5 文節）** / **プレビュー** / CPM Stepper / フォントサイズ / メトロノーム → 開始ボタン。
  - 構造は RsvpSetupView を踏襲（共通化は他訓練手法が増える Sprint 6+ で再検討、YAGNI）。
- `src/modules/reading/chunk/ChunkRunnerView.tsx`
  - 中央表示が「N 文節をスペース連結したグループ」になる以外は RsvpRunnerView と同等構造。
  - フォントサイズは RSVP の 0.85 倍（折り返しを許容するため）。
  - **engine.ts と useRsvp.ts はそのまま再利用**（ロジックの差は `chunks` 配列の中身だけ）。
  - 平均 CPM 計算で区切りスペースを除外。
- `src/modules/reading/chunk/ChunkDoneView.tsx`
  - RsvpDoneView と同構造 + チャンクサイズ表示。Sprint 5 で機能 14 サマリーへ拡張時に共通化を検討。
- `app/training/chunk.tsx`
  - setup → countdown → running → done の Phase 制御。`RsvpCountdownView` を共通利用。
  - `loadReadingSettings` / `saveReadingSettings` を流用してメトロノーム・CPM・フォントを永続化。

### 1.3 UI 層 — プリセット

- `app/training/preset/[id].tsx`
  - URL: `/training/preset/[id]`。`getPresetById` で見つからなければ `notfound` 画面。
  - 各ステップを `RsvpRunnerView` / `ChunkRunnerView` で実行。
  - `pickChunksForDuration` でステップの `durationSec` × CPM から目安文字数を算出してチャンク列を切り出す（duration 経過 = 完走扱い）。
  - 中断した場合はそこでプリセット全体の `done` 画面へ。
  - 完了画面：完了ステップ数 / 訓練時間 / ステップ別平均 CPM。
- `app/(tabs)/index.tsx` を再構成
  - 「おすすめプリセット」セクションを追加。`PRESETS` 配列をループしてカード表示。
  - 「詳細」ボタンで `PresetDetailSheet`（screens.md 4.5）を開く。
  - 「▶ 開始」で `/training/preset/[id]` へ即遷移。
  - 「手法を 1 つ試す」セクションに「チャンク読み訓練を試す」カードを追加。
  - 既存の RSVP 導線・「Hello, World!」「実装スプリント」カードは維持（Sprint 1 の E2E が依存）。
- `app/training/_layout.tsx` に `chunk` / `preset/[id]` を Stack.Screen として登録（headerShown: false 維持）。

### 1.4 Sprint 3 Minor 残課題

- 空ディレクトリ `app/training/rsvp/` を削除（中身がないことを確認のうえ rmdir）。
- `_layout.tsx` の Stack header は Sprint 3 から `headerShown: false` で訓練画面のミニマル原則を維持済み（追加変更不要）。

### 1.5 テスト

- `__tests__/chunker-grouped.test.ts` — 11 ケース
- `__tests__/presets.test.ts` — 12 ケース
- `__tests__/chunk-setup.test.tsx` — 6 ケース
- `__tests__/chunk-runner.test.tsx` — 5 ケース
- `__tests__/chunk-done.test.tsx` — 3 ケース
- `__tests__/home-preset.test.tsx` — 5 ケース
- E2E `e2e/chunk.spec.ts` — 3 ケース × 2 browsers
- E2E `e2e/preset.spec.ts` — 4 ケース × 2 browsers

## 2. 確認したこと（自動・手動）

| 項目 | コマンド / 操作 | 結果 |
|---|---|---|
| 型チェック | `npm run typecheck` | PASS |
| Web ビルド | `npm run build:web` | PASS（10 静的ルート + `[id].html` 含む） |
| Jest 全件 | `npm test` | **166 件 PASS（前 122 + 新規 44）** |
| Playwright 全件 | `PLAYWRIGHT_BASE_URL=http://localhost:4173 npx playwright test` | **36 件 PASS（前 22 + 新規 14）** |
| 既存テストのリグレッション | 同上 | なし |

## 3. 既知の懸念 / 申し送り

- **チャンクの目安時間切り出し**：プリセット内ステップでは `pickChunksForDuration` で「N 秒分のチャンクを先頭から切り出して投入」する設計。実所要時間は CPM とフォントレンダリング次第で多少前後する。仕様書 機能 13「3 分お試し」の趣旨（だいたい 3 分）を満たせば OK と判断。Sprint 7 で「自由組み立て」が来る際にステップ完了の trigger（経過時間 vs 文章末尾）を再検討する余地あり。
- **チャンク読みでフォントサイズ L + chunkSize 5 の場合**、画面幅 360dp で改行が 4 行以上になる可能性。screens.md 4.2 の「vertical centering を保つ」は満たしているが、可読性は要観察。
- **共通化見送り**：`Rsvp{Setup,Runner,Done}View` と `Chunk{Setup,Runner,Done}View` でかなりの重複コードが発生している。Sprint 6 で他手法（眼筋・タキストスコープ等）が増えた段階で `TrainingRunnerShell` のような共通レイアウトコンポーネントへ抽出すべき。今回 YAGNI を優先して別ファイルに留めた。
- **プリセット中断 → 即プリセット done 画面**：仕様書 4.6 注釈の「全体終了」のみ実装。「次へ進む（個別スキップ）」は Sprint 7 で実装。
- **dynamic route の静的サーブ**：`/training/preset/[id]` は SPA 内遷移は動くが、`http://.../training/preset/try-3min` への直 URL は `serve dist` では 404 になる（`expo export -p web` の制約）。本番では Expo の static export が CDN 側で fallback 設定を要求する可能性あり、Sprint 8 で本格運用前に確認すべき申し送り。

## 4. 受け入れ基準カバレッジ

### 機能 2（チャンク読み）

- [x] チャンクサイズを訓練開始前に選択できる → ChunkSetupView の SegmentedControl
- [x] 各チャンクが指定時間表示される → engine.computeDurationMs（文字数 / CPM × 60 秒）
- [x] CPM 設定の変更がチャンク表示時間に反映される → setup の Stepper → engine.cpm
- [x] 終了時にサマリーまたはレビューへ遷移する → ChunkDoneView（Sprint 5 で機能 14 拡張）

### 機能 13（プリセットセッション、Sprint 4 部分）

- [x] プリセットがホームに表示 → home の `home-preset-card-try-3min`
- [x] プリセットをタップで即開始 → 「▶ 開始」ボタン → `/training/preset/try-3min`
- [x] プリセット内容を開始前に確認できる → 詳細 Sheet（home-preset-sheet）

> Sprint 7 で「3 種類以上」「マイセッション編集」を完成させる前提。

## 5. 次スプリント（Sprint 5）への申し送り

- **訓練後単語レビュー（機能 11）+ サマリー（機能 14）+ ハイライト統合**を実装。
- **vocabulary モジュール**を初めて reading 側から import する。一方向依存（reading → vocabulary）を厳守。
- 訓練文中の英単語ハイライトは、**チャンク読みでも RSVP でも**動く必要あり。`chunkJapanese` の段階で「この文節に英単語が含まれるか」をマークするか、表示直前にトークン化する 2 案ある。後者のほうが純粋関数を汚さない。
- ChunkDoneView / RsvpDoneView を機能 14 サマリーに拡張する際、`TrainingSummaryView` を共通コンポーネント化すると重複が解消される。
- preset done 画面でも「単語数」「3 値内訳」が表示できるようにする必要あり。
- preset の `pickChunksForDuration` は Sprint 5 で reviewword.encounteredIds を取り出すため、チャンク列ではなく **encountered word ID 列も合わせて返す純粋関数**に進化させる余地あり。

## 6. コード再利用戦略

| 既存資産 | 再利用方法 |
|---|---|
| `engine.ts`（純粋ロジック） | **完全再利用**。差分は `chunks` 配列の中身が長くなるだけ。 |
| `chunker.ts.chunkJapanese` | **そのまま使用**。`chunkJapaneseGrouped` を新規追加（内部で chunkJapanese を呼ぶ）。 |
| `useRsvp.ts` | **完全再利用**（名称は RSVP だが汎用エンジン Hook）。Sprint 5 で `useReadingEngine` にリネームする余地あり。 |
| `RsvpCountdownView.tsx` | **完全再利用**（chunk.tsx と preset/[id].tsx 両方から呼ぶ）。 |
| `RsvpRunnerView.tsx` / `ChunkRunnerView.tsx` | 別ファイル。共通化は Sprint 6 以降で他手法が来てから。 |
| `RsvpSetupView.tsx` / `ChunkSetupView.tsx` | 別ファイル。仕様差（チャンクサイズ選択 + プレビュー）が今後拡大する見込み。 |
| `RsvpDoneView.tsx` / `ChunkDoneView.tsx` | 別ファイル。Sprint 5 で機能 14 サマリーへ拡張時に共通化候補。 |
| `loadReadingSettings` / `saveReadingSettings` | 完全再利用。 |
| `metronome` モジュール | 完全再利用。 |
| `getDefaultStorageAdapter` / `getDefaultAudioBackend` | 完全再利用。 |

純粋ロジックの再利用率は**ほぼ 100%**。UI 層のみ意図的に重複を許容（YAGNI）。

## 7. 所感

- 純粋関数の再利用が効いた。`chunkJapaneseGrouped` を 1 つ足すだけでチャンク読みの「データ層」は完了し、エンジンと Hook はゼロ修正で動いた。Sprint 3 で時間をかけた「engine をフレームワーク非依存にする」設計判断が今 Sprint で明確に効果を発揮した形。
- プリセット実装は「duration 経過 = 完走」というやや雑な前提で進めたが、仕様書「3 分お試し」の趣旨にはそれで十分。Sprint 7 で精緻化する。
- ホーム画面のレイアウトが情報量増で重くなり始めている。Sprint 5 で Designer が「進捗カード」「最近のセッション」を追加するなら整理が必要。Designer に amendment を相談する候補。
- `[id].html` の dynamic route が静的サーブで動かない問題は、Sprint 8 の Web 公開で SPA fallback（`/training/preset/*` を index.html に向ける）が必要そう。preset URL 共有が v1 でユースケースになるかは未定。
- self-review を書きながら、`TrainingRunnerShell`（×ボタン + 進捗バー + メタ + メトロノームトグル + 一時停止オーバーレイ）を共通化したくなった。Sprint 6 の眼筋トレ（中央に固定円ではない）でも同じシェルが要りそうなので、その時にリファクタリングするのが最適タイミング。

---

## 追補: Sprint 4 Round 1 評価フィードバック対応（2026-05-03）

Evaluator Round 1 で Major 2 件指摘を受け、Stack header の登録を見直した。

### 修正内容

**1. `app/_layout.tsx` の Stack.Screen 登録階層を整理**

- Before: root に `training/rsvp` を個別登録 → Sprint 4 で追加した `training/chunk` `training/preset/[id]` が登録漏れになり、Expo Router がフォルダ名 `training` を自動タイトルにしたデフォルト header を生成していた。
- After: `<Stack.Screen name="training" options={{ headerShown: false, presentation: 'card' }} />` の 1 行登録に変更。training グループ全体を root から「ヘッダーなしのカード」として宣言し、配下のサブルートのヘッダー制御は `app/training/_layout.tsx` 側に委譲する階層責務分離。
- 効果: `/training/rsvp` `/training/chunk` `/training/preset/[id]` 全 3 画面で「training」ヘッダーが消え、screens.md 4.1 / 4.2 / 4.3 のミニマル原則準拠に戻った。

**2. AppHeader 併用画面の Stack header を統一して抑止**

- `dev/vocab-debug` `settings/toeic-level` `settings/font-size` の 3 画面は、いずれも画面内に `AppHeader` を持つため、Stack のデフォルトヘッダーと二重表示になっていた（Sprint 2 由来の既知問題が Sprint 4 で表面化）。
- これら 3 画面の Stack.Screen options を `headerShown: false` に揃えた（`title` プロパティは Stack 側では不要なので削除）。
- 効果: h1 がスクリーン内 1 つだけに統一され、a11y 上もクリーン。

### 修正範囲外

- training 系の View / engine / chunker / presets / テスト / プリセット定義は無変更
- 仕様書 / Designer 設計には影響なし（純粋に Expo Router の設定問題）

### 検証結果

- `npm test`: 166 件 PASS（リグレッションゼロ）
- `npx tsc --noEmit`: エラーゼロ
- `npm run build:web`: 成功、`/training/chunk` `/training/preset/[id]` `/training/rsvp` 含む 14 ルート生成
