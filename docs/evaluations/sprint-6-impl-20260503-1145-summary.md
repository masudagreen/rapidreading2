# Evaluator impl レビュー（Sprint 6）— 補完サマリー

> Evaluator のツール権限（Write 不在）の都合で原本不在のため、
> オーケストレーターが Evaluator の口頭報告から事実を補完して保存した最小レポート。

## 結論
**合格（OK）**

## 環境
- 評価日：2026-05-03
- 起動：`npm run build:web` → `npx serve dist -l 4173`
- ビューポート：375×812 / 1280×800

## A. 静的・テスト
- `npm test`：38 suites / 349 件 PASS
- `npx tsc --noEmit`：エラーゼロ
- `npm run lint`：warning ゼロ
- `npm run build:web`：成功（19 静的ルート、bundle 1.33 MB）

## B. 動作評価（5 訓練手法、すべて受け入れ基準達成）

### 機能 6（眼筋トレーニング）
- 4 パターン（上下 / 左右 / 対角 / 円運動）選択可能
- 円運動パターン：青いターゲット円（直径 24）が楕円軌道を rAF 駆動で滑らかに移動
- セット間 5 秒休憩（28→24→21→15 とカウントダウン）
- 完走時に「お疲れさまでした」フィードバック
- 画面：メトロノーム表示・セット番号・残時間のみ。**真にミニマル**

### 機能 5（タキストスコープ）
- 表示時間 0.1 / 0.2 / 0.3 / 0.5 秒選択
- 日本語 / 英単語モード切替
- 英単語モード：vocabulary 連携で TOEIC「〜500（基礎）」帯から `tell` 等が出題
- 出題回数 10 / 20 / 30
- 10/10 完了 → レビュー画面 → サマリー → ホームの遷移完璧

### 機能 3（メタガイディング）
- 文章全体（坊っちゃん）が文節単位で表示
- 複数行にハイライト帯（紺色背景＋左縦バー）
- 500 CPM 進行、画面 70% 到達時の自動スクロール発動
- × 中断 → Summary 直行

### 機能 4（視幅拡大）
- 視幅 2〜5 で選択
- 中央 accent.primary の `・` を不動点に、左右シンメトリックに文節配置
- 視幅 5 + 360px 端末でフォント自動縮小

### 機能 7（Z 字読み）
- 各行に固定点 2 or 3 を等間隔配置
- 現在ハイライト中の固定点だけ accent.primary（青・大）
- 文章全体表示も両立

### ホーム連携
- 5 つの新訓練カード（home-start-eye / -tachist / -meta / -peripheral / -z-reading）追加
- 各カードから訓練画面に遷移可能

## C. 訓練画面のミニマル原則維持
- 5 訓練すべてで × ボタン + 中央コンテンツ + 進捗 + メトロノーム表示のみ
- 装飾過多なし

## D. リグレッション
- RSVP setup 正常表示
- ホーム既存カード（3 分お試し / RSVP / チャンク）維持
- タキストスコープ → レビュー → サマリー連携壊れず
- レビュー / サマリー / ダーク・ライト / TOEIC レベル動作
- コンソールエラー 0 件、ネットワーク 4xx・5xx 0 件

## E. R1 一方向依存
- `vocabulary` 配下から `modules/reading` 参照ゼロ
- `reading → vocabulary` は 8 ファイル（タキストスコープ等が import、意図通り）
- `vocabulary-purity.test.ts` PASS
- vocabulary に新メソッド追加なし

## F. コード品質
- 各訓練手法が `src/modules/reading/<method>/` に閉じている
- engine.ts / patterns.ts は React/RN/Expo に依存しない
- スコープ外実装（ダッシュボード等）はゼロ

## レスポンシブ
- 1280px / 360px の両方で `scrollWidth - innerWidth = 0`（横はみ出しゼロ）

## Sprint 6 設計判断（Generator 自己評価から）
- TrainingRunnerShell 共通化は**意図的に見送り**：5 訓練の中央表示構造が大きく異なるため YAGNI 判断
- 共通利用：useMetronome / IconButton / Button / Card / SegmentedControl / Stepper / ToggleSwitch
- 眼筋は CPM/単語持たないため Runner 内で完結（SummaryView スキップ、ホーム直帰）

## 新訓練手法の完了 → サマリー遷移
- タキストスコープ（英単語）：10 単語 → ReviewIntro → スキップ → Summary 完璧動作
- メタガイディング / 視幅拡大 / Z 字：× 中断 → Summary 直行（中断時のサマリー必須も担保）
- 眼筋：CPM/単語等の指標を持たないため SummaryView スキップ、ホーム直帰（仕様通り）

## 結論
合格。Sprint 7（ダッシュボード + JSON I/O + 自由組み立て + プリセット完成）へ進める。
