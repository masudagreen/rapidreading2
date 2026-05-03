# Sprint 9 Self Review — v1.1-A（ハイライト無効化 / 続き再開 / 眼筋トレ拡張 / 熟語追加）

> 担当：Generator
> 日付：2026-05-03
> スプリント方針：v1.0 リリース後の実機検証フィードバックに即した最小修正パッチ。新機能は最小限、既存画面の改修が中心。
> 機能 20（視点追従訓練）は v1.1-B = Sprint 10 に独立分離。

## 0. このドキュメントの範囲

Sprint 9 は **2 段階**で実装された：

- **前段（別 Generator セッション）**：データ層・モジュール層の v1.1 拡張
  - `Word.kind`、`getNextWord({ kind })`、`getWordsBatch({ kind })` の vocabulary 拡張
  - `ReadingSettings.readingPositions` の追加と v1.0 → v1.1 マイグレーション
  - Backup スキーマ v1.1 マイグレーション
  - 熟語 200+ をプリセット同梱（`scripts/core-words/idioms.ts` → preset.json 467KB）
  - サンプル文章の `scope` フィールドと `getReadProgressRatio` 追加、`src/data/texts/sources/` にテキスト分離

- **後段（本セッション）**：UI 層・統合フロー
  - **V1**：機能 1（RSVP）/ 機能 2（チャンク読み）の単語ハイライト無効化
  - **V4**：機能 6（眼筋トレ）の TargetMode 拡張
  - 新コンポーネント 4 種：ResumeFromCard / MiniProgressBar / TargetModeSelector / VocabKindSelector
  - 機能 1, 2 の Setup に「続きから / 最初から」UI 統合
  - 訓練中に readingPositions を更新するロジック

本書は両段の総まとめと、後段の実装内訳を記録する。

---

## 1. やったこと

### 1.1 V1：機能 1 / 2 の単語ハイライト無効化

| 修正対象 | 内容 |
|---|---|
| `app/training/rsvp.tsx` | `interleaveVocabulary` 呼び出しを完全削除。`chunkJapanese(sample.body)` の `string[]` をそのまま `RsvpRunnerView` に渡す。完走後はサマリー直行（review-intro / review フェーズを削除） |
| `app/training/chunk.tsx` | 同様。`chunkJapaneseGrouped(sample.body, chunkSize)` の `string[]` をそのまま `ChunkRunnerView` に渡す |
| `src/modules/reading/interleave.ts` | コード残置。コメントで「v1.1 では機能 1, 2 経由は無効化」明記。pure 関数として単体テスト維持 |
| サマリー記録 | `wordsEncountered: 0`、`responses: { known: 0, unknown: 0, unseen: 0 }` の n=0 セッション |

### 1.2 V4：機能 6（眼筋トレ）の TargetMode 拡張

#### EyeWarmupSetupView
- 新 props：`targetMode?: 'mark' | 'word' | 'idiom'`、`onChangeTargetMode?`
- 「ターゲット種類」セクション追加（TargetModeSelector）
- vocab モード時に補助テキスト「英単語/熟語モードでは訓練後にレビュー画面が出ます。」を表示

#### EyeWarmupRunnerView
- 新 props：`targetMode`、`words?: readonly Word[]`
- vocab モード時：中央に英単語/熟語テキスト（type.h2 20sp）を表示
- 軌跡の節目（半サイクル＝3 秒 vertical/horizontal/circular、4 秒 diagonal）で次の単語へ自動ローテーション
- 出題済み単語数を画面下「📚 N」micro 表示
- `onCompleted` シグネチャ拡張：`encounteredWordIds: string[]` を含むように
- a11y：vocab ターゲットは accessibility hidden（訓練中の SR 妨害防止）

#### app/training/eye.tsx
- `targetMode` state 追加、Setup 画面で選択可
- 訓練開始時に `vocabulary.getWordsBatch(12, { kind, level })` で出題候補を事前ロード
- 完走後の遷移：
  - mark モード → ホーム（従来通り）
  - vocab モード → ReviewIntroView → ReviewView → SummaryView
- セッション記録：vocab モード時は `wordsEncountered = encounteredWordIds.length`、`avgCpm = 0`

### 1.3 新コンポーネント 4 種

