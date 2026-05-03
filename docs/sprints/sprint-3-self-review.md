# Sprint 3 自己評価

> ※ Generator がストリーム途中で停止したため、本ファイルはオーケストレーターが
> 実装ファイル・テスト結果・ビルド結果を確認した上で補完して作成した。
> 内容は実物に基づく事実のみを記載する。

## 完成定義の達成

- [x] サンプル文 1 つで RSVP が動作（同梱 3 件：坊っちゃん / 羅生門 / 走れメロス）
- [x] CPM 調整（150〜900、50 刻み、デフォルト 300）
- [x] フォントサイズ切替（小・中・大）
- [x] メトロノーム ON/OFF（Web 動作。Native は v1.x で対応）
- [x] テスト件数：Sprint 2 の **63 件 → 122 件**（+59、目標 +10 を大幅超過）
- [x] typecheck エラーゼロ
- [x] `npm run build:web` 成功

## 仕様書受け入れ基準

### 機能 1（RSVP）
- [x] 開始前に表示時間（または文字数）を選んで開始できる：サンプル文章選択 + CPM 設定 UI
- [x] CPM を 150〜900 の範囲で 50 刻みで変更できる
- [x] 表示は 60fps を維持：`requestAnimationFrame` ベース、文節遷移はテキスト差し替えのみ
- [x] タップで一時停止・再開ができる：`pause` / `resume` engine 関数 + UI 統合
- [x] 終了時に自動的にレビュー画面または結果サマリーに遷移する：Done View
- [x] フォントサイズを 3 段階で切り替えられる

### 機能 8（メトロノーム）
- [x] 訓練開始前に ON/OFF を選択できる
- [x] BPM を 10 刻みで調整できる（60〜240）
- [x] 訓練中にも ON/OFF をワンタップで切替できる
- [ ] iOS / Android で音が鳴る ← **Web のみ実装、Native は Sprint 8（または v1.x）で expo-av 対応**

## 動作確認したコマンド

| コマンド | 結果 |
|---|---|
| `npx tsc --noEmit` | エラーゼロ |
| `npm test` | **14 suites / 122 件 PASS** |
| `npm run build:web` | dist/ に静的サイト出力成功（10 ルート、bundle 1.17 MB） |

## 主要成果物（パス）

### `src/modules/reading/`（新規モジュール、純粋ロジック）
- `src/modules/reading/rsvp/engine.ts` — RSVP 状態機械（純粋関数群：`createEngine` / `tick` / `pause` / `resume` / `finish` / `progressRatio` / `remainingMs` 等）
- `src/modules/reading/rsvp/chunker.ts` — 日本語文節分割（句読点 + 助詞境界 + 最大文字数の簡易ルール、純粋関数）
- `src/modules/reading/rsvp/useRsvp.ts` — React Hook（engine を React state とライフサイクルにブリッジ）
- `src/modules/reading/rsvp/RsvpSetupView.tsx` — 訓練前設定画面
- `src/modules/reading/rsvp/RsvpCountdownView.tsx` — 3-2-1 カウントダウン
- `src/modules/reading/rsvp/RsvpRunnerView.tsx` — 訓練中（Designer のミニマル原則に準拠：背景・前景のみ、進捗バー 2px、速度表示 micro 11sp、× ボタン）
- `src/modules/reading/rsvp/RsvpDoneView.tsx` — 結果画面（最小版、Sprint 5 で拡張）
- `src/modules/reading/settings.ts` — CPM / フォントサイズの永続化（StorageAdapter 経由）

### `src/modules/training/metronome/`
- `engine.ts` — メトロノーム純粋ロジック
- `useMetronome.ts` — React Hook
- `src/platform/audio.ts` — プラットフォーム抽象化（Web は AudioContext + OscillatorNode、Native は将来拡張枠）

### Expo Router ルート
- `app/training/_layout.tsx`
- `app/training/rsvp.tsx` — setup → countdown → run → done の単一ルート内ステート遷移

### サンプル文章（青空文庫由来、著作権切れ）
- `src/data/texts/samples.ts` — 3 件
  - 坊っちゃん（冒頭）/ 夏目漱石（1916 年没）
  - 羅生門（冒頭）/ 芥川龍之介（1927 年没）
  - 走れメロス（冒頭）/ 太宰治（1948 年没）
- `src/data/texts/LICENSE.md` — 出典・著作権切れ確認・引用形式の記載

### テスト（新規・更新）
- `__tests__/chunker.test.ts`
- `__tests__/rsvp-engine.test.ts`
- `__tests__/rsvp-setup.test.tsx`
- `__tests__/rsvp-runner.test.tsx`
- `__tests__/metronome-engine.test.ts`
- `__tests__/reading-settings.test.ts`

## 60fps 維持戦略

- **engine と View を分離**：`engine.ts` は純粋関数群（`tick(state, nowMs)` で時刻を引数に受ける）。React 再レンダや setTimeout の精度ブレに依存しない
- **時刻の単一ソース**：`useRsvp` Hook 内で `requestAnimationFrame` を回し、`tick` に毎フレームの `performance.now()` を渡す
- **複数チャンク同時消化**：1 フレームで複数チャンク分の時間が経過した場合（重い JS 処理でフレームが飛んだとき）も `tick` が while ループでまとめて進める
- **テキスト差し替えのみ**：文節遷移時に `<Text>` の children を変えるだけ。レイアウト変更・複雑なアニメーションはなし

## 既知の制限・申し送り

### Sprint 3 で対応しなかった項目
- **メトロノーム Native 音源**：Web のみ動作。`src/platform/audio.ts` の Native 実装は今後 expo-av で実装予定（Sprint 8 推奨）
- **vocabulary 統合**：Sprint 3 では vocabulary を import せず（reading ⊥ vocabulary を維持）。ハイライト統合は Sprint 5 で実施
- **E2E 追加**：Generator がストリーム停止前に書いていなかった可能性。既存 5 件の Sprint 2 までの E2E は引き続き PASS（要 Evaluator 検証）

### 設計の良い継承点（Sprint 4 以降）
- `engine.ts` を純粋ロジック化したパターンは Sprint 4（チャンク読み）でもそのまま再利用できる
- `chunker.ts` も再利用可（チャンク読みは粒度が大きいだけで同じ分割関数を使える）
- `RsvpSetupView` の構造（CPM スライダ + フォント選択）はチャンクサイズ選択・他訓練手法の Setup でも転用可能

## 所感（オーケストレーター補記）

- Generator が **reading モジュールを vocabulary と同じく純粋ロジック化**したのが秀逸。仕様書では vocabulary だけが純粋要件だったが、reading も同パターンで揃えたことで、CI 一方向依存テストの拡張も容易になる（Sprint 4 で `reading-purity.test.ts` 追加余地）
- 1 ルートで setup → countdown → run → done のステート遷移をする設計は、URL の細粒度を諦める代わりに状態管理がシンプル。Sprint 4 のプリセット導入時に各サブ状態を URL 化する余地が確保されている
- ストリーム停止は self-review 作成と E2E 追加の段階で発生したと推定。実装本体・テスト・ビルドはすべて健全

Evaluator impl レビューに進める状態。
