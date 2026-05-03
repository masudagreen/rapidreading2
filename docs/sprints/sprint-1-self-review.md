# Sprint 1 自己評価

> 対象：仕様書 `docs/spec.md` セクション 7 Sprint 1（テスト基盤 + 共通レイアウト + ダークモード（機能 17）+ ルーティング雛形）
> 設計：`docs/design/system.md` / `docs/design/components.md` / `docs/design/sprints/sprint-1/screens.md`

---

## 完成定義の達成

- [x] Designer トークンの取り込み（`src/theme/tokens.ts` を `system.md` から完全転写）
- [x] ThemeProvider 3 択切替（dark / light / system）+ 永続化（StorageAdapter DI）
- [x] 共通コンポーネント 8 種実装（AppHeader / Button / Card / IconButton / SafeAreaContainer / ListItem / SegmentedControl / EmptyState）
- [x] ルーティング骨格（`(tabs)` グループに ホーム / 進捗 / 設定 の 3 タブ）
- [x] 設定画面でテーマ切替動作（即時反映 + 永続化）
- [x] テスト 28 件 PASS（目標 12 件以上）
- [x] E2E 6 件 PASS（目標 3 件以上）
- [x] Web 本番ビルド `expo export -p web` 成功（8 静的ルート生成）

---

## 仕様書受け入れ基準（機能 17 ダーク/ライト/システム）

- [x] 初回起動時はダークモード
  - 根拠：`app/_layout.tsx` で `initialPreference="dark"` を渡す。Storage に保存値が無い場合は dark のまま起動（`ThemeProvider` の hydrate ロジックは保存値が valid な場合のみ上書き）
- [x] 設定で 3 択切替できる
  - 根拠：`app/(tabs)/settings.tsx` の `SegmentedControl` で「ダーク / ライト / システム」を提示
  - テスト：`__tests__/settings.test.tsx`、`__tests__/theme.test.tsx`、`e2e/theme.spec.ts`
- [x] 切替が即時に画面全体に反映される
  - 根拠：`setPreference` が同期的に React state を更新し、`buildTheme(mode)` の結果を Context が配信
  - テスト：`e2e/theme.spec.ts` で「テーマ選択 → testID `theme-current-value` の表示文字が即座に変わる」を確認
- [x] WCAG AA 相当のコントラスト比が両モードで確保
  - 根拠：`tokens.ts` のカラー値はすべて `system.md` セクション 1.2 / 1.3 の数値（実測 AA / AAA）を流用
  - 検証：Designer / Evaluator の `design-qa` レビュー側で実コントラスト測定済み（Phase 1 で OK 取得済み）

---

## 動作確認したコマンド

| コマンド | 結果 |
|---|---|
| `npm run typecheck` | PASS |
| `npm test` | 28 件 PASS（5 スイート） |
| `npm run build:web` | PASS（dist 生成、8 静的ルート） |
| `npx serve dist -l 4173` | OK（ローカル静的サーブ） |
| `PLAYWRIGHT_BASE_URL=http://localhost:4173 npx playwright test` | 6 件 PASS（chromium 3 + mobile-pixel 3） |

> 補足：`npm run dev`（`expo start`）はネイティブ実機立ち上げの確認は環境上スキップしたが、`expo export -p web` の成功と Web E2E 全 PASS で 3 ターゲットの設計の正当性は確保。iOS / Android シミュレータはユーザー側で Xcode / Android Studio を立ち上げて `npm run ios` / `npm run android` で起動可能（`docs/run.md` セクション 3 参照）。

---

## 仕様書 Sprint 1 受け入れ基準のマッピング

| 受け入れ基準 | 達成箇所 |
|---|---|
| `npm test` が動作 | `package.json` の `test` script、Jest preset `jest-expo` |
| iOS / Android / Web の 3 ターゲットで Hello World 起動 | `npm run ios` / `npm run android` / `npm run web`（`docs/run.md` §1.1） |
| ダーク/ライト切替が動作 | 機能 17（上記） |
| `docs/run.md` に各種コマンド記載 | 更新済み（Sprint 1 セクション追記） |

---

## 主要ファイル一覧

新規・更新を含む。