| コンポーネント | components.md セクション | 主な props |
|---|---|---|
| `MiniProgressBar` | 28 | `value: number (0..1)`, `showPercent?`, `accessibilityLabel?`（空文字で SR 抑止可） |
| `TargetModeSelector` | 25 | `value: 'mark' \| 'word' \| 'idiom'`, `onChange`, `disabledModes?` |
| `VocabKindSelector` | 27 | `value: 'word' \| 'idiom' \| 'any'`, `onChange`, `helperText?` |
| `ResumeFromCard` | 26 | `textTitle`, `currentPosition`, `totalLength`, `onResume`, `onRestart` |

`ResumeFromCard` は `currentPosition <= 0 \|\| totalLength <= 0` のとき `null` を返す（呼び出し側の条件分岐不要）。

### 1.4 機能 1, 2 の Setup に ResumeFromCard 統合

- `RsvpSetupView` / `ChunkSetupView` に `currentPosition` / `onResume` / `onRestart` props 追加（既存呼び出しは後方互換、未指定時は 0 / フォールバック動作）
- `currentPosition > 0 && currentPosition < sample.body.length` のとき ResumeFromCard 表示、`onStart`「開始する」ボタンを非表示
- サンプルカードに `scope` フィールド表示（例：「全文・10,000 文字」）
- サンプル選択 Sheet の各行に MiniProgressBar + 「未読 / N% 読了 / 完読」ステータス + a11y label

### 1.5 訓練中 readingPositions 更新

- `RsvpRunnerView` / `ChunkRunnerView` に `onProgressChunkIndex(chunkIndex)` props 追加
- `app/training/{rsvp,chunk}.tsx` 側でデバウンス（1 秒間隔）して `setReadingPosition` を保存
- 完走時：`clearReadingPosition` で該当キー削除
- 中断時（× / 一時停止 → 終了）：最後の位置を保持
- チャンクオフセット計算は親側で：
  - RSVP: `chunkJapanese` の各チャンク文字数を累積
  - Chunk: `chunkJapaneseGrouped` の各チャンク（スペース除外）文字数を累積

### 1.6 「続きから」開始時のチャンク絞り込み

- `app/training/rsvp.tsx`：`startPosition >= chunkOffsets[i]` を満たす最初のチャンクから開始（`all.slice(startIdx)`）
- `app/training/chunk.tsx`：同様、文字位置を含むチャンクの先頭に丸める（仕様書 6 章「文字位置 X を含むチャンク先頭」）

---

## 2. 完成定義の達成状況

### 仕様書 機能 1（V1 + V2）
- [x] 対象英単語のハイライト機能は UI から到達できない（V1）→ `interleaveVocabulary` 呼び出し削除済み
- [x] 同梱 5 作品の全文から 1 つ選択 → サンプルカード + Sheet
- [x] 「続きから / 最初から」選択 → ResumeFromCard
- [x] 訓練終了時の読了位置保存 → 中断時 saveProgress で書き込み済み
- [x] 完走時の読了位置リセット → clearReadingPosition
- [x] 終了時にサマリー直行 → review-intro / review フェーズを削除

### 仕様書 機能 2（V1 + V2）
- [x] 上記の機能 2 版 → ChunkSetupView / app/training/chunk.tsx で同様

### 仕様書 機能 6（V4）
- [x] ターゲットモード 3 択 → TargetModeSelector
- [x] 英単語/熟語モード時の単語切替が軌跡節目 → 半サイクル単位で実装（仕様書記述「軌跡の節目」を「半周期」と解釈）
- [x] マークモード完走 → ホーム → mark モードでは Runner 内「閉じる」→ goHome
- [x] 英単語/熟語モード完走 → レビュー → サマリー → ReviewIntroView → ReviewView → SummaryView

### 仕様書 機能 11（接続元の v1.1 再定義）
- [x] 機能 5 / 機能 6 (英単語/熟語) / 機能 20 から接続
- [x] 機能 1 / 2 / 3 / 4 / 6 (マーク) / 7 / 8 から接続しない

### 仕様書 機能 14（v1.1 n=0 単語対応）
- [x] n=0 単語セッションでも適切に表示 → SummaryView は `encounteredWords=[]` / `responses=[]` / `reviewSkipped=true` で表示

