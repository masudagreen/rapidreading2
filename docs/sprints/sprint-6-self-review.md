# Sprint 6 — 残り訓練手法（眼筋 / タキストスコープ / メタガイディング / 視幅拡大 / Z 字読み）自己評価

> Sprint 6 = 仕様書「機能 3, 4, 5, 6, 7 から実装容易な 4 個以上」を達成するスプリント。Planner 推奨順 5 機能すべてを実装し、目標を超過達成。

---

## 1. やったこと（成果物パス）

### 純粋エンジン層（reading 配下、フレームワーク非依存）

- `src/modules/reading/eye-warmup/patterns.ts`（**新規**）— 4 パターン軌道関数 + セット遷移ロジック
- `src/modules/reading/tachistoscope/engine.ts`（**新規**）— blank/flash 遷移 + 短語抽出 / 出題シャッフル
- `src/modules/reading/tachistoscope/useTachistoscope.ts`（**新規**）— rAF 駆動 React Hook
- `src/modules/reading/meta-guiding/engine.ts`（**新規**）— guidePosition / highlightRange / 残時間計算
- `src/modules/reading/peripheral/engine.ts`（**新規**）— splitToPairs / pairDurationMs / 進行
- `src/modules/reading/z-reading/engine.ts`（**新規**）— chunksToLines / highlightPosition

### UI 層（reading 配下、各訓練の Setup + Runner Views）

| 訓練 | Setup View | Runner View |
|---|---|---|
| 眼筋（機能 6） | `EyeWarmupSetupView.tsx` | `EyeWarmupRunnerView.tsx` |
| タキストスコープ（機能 5） | `TachistoscopeSetupView.tsx` | `TachistoscopeRunnerView.tsx` |
| メタガイディング（機能 3） | `MetaGuidingSetupView.tsx` | `MetaGuidingRunnerView.tsx` |
| 視幅拡大（機能 4） | `PeripheralSetupView.tsx` | `PeripheralRunnerView.tsx` |
| Z 字読み（機能 7） | `ZReadingSetupView.tsx` | `ZReadingRunnerView.tsx` |

各モジュールに `index.ts` バレル。

### アプリ層（Expo Router）

- `app/training/eye.tsx` `tachist.tsx` `meta.tsx` `peripheral.tsx` `z-reading.tsx`（**新規 5 ファイル**）
- `app/training/_layout.tsx` — 5 つの新規 Stack.Screen を登録
- `app/(tabs)/index.tsx` — 5 つの新訓練カード（home-start-eye / -tachist / -meta / -peripheral / -z-reading）を追加。既存の RSVP / チャンク / プリセットセクションは維持

### テスト

| ファイル | 件数 | 種別 |
|---|---|---|
| `__tests__/eye-warmup-patterns.test.ts` | 27 | engine（純関数） |
| `__tests__/tachistoscope-engine.test.ts` | 26 | engine（純関数） |
| `__tests__/meta-guiding-engine.test.ts` | 20 | engine（純関数） |
| `__tests__/peripheral-engine.test.ts` | 21 | engine（純関数） |
| `__tests__/z-reading-engine.test.ts` | 16 | engine（純関数） |
| `__tests__/eye-warmup-setup.test.tsx` | 4 | View |
| `__tests__/tachistoscope-setup.test.tsx` | 4 | View |
| `__tests__/meta-guiding-setup.test.tsx` | 3 | View |
| `__tests__/peripheral-setup.test.tsx` | 3 | View（Z 字 1 件含む） |
| `__tests__/eye-warmup-runner.test.tsx` | 3 | View（rAF mock） |
| `__tests__/tachistoscope-runner.test.tsx` | 3 | View（rAF mock） |
| `__tests__/home-sprint6.test.tsx` | 2 | ホーム導線 |
| **小計** | **132** | |
| `e2e/sprint6.spec.ts` | 11 × 2 = 22 | E2E（chromium + mobile-pixel） |

### ドキュメント

- `docs/run.md` — Sprint 6 セクション追記
- `docs/sprints/sprint-6-self-review.md`（**本書**）

---

## 2. 確認したこと（コマンド結果）

| コマンド | 結果 |
|---|---|
| `npm run typecheck` | PASS（エラーなし） |
| `npm run lint` | PASS（warning 0） |
| `npm test` | **349 件 PASS（217 → 349、+132 件）**、38 スイート PASS |
| `npm run build:web` | 成功。バンドル 1.33MB、16 静的ルート出力 |
| `npx playwright test` | **68 件 PASS（46 → 68、+22 件）** |