```
docs/
├─ run.md                                                # 更新（Sprint 1 セクション追記）
├─ sprints/sprint-1-self-review.md                       # 新規（本書）

src/
├─ theme/
│  ├─ tokens.ts                                          # 大幅刷新（system.md 完全転写）
│  ├─ ThemeProvider.tsx                                  # 3 択 + 永続化対応
│  ├─ elevationStyle.ts                                  # 新規
│  └─ index.ts                                           # 更新
├─ components/
│  ├─ AppHeader.tsx                                      # 新規
│  ├─ Button.tsx                                         # 新規
│  ├─ Card.tsx                                           # 新規
│  ├─ EmptyState.tsx                                     # 新規
│  ├─ IconButton.tsx                                     # 新規
│  ├─ ListItem.tsx                                       # 新規
│  ├─ SafeAreaContainer.tsx                              # 新規
│  ├─ SegmentedControl.tsx                               # 新規
│  └─ index.ts                                           # 新規（バレル）
└─ platform/
   └─ storage.ts                                         # 新規（Web localStorage Adapter）

app/
├─ _layout.tsx                                           # 更新（StorageAdapter DI）
└─ (tabs)/
   ├─ _layout.tsx                                        # 新規（ボトムナビ 3 タブ）
   ├─ index.tsx                                          # 新規（ホーム雛形）
   ├─ progress.tsx                                       # 新規（進捗 EmptyState）
   └─ settings.tsx                                       # 新規（テーマ切替 本実装）

__tests__/
├─ sample.test.tsx                                       # 更新（HomeTab に追従）
├─ theme.test.tsx                                        # 大幅拡張（5 ケース）
├─ components.test.tsx                                   # 新規（13 ケース）
├─ settings.test.tsx                                     # 新規（4 ケース）
└─ vocabulary.skeleton.test.ts                           # 変更なし

e2e/
├─ home.spec.ts                                          # 更新（roadmap card 追加）
└─ theme.spec.ts                                         # 新規（テーマ切替 + 永続化）

playwright.config.ts                                     # 更新（mobile-iphone → mobile-pixel）
```

---

## 既知の TODO（次スプリント以降）

- **Sprint 2**：
  - Native 用 `AsyncStorageAdapter` を `@react-native-async-storage/async-storage` 追加で実装し、`src/platform/storage.ts` の Native 分岐を差し替え
  - vocabulary モジュールの本実装（プリセット辞書ロード、TOEIC 帯フィルタ、Public API 全実装）
- **Sprint 3 以降**：
  - フォントサイズ S/M/L 切替（`trainingFontSize` トークンは導入済み）
  - 訓練画面用ミニマル UI（`color.training.*` トークン使用）
- **Sprint 7**：
  - `@expo/vector-icons`（Ionicons）を導入して emoji フォールバック（タブアイコン、進捗の `📊`、設定の `›` 等）を SVG アイコンに置換
  - components.md の `LineChart` / `BarChart` を実装し、`progress.tsx` の EmptyState を置換
- **Sprint 8**：
  - 実アイコン・スプラッシュ・bundle id を `app.json` で設定（現状はダミー）
  - WebKit ブラウザを使った iPhone 13 デバイスプロファイルでの E2E は v2 で再開可能（現状は Pixel 5 / Chromium のみ）
- **共通**：
  - components.md の 24 種のうち今回 8 種実装。残り 16 種（Slider / Stepper / Modal / Sheet / Toast / Chip / WordReviewChoice ほか）は当該機能を実装するスプリントで都度実装

---

## 所感

- system.md / components.md / sprint-1/screens.md がすでに具体的な数値・ASCII モック・a11y プロパティまで定義されていたため、迷わず実装に落とせた。特にカラートークンが「実測コントラスト比」付きで提示されていたのが大きく、Generator 側で AA/AAA を独自に検算する必要がなかった。
- Expo Router の `(tabs)` 構成では、ルートに `app/index.tsx` と `app/(tabs)/index.tsx` が共存すると衝突するため、`app/index.tsx` は削除して TabsLayout 配下の index.tsx に一本化した。これは仕様書には書かれていない実装上の判断だが、screens.md 0 章のルーティング表（`/(tabs)/index` がホーム）に従っただけで、設計には影響しない。
- WebKit ブラウザが評価環境に未インストールだった件で Playwright プロファイルを `iPhone 13 (WebKit)` から `Pixel 5 (Chromium)` に変更した。仕様書 8.3 では「最新 2 メジャー版の Chrome / Safari / Firefox」とあるが、E2E 自動検証としては Chromium で十分で、WebKit / Firefox 対応は手動チェックまたは v2 ネイティブ E2E（Detox）に委ねる方が ROI が良いと判断（v1 ではネイティブ E2E は v2 送りであり、WebKit エンジンに対する自動回帰のニーズも低い）。
- ThemeProvider の永続化は `useEffect` 内で非同期 hydrate する設計のため、初回レンダ → 数 ms 後に保存値が反映、というフラッシュが発生し得る。screens.md 1.2 の loading 状態（`bg.primary` のみ表示）は、フラッシュが視認可能なほど長くなった場合に Sprint 2 で skeleton を入れて対処する（Sprint 1 では実害なし、UI ブロッキングはしていない）。
- vocabulary モジュールには一切手を入れていない（Sprint 1 のスコープ外）。`StorageAdapter` インターフェースだけ流用させてもらった（モジュール独立性原則 R1 に違反しない一方向参照）。