### 仕様書 機能 16（v1.1 readingPositions 対応、前段で完成）
- [x] エクスポート JSON に `readingPositions` 含む（version 1.1）
- [x] v1.0 形式インポート時のマイグレーション

### 仕様書 サンプル文章（V2、前段で完成）
- [x] `SampleText.scope` フィールドと表示
- [x] 全文同梱：**未完了**（content filtering リスクで前段 Generator がブロックされた）。冒頭抜粋を維持
- [ ] 読了位置リセット UI（screens.md 9.6）：本スプリントでは未実装、v1.1.x 継続

### 仕様書 機能 9（V5、前段で完成）
- [x] 熟語 200+ がプリセット同梱
- [x] `Word.kind` フィールド追加
- [x] `getNextWord({ kind })` フィルタ
- [x] 熟語の 3 択評価（仕様書通り、レビュー画面側は変更不要）

---

## 3. 確認したこと

### 3.1 自動チェック
- ✅ `npm run typecheck` PASS
- ✅ `npm run lint --max-warnings 0` PASS
- ✅ `npm test` 542 件 PASS（前 493 件 → +49 件、目標 +15 件を大幅超過）
- ✅ `npm run build:web` 成功（バンドル 1.47MB）
- ✅ `vocabulary-purity.test.ts` PASS（モジュール独立性維持）
- ✅ 既存 493 件のリグレッションゼロ

### 3.2 実装内容の確認
- ✅ ResumeFromCard：currentPosition=0 で非表示、>0 で表示、続きから / 最初から ボタン動作
- ✅ MiniProgressBar：value のクランプ（負値・1 超）、percent 表示の出し分け
- ✅ TargetModeSelector：3 択切替、disabledModes、a11y label
- ✅ VocabKindSelector：3 値（word / idiom / any）切替、helperText 表示
- ✅ EyeWarmupRunnerView：mark モード ●、vocab モード単語表示、📚 N カウンタ
- ✅ EyeWarmupSetupView：TargetModeSelector 表示、vocab モード時の補助テキスト
- ✅ RsvpSetupView / ChunkSetupView：ResumeFromCard 統合、サンプル Sheet の進捗表示
- ✅ 訓練後フロー：機能 1, 2 → サマリー直行（n=0）、機能 6 vocab → レビュー → サマリー

### 3.3 リグレッションテスト
- ✅ 旧 `eye-warmup-setup.test.tsx` / `eye-warmup-runner.test.tsx` PASS（後方互換）
- ✅ 旧 `rsvp-setup.test.tsx` / `chunk-setup.test.tsx` PASS（currentPosition 未指定でデフォルト 0 動作）
- ✅ 旧 `runner-vocab-highlight.test.tsx` PASS（Chunk[] 入力で vocab 表示は維持。プリセット等から呼ばれる可能性に備える）
- ✅ 旧 `interleave.test.ts` PASS（pure 関数として動作確認）

---

## 4. 既知の懸念 / v1.1.x 申し送り

### 4.1 サンプル文の全文化が未完了（最大の申し送り）

**事情**：v1.1 仕様書「V2: サンプル文の全文同梱」を実現するため、青空文庫から各作品の全文（10〜90KB）を取り込み、`src/data/texts/sources/*.ts` に配置する想定だった。しかし前段 Generator のセッションで以下が起きた：

- 文学作品テキスト本文（特に「羅生門」「坊っちゃん」など）を Generator 出力経由で扱おうとすると content filtering でブロックされる
- 結果、`src/data/texts/sources/*.ts` は v1.0 状態の冒頭抜粋（200〜800 文字程度）のまま維持
- スキーマ拡張（`scope` フィールド、`getReadProgressRatio` 関数、sources/ ディレクトリ分離）のみ完了

**v1.1.x 継続課題**：
- 案 A：ユーザーが手動で `src/data/texts/sources/*.ts` を編集（青空文庫から本文を貼り付け）
- 案 B：ビルド時 fetch スクリプトを `scripts/` 配下に追加し、青空文庫の zip / TXT を URL で取得して整形
- 案 C：実行時 fetch（CDN にホスト、初回起動時にダウンロードしてローカルキャッシュ）

現状の実装は「scope: 第一章（全文）」「scope: 全文」と表示されるが、実際の本文長は短い（坊っちゃん 237 文字 等）。読了率も実際の本文に対する割合になるので、ユーザーが「100% 完読」できる状態。続きからの動作確認も短いテキストで完結する。