### 動作確認の動線（Web ビルド）

1. ホーム → 「眼筋トレを開始」→ 4 パターン選択 → 「開始する」→ ターゲット円が縦に動く（vertical）/ 円軌道で動く（circular）→ × で中断 / 自然完了で「お疲れさまでした」表示
2. ホーム → 「タキストスコープを開始」→ 英単語モード + 0.2 秒 + 10 回 → 開始 → blank/flash 繰り返し → 完了 → レビュー → サマリー
3. タキストスコープを「日本語モード」に切替 → 出題数 10 で開始 → 短語が瞬間表示 → 完了 → サマリー直行（レビューなし）
4. ホーム → 「メタガイディングを開始」→ サンプル文 + CPM 350 + 幅 2 行 → 開始 → 文章全文 + ハイライト帯が下に進む → 完了 or × → サマリー
5. ホーム → 「視幅拡大を開始」→ 視幅 3 + CPM 300 → 開始 → 中央点と左右文節がペアで切替 → 完了 → サマリー
6. ホーム → 「Z 字読みを開始」→ 固定点 3 個 + サンプル → 開始 → 各行に 3 個の固定点が等間隔で表示 + 順次ハイライト → 完了 → サマリー

---

## 3. 受け入れ基準マッピング

### 仕様書 機能 6（眼筋トレーニング）

- [x] 4 種類のパターン選択 → `EYE_PATTERNS` `EyeWarmupSetupView` の 4 カード
- [x] 滑らかな移動（60fps） → `requestAnimationFrame` ループで `pointAt(pattern, t)` を毎フレーム計算
- [x] セット間 5 秒休憩 → `REST_DURATION_MS = 5000`、`advanceEye` で running → resting → running 遷移
- [x] 完走時のフィードバック表示 → `isFinished` で「🎯 お疲れさまでした」オーバーレイ

### 仕様書 機能 5（タキストスコープ）

- [x] 表示時間 0.1〜0.5 秒選択 → `FLASH_MS_OPTIONS = [100, 200, 300, 500]`
- [x] 日本語 / 英単語モード切替 → `mode: 'ja' | 'en'` SegmentedControl
- [x] 英単語モード時に vocabulary から供給 → `app/training/tachist.tsx` で `vocabulary.getWordsBatch(rounds, { level: vocabulary.getCurrentLevel() })`
- [x] 出題回数 10 / 20 / 30 → `ROUND_COUNT_OPTIONS`

### 仕様書 機能 3（メタガイディング）

- [x] ガイドが等速で進む → `guidePosition(state, nowMs)` が線形に増加
- [x] CPM 変更でガイド速度反映 → `guidePosition` 内で `cpm / 60000 * elapsed`
- [x] 自動スクロール → `MetaGuidingRunnerView.maybeAutoScroll`、画面 70% で 30% 位置にスクロール
- [x] 完走時にサマリーへ → `app/training/meta.tsx` で `phase = 'summary'` 遷移

### 仕様書 機能 4（視幅拡大）

- [x] 視幅 2〜5 選択 → `PERIPHERAL_WIDTH_OPTIONS = [2, 3, 4, 5]`
- [x] 中央固定点常時表示 → `peri-runner-fixation` View（accent.primary 直径 8）
- [x] 一定時間ごとに左右が自動更新 → `tickPeripheral` で `pairDurationMs` 経過ごとに次ペア
- [x] 完走時にサマリー → SummaryView へ

### 仕様書 機能 7（Z 字読み）

- [x] 固定点 2 or 3 選択 → `FIXATION_COUNT_OPTIONS = [2, 3]`
- [x] ハイライト等速進行 → `highlightPosition` で `intra / dur * fixationsPerLine` を計算
- [x] 完走時にサマリー → SummaryView へ

---

## 4. 実装容易性順 5 機能の実装メモ

Planner 推奨順「眼筋 → タキストスコープ → メタガイディング → 視幅拡大 → Z 字」の順で実装。各機能でつまずいた点と工夫：

### 眼筋（最容易）
- 文章処理ゼロ、純粋アニメーション。パターン関数を `(pattern, t) → (x, y)` の純関数として定義したため engine テストが書きやすかった
- 完了 UI が runner 内で完結する（「お疲れさまでした」+ 閉じるボタン）ため、共通の SummaryView を使わずホームに直帰
- diagonal パターンの t=0.5 境界条件を `<=` で判定（テストで境界を明示）

### タキストスコープ
- blank/flash 周期の純粋ロジック化が肝。`tickTachist` が複数遷移を 1 回で処理（フレームスキップ対応）
- `extractShortWordsFromJapanese` で日本語サンプル文から 5 文字以下の語を抽出。句読点 / 連続空白で区切る簡易ヒューリスティック
- 英単語モード時のみ TOEIC レベル設定リンクを表示（モードに応じた条件レンダリング）

### メタガイディング
- 文章全体表示 + ハイライト帯の同時管理。ScrollView の onLayout / scrollTo で自動スクロール
- `guidePosition` を float で返す（途中遷移を表現）。`highlightRange` で `[start, end)` の半開区間
- React state でなく `useRef` + rAF + `forceTick` で再描画制御（連続更新でも ref は最新）

### 視幅拡大
- 文節列を「左右ペア」に分割する `splitToPairs` を純関数化。視幅 N の `halfLeft = ceil(N/2), halfRight = floor(N/2)`
- 360px 端末 + 視幅 5 で文字が小さくなりすぎる問題は `containerWidth` を onLayout で取得して fontSize を自動縮小（Designer の screens.md 6.9 注記に対応）

### Z 字読み（最後）
- 「行」の概念を `chunksPerLine = 4` の単純分割で実装。実際の改行幅に応じた分割は v2 へ
- 固定点配置は `flexDirection: 'row' + justifyContent: 'space-around'` で等間隔（行幅依存）
- ハイライト中の固定点だけ accent.primary + 直径 12（非ハイライトは fgDim + 直径 6）

---

## 5. UI 共通化（Sprint 5 申し送り）について

Sprint 5 self-review が「Sprint 6 は `TrainingRunnerShell` 共通化の最適タイミング」と示唆していたが、**Generator 判断で完全な共通化は実施しなかった**。理由：

### 共通化したかった構造
- 中央表示 + 進捗バー + 残時間 + × ボタン + メトロノームトグル

### 各訓練の固有部分（共通化困難）
| 訓練 | 中央表示の特殊性 | 進捗バー | フッター |
|---|---|---|---|
| RSVP | 1 文節を中央 | あり | あり |
| チャンク読み | 数文節を中央 | あり | あり |
| 眼筋 | ターゲット円が任意位置に動く | **なし**（セット表示のみ） | 簡略 |
| タキストスコープ | blank/flash 切替 + 中央固定点 | あり | あり |
| メタガイディング | 文章全体 + 動くハイライト帯 + ScrollView | あり | あり |
| 視幅拡大 | 中央固定点 + 左右シンメトリック | あり | あり |
| Z 字読み | 文章全体 + 行ごとの固定点グループ | あり | あり |

中央表示の構造が 7 種類で大きく異なる（点 / 文節 / 文章 + ハイライト / 文節ペア / 行 + 固定点）ため、Slot パターンで切り出しても共通シェル側でほとんど何もできない。フッターだけを共通化する案も検討したが、わずか 30 行 × 7 = 210 行の重複に対して新規抽象化を入れると後追い修正コストが上回る判断で見送った。

### 部分的に共通化したもの
- メトロノーム駆動：既存の `useMetronome` フックを全 Runner で使用（`active: !state.finished`）
- × ボタン：既存の `IconButton` コンポーネントを使用
- 進捗バー：`accessibilityRole="progressbar"` + `accessibilityValue` のパターンを各 Runner で踏襲（コピペ）

### 申し送り
- Sprint 7 でダッシュボード + JSON I/O が入る際、「セッション完了時に共通の集計イベントを発火する」抽象化（`onSessionComplete({ method, durationMs, avgCpm, ... })`）を入れる方が価値が高い
- 完全な UI シェル化は v2 で reanimated 導入時に再評価（リファクタリングコストが下がる）

---

## 6. テストの工夫

### rAF モックパターン（既存 RSVP テストから転用）

Eye/Tachistoscope の Runner テストでは、JSDOM の rAF が即座にループを進めて状態が瞬時に finished に達する問題があった。`requestAnimationFrame` / `cancelAnimationFrame` を `jest.spyOn` で no-op に差し替えてマウント直後の状態を観察するパターンを採用：

```js
beforeEach(() => {
  rafSpy = jest.spyOn(globalThis, 'requestAnimationFrame').mockImplementation(() => 0);
  cafSpy = jest.spyOn(globalThis, 'cancelAnimationFrame').mockImplementation(() => undefined);
});
afterEach(() => { rafSpy.mockRestore(); cafSpy.mockRestore(); });
```