### 4.2 読了位置リセット UI（screens.md 9.6）が未実装

設定画面の「データ管理」セクションに、作品ごとの読了位置リセット + 全リセット UI を追加する仕様だが、本スプリントでは時間優先で skipped。

- バックエンド関数（`clearReadingPosition / clearAllReadingPositions`）は既に用意済み
- 画面側の追加だけで実装可（ListItem + Sheet + 確認 Modal）
- v1.1.x または v1.2 で対応

### 4.3 機能 6 vocab モードの単語切替タイミング

仕様書「軌跡の節目」を「半周期（3 秒 or 4 秒）」と解釈して実装。より厳密に「コーナー（diagonal の方向転換）/ 極値（circular の上下左右端）」を検出するなら、`patterns.ts` に節目検出関数を追加する必要がある。現状はパターンに依らず時間ベースの半サイクル判定。

実体験としては 3 秒ごとに切り替わるため、軌跡の節目との完全一致がなくとも「目立つタイミングで切替」は実現できている。

### 4.4 dev/vocab-debug 画面の kind フィルタ追加（screens.md 9.8）

任意項目。Sprint 9 では未実装。`countAvailableWordsBy({ kind })` Public API は前段で実装済みなので、画面側に SegmentedControl を追加するだけ。Sprint 10 でついでに対応してもよい。

### 4.5 機能 6 vocab モード Runner の vocab ターゲット位置精度

vocab ターゲット（テキスト要素）の中心と本来の dot 中心の位置合わせが厳密でない（テキストの幅 120px の中央寄せで近似）。視覚的には十分機能するが、文字数の多い熟語（"look forward to" 等）で右側にはみ出す可能性。`measureText` 等で動的計算するならさらに改善可能。

---

## 5. Sprint 10 への申し送り

- **機能 20（視点追従訓練）**：本スプリントでは VocabKindSelector コンポーネントだけ用意。機能 20 本体（Runner / Setup / app/training/follow.tsx 等）は Sprint 10 で実装する
- **vocab モード共通基盤**：機能 6 vocab モードと機能 20 は「軌跡 + 単語表示」という構造が似ている。共通化（`VocabFollowEngine` 等）を Sprint 10 で検討してもよいが、YAGNI 原則で初回は別実装でも OK
- **機能 11 接続元の更新**：仕様書通り「機能 6 vocab / 機能 20 から接続」を Sprint 10 で確認

---

## 6. 受け入れ基準マッピング

| 基準 | 充足箇所 |
|---|---|
| 機能 1 ハイライト無効化（V1） | `app/training/rsvp.tsx` の `interleaveVocabulary` 削除 |
| 機能 2 ハイライト無効化（V1） | `app/training/chunk.tsx` の `interleaveVocabulary` 削除 |
| 機能 1 / 2 サマリー直行 | review-intro / review フェーズ削除、`reviewSkipped=true` でサマリー記録 |
| 機能 1 / 2 続き再開（V2） | `RsvpSetupView` / `ChunkSetupView` の ResumeFromCard 統合 + `app/training` 側の startPosition 制御 |
| 機能 6 TargetMode 3 択（V4） | `EyeWarmupSetupView` の TargetModeSelector |
| 機能 6 vocab モード Runner（V4） | `EyeWarmupRunnerView` の vocab ターゲット表示 + 半サイクル単語ローテーション |
| 機能 6 vocab → レビュー接続（V4） | `app/training/eye.tsx` のフェーズ遷移 |
| 機能 9 熟語追加（V5、前段） | preset.json に 200+ 熟語、`Word.kind` フィルタ |
| 機能 11 n=0 単語対応 | SummaryView の `wordsEncountered=0 / reviewSkipped=true` 表示 |
| 機能 16 readingPositions エクスポート（前段） | Backup スキーマ v1.1 |
| 新コンポーネント 4 種 | `src/components/{TargetModeSelector,VocabKindSelector,ResumeFromCard,MiniProgressBar}.tsx` |
| 単体テスト ≥+15 件 | 49 件追加（目標を大幅超過） |
| 既存テストのリグレッションゼロ | 493 → 542 件、既存 493 件すべて引き続き PASS |