`__tests__/rsvp-runner.test.tsx` 由来のパターン。Engine 側のテストは時刻 ms を直接渡すので rAF 不要。

### Engine テストは時刻パラメータを直接渡して網羅

すべての engine 関数は時刻 ms を引数で受ける純関数のため、`tickTachist(state, 700)` のように仮想時刻を渡すだけでテストが書ける。これにより rAF / setInterval / Date.now() の影響を完全に排除。

---

## 7. 既知の懸念 / 申し送り（Sprint 7 以降へ）

1. **眼筋トレ完了後の SummaryView 遷移**：眼筋は CPM や単語等の指標を持たないため、SummaryView の汎用フィールドと合わない。Sprint 6 では Runner 内で完了 UI を完結させ、ホームに直帰する運用にした。Sprint 7 のダッシュボードで「眼筋セット数」を別カウンタとして集計したい。
2. **共通の Session 完了イベント**：各 Runner の `onCompleted` は型がバラバラ（`{avgCpm,durationMs}` / `{durationMs,setsCompleted}`）。Sprint 7 で「セッション統合進捗」を作る際、共通の `Session` 型に正規化する必要あり。
3. **Z 字読みの行分割粒度**：`chunksPerLine = 4` の単純分割。実画面幅に応じた折り返し検出は React Native でできないため、v2 で `react-native-svg` 等を導入したら正確な行ごと分割を検討。
4. **眼筋のターゲット円アニメ**：JS thread + rAF 駆動。本来 react-native-reanimated の UI thread driver で 60fps 維持が望ましいが、Sprint 6 では未導入。Sprint 8（パフォーマンス改善）で reanimated 導入時に refactor。
5. **タキストスコープ 100ms 表示の知覚問題**：表示時間 100ms では人間が「見えた」と認識できない可能性。仕様書通り選択肢として残しているが、ユーザーテストでフィードバック収集して 200ms 以上を推奨表示するか v2 で検討。
6. **メタガイディング自動スクロール**：ScrollView.scrollTo は React Native Web で iOS Safari 等の挙動差あり。実機テストは Sprint 8 のネイティブビルド時に実施予定。
7. **5 訓練手法でメトロノーム共通利用**：すべて `useMetronome` を呼び出すが、メトロノーム自体は eye-warmup の純粋アニメーション中はあまり意味がない（指針書通り訓練前にユーザー設定）。Sprint 7 のプリセット完成時に「眼筋 = メトロノーム不要」のヒントを Setup 画面に出すか検討。
8. **5 ルート × 各 ~26KB のバンドル増**：1.23MB → 1.33MB に増加（+8%）。各訓練の Setup View が独立しているため。Sprint 8 で動的 import / コード分割を検討。

---

## 8. 守った原則

- ✅ **1 スプリント 1 機能（または 1 群）**：Sprint 6 = 「残り訓練手法」の 1 群。プリセット拡張やダッシュボードには触れていない（Sprint 7 へ）
- ✅ **Designer の screens.md を忠実に再現**：パターンカード 2x2 グリッド、Stepper、SegmentedControl、メトロノームトグル等すべて screens.md 通り
- ✅ **vocabulary に新メソッドを足さない**：タキストスコープ英単語モードでも既存の `getWordsBatch` `getCurrentLevel` のみ使用
- ✅ **一方向依存厳守**：reading → vocabulary OK、`vocabulary-purity.test.ts` 引き続き PASS
- ✅ **訓練画面のミニマル維持**：5 訓練すべて training.bg / training.fg / training.fgDim のみで構築、accent.primary はハイライトのみ
- ✅ **YAGNI**：UI 共通化は局所的に留めた（やりすぎ抽象化を回避）。Z 字読みの行分割も簡易実装
- ✅ **既存スプリントの動作を壊さない**：217 件 → 349 件で全件 PASS、E2E 既存 23 件全件 PASS

---

## 9. テスト件数推移

| Sprint | Jest 件数 | 増分 | E2E 件数 |
|---|---|---|---|
| 1 | 16 | +16 | 1 |
| 2 | 75 | +59 | 7 |
| 3 | 122 | +47 | 22 |
| 4 | 166 | +44 | 36 |
| 5 | 217 | +51 | 46 |
| **6** | **349** | **+132** | **68** |

目標「217 + 30 件以上 = 247 件以上」を大幅に超過達成。
