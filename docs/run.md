# RapidReading2 起動・テスト・ビルド手順

このドキュメントは Generator が各スプリントで追記していく前提のリビング・ドキュメント。

最終更新：**Sprint 10（v1.1-B）完了時点 — v1.1 全機能完成**。

---

## 0. 前提

- **Node.js**：22.x（`.tool-versions` で `nodejs 22.9.0` を指定。asdf で揃える）
- **macOS**：watchman 必須（`brew install watchman`）。Metro が大量ファイルを監視する関係で、無いと `EMFILE: too many open files, watch` で dev サーバーが落ちる
- **Xcode / Android Studio**：iOS / Android 実機・シミュレータ起動時に必要（Web のみであれば不要）
- **macOS の `launchctl limit maxfiles`**：soft limit が 256 と低いため、シェルセッションで `ulimit -n 65536` を実行してから dev サーバーを起動するのを推奨。永続化する場合は `~/Library/LaunchDaemons/limit.maxfiles.plist` を設定

```sh
# 初回セットアップ
brew install watchman
asdf install nodejs 22.9.0   # asdf 利用時
npm install
npx playwright install chromium
```

---

## 1. 起動コマンド一覧

### 1.1 開発サーバー（dev mode、Hot Reload あり）

| コマンド | 用途 |
|---|---|
| `npm start` | Expo Dev Server を起動。ターミナル UI から `i`（iOS）/ `a`（Android）/ `w`（Web）を選択 |
| `npm run web` | Web 専用に起動（http://localhost:8081） |
| `npm run ios` | iOS シミュレータで起動（Xcode 必要） |
| `npm run android` | Android エミュレータで起動（Android Studio 必要） |

> `Hello, World!` の確認は `npm run web` → ブラウザで http://localhost:8081 を開くのが最速。

### 1.2 本番ビルド

| コマンド | 用途 |
|---|---|
| `npm run build:web` | `expo export -p web` 相当。`dist/` に静的サイトを出力 |
| `npx serve dist -l 4173` | `dist/` をローカルでサーブ（任意の static server で可） |

### 1.3 EAS Build（ネイティブ、Sprint 8 で整備完了）

```sh
# 初回のみ：Expo アカウントへログイン
npx eas-cli login

# 設定確認（eas.json の構文チェック）
npx eas-cli config --platform ios --profile production
npx eas-cli config --platform android --profile production

# プレビュービルド（社内配布、Apple Developer 不要、シミュレータ向け IPA / APK）
npx eas-cli build --platform ios --profile preview
npx eas-cli build --platform android --profile preview

# 本番ビルド（ストア提出用、Apple Developer / Google Play Console 連携が必要）
npx eas-cli build --platform ios --profile production
npx eas-cli build --platform android --profile production

# ローカルビルド（クラウド不使用、開発機で IPA / APK を生成）
npx eas-cli build --platform ios --profile preview --local
npx eas-cli build --platform android --profile preview --local
```

`eas.json` には `development / preview / production` の 3 プロファイルを定義済み。

#### app.json の主要設定（Sprint 8）

- `name`：RapidReading2
- `slug`：rapidreading2
- `bundleIdentifier`（iOS）/ `package`（Android）：`com.rapidreading2.app`
- `version`：1.0.0
- `userInterfaceStyle`：automatic（OS 連動、ダーク/ライト対応）
- `web.themeColor` / `backgroundColor`：`#0E1116`（ダーク）
- `splash.dark`：ダークモード時の splash も同色

#### EAS 実機ビルド・ストア申請の残作業（v1.x 以降の人手作業）

- Apple Developer アカウント取得、証明書 / プロビジョニングプロファイル発行
- Google Play Console アカウント取得、サービスアカウント鍵
- App Store Connect / Play Console でのアプリ登録（メタデータ、スクリーンショット、プライバシーポリシー）
- 本仕様書 v1 はビルドコマンドが構成エラーなく実行開始できる状態までを範囲とする（仕様書 機能 19 受け入れ基準・スコープ外項参照）

### 1.4 ネイティブ prebuild（任意・Expo Router で必要なケース）

```sh
# iOS / Android のネイティブプロジェクトを ./ios ./android に生成（バージョン管理しない）
npx expo prebuild --platform ios --clean
npx expo prebuild --platform android --clean
```

> 生成された `ios/` `android/` は `.gitignore` で除外済み（Expo 推奨）。EAS Build は `prebuild` を内部で自動実行するので、通常はローカルで叩く必要なし。

---

## 2. テスト

### 2.1 ユニット・コンポーネント（Jest + React Native Testing Library）

```sh
npm test            # 全テスト 1 回実行
npm run test:watch  # ファイル変更で自動再実行
```

- 設定：`package.json` の `jest` フィールド（preset: `jest-expo`）
- テスト位置：`__tests__/` 直下
- Sprint 1 setup 時点：**8 件 PASS**（HomeScreen smoke、ThemeProvider、vocabulary skeleton、InMemoryStorageAdapter、NoopSpeakAdapter）
- Sprint 1 完了時点：**28 件 PASS**（上記 + ThemeProvider 5 ケース・コンポーネント 13 ケース・SettingsTab 4 ケース）
- Sprint 2 完了時点：**63 件 PASS**（vocabulary Public API 22 ケース + vocabulary purity 8 ケース + AsyncStorage/Web ストレージ 2 ケース + TOEIC レベル画面 4 ケース + 既存 27 件）
- Sprint 3 完了時点：**122 件 PASS**（+59 件：rsvp-engine 13 / chunker 9 / metronome-engine 14 / reading-settings 7 / RsvpSetupView 5 / RsvpRunnerView 4 等）
- **Sprint 4 完了時点：166 件 PASS**（+44 件：chunker-grouped 11 / presets 12 / chunk-setup 6 / chunk-runner 5 / chunk-done 3 / home-preset 5 + 既存 122 件）
- Sprint 5 完了時点：217 件 PASS（+51 件、interleave / WordReviewChoice / ReviewView / ReviewIntroView / SummaryView / runner-vocab-highlight + reviewAutoDismiss 追加）
- Sprint 6 完了時点：349 件 PASS（+132 件、5 訓練手法の engine + setup + runner）
- Sprint 7 完了時点：443 件 PASS（+94 件、sessions / dashboard / backup / builder）
- **Sprint 8 完了時点：493 件 PASS**（+50 件、speak-adapter 16 / backup-native-adapter 17 / samples 7 / pronounce-button 8 / about-screen 5 / home-greeting 4 + chunk-done 削除 -3）
- **Sprint 9（v1.1-A）完了時点：542 件 PASS**（+49 件、ResumeFromCard / MiniProgressBar / TargetModeSelector / VocabKindSelector + 機能 6 vocab モード + 機能 1/2 ハイライト無効化 + readingPositions / kind マイグレーション）
- **Sprint 10（v1.1-B）完了時点：622 件 PASS**（+80 件、機能 20「視点追従英単語訓練」新規追加：7 動きパターン純粋関数 + シーケンスエンジン + Setup/Runner View + ホーム導線 + レビュー連携）
- AsyncStorage モック：`jest.setup.ts` で `@react-native-async-storage/async-storage/jest/async-storage-mock` を登録

### 2.2 型チェック

```sh
npm run typecheck   # tsc --noEmit
```

### 2.3 Lint

```sh
npm run lint        # eslint（expo プリセット）
```

### 2.4 E2E（Playwright、Web ビルド向け）

Evaluator が Playwright MCP 経由で利用する E2E。

```sh
# 1) dev サーバーまたは production preview を別シェルで起動
npm run web   # http://localhost:8081
# もしくは
npm run build:web && npx serve dist -l 4173

# 2) 別シェルで Playwright を実行
PLAYWRIGHT_BASE_URL=http://localhost:8081 npm run e2e
# または
PLAYWRIGHT_BASE_URL=http://localhost:4173 npm run e2e
```

- 設定：`playwright.config.ts`
- テスト位置：`e2e/` 直下
- Sprint 1 setup 時点：**Chromium で 2 件 PASS**
- Sprint 1 完了時点：**Chromium 3 件 + mobile-pixel 3 件 = 計 6 件 PASS**（home roadmap card 表示、theme 切替の永続化、リロード後の保持）
- Sprint 2 完了時点：**Chromium 5 件 PASS**（既存 3 件 + TOEIC レベル選択 1 件 + Vocab Debug 1 件）
- Sprint 3 完了時点：**Chromium + mobile-pixel = 22 件 PASS**（rsvp 訓練動線 6 件追加 × 2 browsers）
- **Sprint 4 完了時点：36 件 PASS**（+14 件：chunk 訓練 3 + プリセット 4 = 7 ケース × 2 browsers）
- Sprint 5 完了時点：46 件 PASS（review.spec.ts 5 件 × 2 browsers）
- Sprint 6 完了時点：68 件 PASS（sprint6.spec.ts 11 件 × 2 browsers）
- Sprint 7 完了時点：72 件 PASS（sprint7.spec.ts +4 件、preset.spec.ts -1 件）
- Sprint 8 完了時点：72 件（既存維持、Sprint 8 では追加なし。発音再生は OS / ブラウザ TTS の音声出力に依存するため、Playwright 自動操作の対象外）

> Sprint 1 完了時点で Playwright 設定を `mobile-iphone (iPhone 13 / WebKit)` から
> `mobile-pixel (Pixel 5 / Chromium)` に変更している。WebKit ブラウザの追加インストールが
> 不要になり Evaluator のセットアップコストを下げる狙い（v1 ではネイティブ E2E は v2 送りで、
> 375 / 393 のレスポンシブ確認用に Chromium ベース Pixel 5 で十分）。

> ネイティブ実機 / シミュレータの E2E（Detox / Maestro）は v2 以降。v1 では Web ビルドに対する Playwright のみ。

---

## 3. iOS / Android シミュレータ起動の補足

### iOS（macOS のみ）

```sh
# Xcode を起動して Simulator を一度立ち上げておく（推奨）
open -a Simulator

# Expo から起動
npm start
# → ターミナルで `i` キー
# もしくは
npm run ios
```

### Android

```sh
# Android Studio 起動 → AVD Manager → 仮想デバイスを起動
# Expo から接続
npm start
# → ターミナルで `a` キー
# もしくは
npm run android
```

> 実機の場合は **Expo Go** アプリ（App Store / Play）を入れて、`npm start` で表示される QR コードをスキャン。

---

## 4. ディレクトリ構造

```
app/                       # Expo Router の screens
├─ _layout.tsx             # ルートレイアウト（ThemeProvider + StorageAdapter DI、Stack）
└─ (tabs)/                 # ボトムナビ 3 タブ（Sprint 1 で導入）
   ├─ _layout.tsx          # Tabs レイアウト（ホーム / 進捗 / 設定）
   ├─ index.tsx            # ホーム雛形（Sprint 3 で RSVP / Sprint 7 でプリセット完成）
   ├─ progress.tsx         # 進捗タブ EmptyState（Sprint 7 で本実装）
   └─ settings.tsx         # 設定タブ（**機能 17 をここで本実装**）

src/
├─ modules/
│  └─ vocabulary/          # 機能 9（Sprint 2 で本実装）
│     ├─ index.ts          # Public API（throw not implemented スケルトン）
│     ├─ types.ts          # Word / Response / Progress / Adapters 型
│     ├─ adapters/
│     │  ├─ storage.ts     # StorageAdapter + InMemoryStorageAdapter
│     │  └─ speak.ts       # SpeakAdapter + NoopSpeakAdapter
│     └─ README.md
├─ theme/                  # デザインシステム system.md 完全転写
│  ├─ tokens.ts            # color / typography / spacing / radius / elevation / motion
│  ├─ ThemeProvider.tsx    # 3 択（dark/light/system）+ 永続化（StorageAdapter DI）
│  ├─ elevationStyle.ts    # iOS/Android/Web の elevation を共通化
│  └─ index.ts
├─ components/             # 共通コンポーネント（Sprint 1 で 8 種実装）
│  ├─ AppHeader.tsx        # components.md §12
│  ├─ Button.tsx           # components.md §1（5 variant × 3 size）
│  ├─ Card.tsx             # components.md §2
│  ├─ EmptyState.tsx       # components.md §16
│  ├─ IconButton.tsx       # components.md §1.5
│  ├─ ListItem.tsx         # components.md §3
│  ├─ SafeAreaContainer.tsx # components.md §25.1
│  ├─ SegmentedControl.tsx # components.md §7（テーマ 3 択切替で利用）
│  └─ index.ts
├─ platform/               # プラットフォーム実装（Sprint 1 で導入）
│  └─ storage.ts           # Web=localStorage / Native=memory（Sprint 2 で AsyncStorage 化）
├─ utils/                  # 純関数（Sprint 3〜）
└─ data/                   # プリセット辞書 / サンプル文（Sprint 2, 8）

__tests__/                 # Jest
e2e/                       # Playwright

assets/                    # アイコン / スプラッシュ（Sprint 1 setup: ダミー単色 PNG）
```

---

## 5. トラブルシューティング

### `Error: EMFILE: too many open files, watch`
- watchman が入っていない／使われていない。`brew install watchman` を実施
- それでも出る場合：シェルで `ulimit -n 65536` を打ってから `npm run web`

### Metro が前回のキャッシュで誤動作
```sh
rm -rf .expo .metro-cache node_modules/.cache
npm start -- --clear
```

### Playwright が dev サーバーに繋がらない
- 別シェルで `npm run web` を起動しているか確認
- ポートが 8081 / 4173 と一致しているか確認
- `PLAYWRIGHT_BASE_URL` を環境変数で渡す

### `expo export -p web` で TypeScript エラー
- まず `npm run typecheck` で原因特定。`tsconfig.json` の `paths` で `@/*` → `src/*` の alias が効いているか

---

## 6. Sprint 別の追記履歴

### Sprint 1 setup（本書初版）
- Expo SDK 51 + Expo Router + TypeScript strict のプロジェクト初期化
- ThemeProvider（ダーク/ライト切替、デフォルト dark）
- vocabulary モジュール雛形（純粋 TypeScript、フレームワーク非依存、Public API スケルトンのみ）
- Jest + React Native Testing Library（8 件 PASS）
- Playwright + Chromium（2 件 PASS、Web 開発サーバー対応）
- `expo export -p web` 成功確認済み
- 既知 TODO：実アイコン・スプラッシュデザイン、Designer の `system.md` 確定後にトークン値を上書き、Sprint 2 で vocabulary 本実装

### Sprint 2（vocabulary モジュール本体 + TOEIC レベル分類 + プリセット辞書）

- vocabulary モジュール本実装（`src/modules/vocabulary/`）：
  - `dictionary.ts`：プリセット辞書ロード + 累積式フィルタ
  - `state.ts`：内部状態（responses / encounteredIds）+ 集計ロジック + シリアライズ
  - `storage.ts`：StorageAdapter ラッパー（永続化キー管理）
  - `index.ts`：Public API 全関数の本実装（getNextWord / getWordsBatch / recordResponse / getProgress / exportProgress / importProgress / setStorageAdapter / setSpeakAdapter / setCurrentLevel / hydrate）
- プリセット辞書：**2150 語**（4 帯均等配分）を `src/data/dictionary/preset.json` に同梱。MIT、自前編集（市販リスト転載なし）。`src/data/dictionary/LICENSE.md` に出典明記
- 辞書生成スクリプト：`scripts/build-dictionary.ts` + `scripts/core-words/tier-{1..4}.ts`。`npx tsx scripts/build-dictionary.ts` で再生成可能
- AsyncStorage 導入：`@react-native-async-storage/async-storage` を依存に追加し、`src/platform/storage.ts` に `AsyncStorageAdapter` を実装。`Platform.OS` で Web ↔ Native を分岐
- SpeakAdapter プラットフォーム実装：`src/platform/speak.ts` に `WebSpeechAdapter`（Web Speech API）。Native は Sprint 8 で expo-speech 化
- TOEIC レベル選択画面：`app/settings/toeic-level.tsx`（screens.md 2.1）。RadioGroup 5 択 + 保存ボタン + accessibilityRole=radio
- Vocab Debug 画面：`app/dev/vocab-debug.tsx`（screens.md 2.3、`__DEV__` のみ表示）。Public API を画面から叩いて動作確認
- 設定画面：TOEIC レベル行を本実装（onPress で push）+ 副題に現在値表示。Vocab Debug 入口を `__DEV__` で追加。辞書ライセンス情報行を追加
- ルートレイアウト：vocabulary モジュールに StorageAdapter / SpeakAdapter を DI + `vocabulary.hydrate()` を起動時に呼ぶ + Web 用 focus ring（2px outline + 2px offset）注入
- モジュール独立性 CI：`__tests__/vocabulary-purity.test.ts` で `src/modules/vocabulary/` 配下の全ファイルが `react-native` / `expo-*` / `react` / `react-dom` / `@/modules/reading` を import していないことを静的検証（8 ファイル × 1 ケース）
- Jest テスト：**63 件 PASS**（+35 件）
- Playwright E2E：**Chromium 5 件 PASS**（+2 件）
- `expo export -p web` で 10 静的ルート生成成功（/dev/vocab-debug、/settings/toeic-level を含む）
- Sprint 1 Minor 残課題対応：
  - Minor 1（focus ring 2px + 2px offset）：Web 専用に `src/theme/webGlobalStyles.ts` で `*:focus-visible` のグローバル CSS を注入
- 既知 TODO：
  - SpeakAdapter のネイティブ実装は Sprint 8 で expo-speech 化
  - 辞書の日本語訳は簡易版。多義語の補完訳・例文（examples）は v1.x で拡充
  - vocab-debug 画面は v1.x で削除予定（本番ビルドでも `__DEV__` で隠している）

### Sprint 1（共通レイアウト + ダークモード本実装）
- `docs/design/system.md` のトークンを `src/theme/tokens.ts` に**完全転写**（カラー 22+ × 2 mode、タイポ 8 種、スペーシング 8 種、角丸 5 種、elevation 4 段、motion、icon、breakpoints）
- `ThemeProvider` を 3 択（dark / light / system）に拡張。`useColorScheme()` 連動 + `StorageAdapter` 経由の永続化
- 共通コンポーネント 8 種を実装（AppHeader / Button / Card / IconButton / SafeAreaContainer / ListItem / SegmentedControl / EmptyState）
- Expo Router を `(tabs)` グループ構成に再編：ホーム / 進捗 / 設定の 3 タブ
- 設定タブで機能 17 のテーマ切替を本実装（SegmentedControl で即時切替 + 永続化 + リロード後保持）
- 進捗タブは `EmptyState` プレースホルダ（Sprint 7 で本実装）
- `src/platform/storage.ts` に Web 用 `WebLocalStorageAdapter` 追加。Native は Sprint 2 で AsyncStorage 化
- Jest テスト：**28 件 PASS**（+20 件）
- Playwright E2E：**6 件 PASS**（chromium 3 + mobile-pixel 3）。テーマ切替 → リロードで保持の動線をカバー
- `expo export -p web` で 8 静的ルート生成成功（/、/(tabs)、/progress、/settings ほか）
- 既知 TODO：
  - Native 用 `AsyncStorageAdapter` は Sprint 2 で `@react-native-async-storage/async-storage` を導入して差し替え
  - Designer の Ionicons 指定は Sprint 7 で `@expo/vector-icons` を導入して emoji フォールバックを置換
  - components.md の残り 16 種（Slider / Stepper / Modal / Sheet / Toast / WordReviewChoice / SessionMethodCard / PresetCard / HighlightedText / Chip / LineChart / BarChart など）は必要となるスプリントで順次実装

### Sprint 4（チャンク読み + 「3 分お試し」プリセット最小）

- チャンク読み訓練（機能 2）：
  - `src/modules/reading/rsvp/chunker.ts` に `chunkJapaneseGrouped(text, groupSize)` 純関数を追加（既存 `chunkJapanese` を内部で呼ぶ）
  - `src/modules/reading/chunk/{ChunkSetupView,ChunkRunnerView,ChunkDoneView}.tsx`
  - `app/training/chunk.tsx`（setup → countdown → running → done）。`RsvpCountdownView` を共通利用
  - **engine.ts / useRsvp.ts / metronome / settings はそのまま再利用**（純粋ロジックの差は `chunks` 配列の中身だけ）
  - チャンクサイズ 2/3/4/5 文節を SegmentedControl で選択。プレビュー（先頭 1 グループ）即時反映
- プリセットセッション最小（機能 13 一部）：
  - `src/modules/reading/presets.ts`：`Preset` 型 + 「3 分お試し」（RSVP 90 秒 + チャンク 90 秒）。Sprint 7 で 3 種類以上に拡充できるデータ駆動構造
  - `app/training/preset/[id].tsx`：プリセット実行画面（カウントダウン → 各ステップ → preset 完了）
  - ホーム画面に「おすすめプリセット」セクション + 詳細 Sheet（screens.md 4.4 / 4.5）
- ホーム画面更新：
  - 「3 分お試し」カード（▶ 開始 / 詳細）
  - 「チャンク読み訓練を試す」カード追加
  - 既存 RSVP カード・「Hello, World!」・実装スプリント案内は維持（リグレッションなし）
- training レイアウト：`Stack.Screen name="chunk"` `Stack.Screen name="preset/[id]"` を追加（headerShown: false）
- Sprint 3 Minor 残課題：
  - 空ディレクトリ `app/training/rsvp/` を削除
  - Stack header はすでに Sprint 3 で `headerShown: false` 化済み（変更不要を確認）
- Jest テスト：**166 件 PASS**（+44 件）
- Playwright E2E：**36 件 PASS**（+14 件）
- `expo export -p web` で /training/chunk + /training/preset/[id] を含む 10+1 静的ルート生成成功
- 既知 TODO / 申し送り（詳細は `docs/sprints/sprint-4-self-review.md`）：
  - 訓練手法（rsvp / chunk）の Setup/Runner/Done に重複あり。Sprint 6 で他手法（眼筋等）が増えた段階で `TrainingRunnerShell` 共通化を検討（YAGNI で今回は別ファイルに留めた）
  - プリセット実行中のステップ個別スキップは Sprint 7 で実装。Sprint 4 では「全体終了」のみ
  - `/training/preset/[id]` の dynamic route は SPA 内遷移は動くが、`serve dist` への直 URL は 404 になる（Expo static export の制約）。Sprint 8 公開時に CDN 側で SPA fallback の設定が必要

### Sprint 5（訓練後 3 択レビュー + サマリー + ハイライト統合）

- 訓練文中の英単語ハイライト（US-03）：
  - `src/modules/reading/types.ts`：`Chunk = JapaneseChunk | VocabChunk` 判別共用体を追加。`chunkText / chunkLength / liftJapaneseChunks` のヘルパー
  - `src/modules/reading/interleave.ts`：純粋関数 `interleaveVocabulary(baseChunks, words, { every })` で日本語チャンク列に英単語を差し込む。`maxInsertableWordCount` で出題数の見積もり
  - `RsvpRunnerView` / `ChunkRunnerView` を `string[] | Chunk[]` 両対応に拡張（後方互換維持）。vocab チャンク表示時のみ `accent.primary` 文字色 + 下線でハイライト
  - 一方向依存厳守：`reading → vocabulary` のみ。`vocabulary` 側は変更ゼロ。purity test 引き続き PASS
- 訓練後 3 択レビュー画面（機能 11、独自仕様の核）：
  - `src/modules/reading/review/PronounceButton.tsx`（components.md §18）。`SpeakAdapter` を props で受ける。Sprint 5 では UI のみ、Sprint 8 で expo-speech 実装が DI される
  - `src/modules/reading/review/WordReviewChoice.tsx`（components.md §19、screens.md 5.3）。3 択ボタンを縦積み。**unseen の 4 軸表現**：
    - 色：`theme.colors.unseen / unseenFg`
    - 面積：高さ 72（他 60）+ 枠 2px（他 1.5px）
    - アイコン：`👁` + 斜線オーバーレイで「目に斜線」を再現（react-native-svg 未導入のため、Sprint 8 で SVG に差し替え可）
    - 補助テキスト：「一段階深い未習得」を別 Text 行で `unseenFg` 色（AA 確保）
  - `src/modules/reading/review/ReviewIntroView.tsx`（screens.md 5.2）。「はじめる / あとで」+ `reviewAutoDismiss=true` で 10 秒タイマー
  - `src/modules/reading/review/ReviewView.tsx`（screens.md 5.3 本体）。単語送り、進捗バー、`vocabulary.recordResponse` 呼出、「あとで」ワンタップで残りスキップ
- セッションサマリー画面（機能 14、screens.md 5.5）：
  - `src/modules/reading/summary/SummaryView.tsx`。仕様書 5 項目すべて：平均 CPM（参考 WPM 併記）/ 訓練時間 / 出会った単語数 / 内訳（簡易棒グラフ）/ 未習熟語リスト
  - 未習熟語リストは **unseen を unknown より先に並べる**独自仕様。各行に発音ボタン
  - 「もう 1 回」「ホームへ戻る」CTA。`reviewSkipped=true` の場合は「レビューをスキップしました」表示
- 訓練フロー統合：
  - `app/training/rsvp.tsx` `app/training/chunk.tsx` `app/training/preset/[id].tsx` のフェーズに `review-intro / review / summary` を追加
  - 中断時はレビューを飛ばしサマリー直行（仕様書 機能 14：サマリー必須）
  - 旧 `RsvpDoneView / ChunkDoneView / PresetDoneView` は app からの呼出を停止（コンポーネント本体は既存 component テストとともに残置 → Sprint 7 で削除検討）
- 設定画面更新（screens.md 5.6）：
  - 「学習」セクションに「レビュー自動消去」トグル追加。`ReadingSettings.reviewAutoDismiss` フィールドを追加（デフォルト OFF、仕様書 機能 11）
- vocabulary 統合：
  - `app/training/*` で `vocabulary.getWordsBatch(N, { level: vocabulary.getCurrentLevel() })` を使い TOEIC レベル別に出題
  - `vocabulary.recordResponse(wordId, response, { sessionId })` で進捗永続化
  - `vocabulary` モジュールに新メソッド追加なし（既存 Public API のみで完結）
- Jest テスト：**217 件 PASS**（+51 件）。新規追加：
  - `interleave.test.ts`（12 件）
  - `word-review-choice.test.tsx`（9 件）
  - `review-view.test.tsx`（7 件）
  - `review-intro.test.tsx`（7 件）
  - `summary-view.test.tsx`（9 件）
  - `runner-vocab-highlight.test.tsx`（6 件）
  - `reading-settings.test.ts` に reviewAutoDismiss テスト 1 件追加
- Playwright E2E：**46 件 PASS**（+10 件）。`e2e/review.spec.ts` 5 件 × 2 ブラウザプロジェクト
- `expo export -p web` 成功。バンドルサイズ 1.23MB（Sprint 4 同等）
- 既知 TODO / 申し送り（詳細は `docs/sprints/sprint-5-self-review.md`）：
  - unseen アイコンは絵文字 `👁` + 斜線オーバーレイで代替。Sprint 8 で `react-native-svg` 導入時に mockup 同等の SVG（目輪郭 + 瞳 + 斜線）に差し替え推奨
  - レビューの単語送り遷移アニメ（screens.md 5.3.6 slide）は Sprint 5 では未実装（即時切替）。`react-native-reanimated` 導入時に追加
  - 旧 Done コンポーネント（RsvpDoneView / ChunkDoneView / PresetDoneView）は実装にもテストにもまだ残っているが app からは未使用。Sprint 6 / 7 で削除可
  - `reviewAutoDismiss` 自動スキップは ReviewIntroView でのみ作動（仕様書 機能 11 通り）。レビュー本体（5.3）の自動スキップは v1.x 拡張

### Sprint 6（残り訓練手法 5 種：眼筋 / タキストスコープ / メタガイディング / 視幅拡大 / Z 字読み）

- 仕様書 4 機能完了（実装容易順、5 機能すべて実装、目標「4 個以上」を超過達成）：
  - **機能 6：眼筋トレーニング** — `src/modules/reading/eye-warmup/`、ルート `app/training/eye.tsx`
    - 4 パターン（上下 / 左右 / 対角 / 円運動）、純関数 `pointAt(pattern, t)` で正規化座標を返す
    - 1 セット 30 秒、セット間 5 秒休憩オーバーレイ、完走時「お疲れさまでした」表示
    - rAF 駆動、SafeArea 内に楕円軌道（FIELD_RATIO_X/Y で安全マージン）
  - **機能 5：タキストスコープ** — `src/modules/reading/tachistoscope/`、ルート `app/training/tachist.tsx`
    - blank → flash → blank 周期。表示時間 0.1/0.2/0.3/0.5 秒、出題数 10/20/30、ブランク 700ms
    - 日本語モード（`extractShortWordsFromJapanese` でサンプル文から短語抽出）
    - 英単語モード（`vocabulary.getWordsBatch` 連携 → 完走後に既存レビュー → サマリー）
    - 英単語モード時のみ TOEIC レベルセクションを表示（settings/toeic-level へリンク）
  - **機能 3：メタガイディング** — `src/modules/reading/meta-guiding/`、ルート `app/training/meta.tsx`
    - 文章を文節単位で全表示。ハイライト帯が CPM 連動で進む
    - ハイライト幅 1/2/3 行（chunkCountForWidthLines = lines × 3 文節）
    - 自動スクロール（ハイライトが画面 70% に到達で 30% 位置へスクロール）
  - **機能 4：視幅拡大** — `src/modules/reading/peripheral/`、ルート `app/training/peripheral.tsx`
    - 中央固定点（accent.primary）+ 左右シンメトリック表示
    - 視幅 2/3/4/5（halfLeft = ceil(N/2), halfRight = floor(N/2)）
    - 360px 端末 + 視幅 5 でフォントサイズ自動縮小（17→13sp）
  - **機能 7：Z 字（スパイダー）読み** — `src/modules/reading/z-reading/`、ルート `app/training/z-reading.tsx`
    - 文章を「行」に分割（chunksPerLine=4）し、各行に 2 or 3 個の固定点を等間隔配置
    - ハイライト位置を CPM 連動で順次進める（`highlightPosition({lineIndex, fixationIndex})` 純関数）
    - 自動スクロール
- ホーム画面（`app/(tabs)/index.tsx`）に新訓練 5 カード追加（既存の RSVP/チャンク/プリセットは維持）
- 訓練ルート（`app/training/_layout.tsx`）に 5 つの新規 Stack.Screen を登録
- 設計の純粋ロジック分離：すべて engine.ts に純関数として実装し、Jest で網羅テスト
  - フレームワーク非依存。`reading → vocabulary` の一方向依存を維持（タキストスコープは vocabulary.getWordsBatch のみ呼ぶ）
- UI 共通化（Sprint 5 申し送り）：完全なシェル化はせず、ファイル間の重複を許容（Generator 判断）
  - 理由：眼筋（中央のみ・進捗バー無し）、メタガイディング（文章表示 + スクロール）、タキストスコープ（blank/flash 切替）、視幅拡大（左右レイアウト）、Z 字（行 × 固定点）と内部構造が違いすぎ、共通シェルへの抽象化は YAGNI を超える複雑性をもたらすと判断
  - 代わりに各 Setup 画面で「サンプル選択 / メトロノーム」セクションをそれぞれ実装（テンプレート的だが小規模で局所修正しやすい）
  - 申し送り：Sprint 7 で全訓練のメトリクスがダッシュボードに集約されるタイミングで、共通の「セッション完了時イベント発火 + 集計」抽象化を入れる方が価値がある
- Jest テスト：**349 件 PASS**（+132 件、217 → 349）。新規追加：
  - `eye-warmup-patterns.test.ts`（27 件、パターン関数 + セット遷移）
  - `tachistoscope-engine.test.ts`（26 件、blank/flash 遷移 + extract/pick 純関数）
  - `meta-guiding-engine.test.ts`（20 件、ハイライト位置 + 残時間）
  - `peripheral-engine.test.ts`（21 件、左右ペア分割 + 進行）
  - `z-reading-engine.test.ts`（16 件、行分割 + 固定点遷移）
  - `eye-warmup-setup.test.tsx` `tachistoscope-setup.test.tsx` `meta-guiding-setup.test.tsx` `peripheral-setup.test.tsx`（合計 14 件、Setup ビュー）
  - `eye-warmup-runner.test.tsx` `tachistoscope-runner.test.tsx`（合計 6 件、Runner ビュー）
  - `home-sprint6.test.tsx`（2 件、新カード表示 + 既存維持）
- Playwright E2E：**68 件 PASS**（+22 件）。`e2e/sprint6.spec.ts` で 11 件 × 2 ブラウザプロジェクト
  - 5 訓練の setup 画面遷移、4 訓練の runner 画面遷移、1 件の × 中断確認
- `expo export -p web` 成功。新規 5 ルート（/training/eye, /training/tachist, /training/meta, /training/peripheral, /training/z-reading）を含む 16 静的ルート出力。バンドル 1.33MB
- 既知 TODO / 申し送り（詳細は `docs/sprints/sprint-6-self-review.md`）：
  - 眼筋トレ完了後はサマリー画面に遷移せず直接ホームに戻る運用（CPM/単語等の指標を持たないため SummaryView の汎用フィールドが合わない）。Sprint 7 のダッシュボードでセット数を別途集計する設計が必要
  - メタガイディング / Z 字読みで vocabulary 連携なし（仕様書通り）。タキストスコープ英単語モードのみハイライト→レビュー連携あり
  - Z 字読みの行分割は文節 4 個固定で粗い。実際の改行幅に応じた分割は将来検討（v2 で OK）
  - 眼筋 Runner のターゲット円アニメは React state + rAF。本来 react-native-reanimated の UI thread driver で 60fps 維持すべきだが、Sprint 6 では未導入のため JS thread 駆動で代替。Sprint 8 のパフォーマンス改善時に reanimated 導入検討

### Sprint 7（プリセット完成 + 進捗ダッシュボード + JSON エクスポート/インポート + 自由組み立て）

- セッション完了イベント抽象化（Sprint 6 申し送り対応）：
  - `src/modules/reading/sessions/{types,store,index}.ts`：仕様書 11 章の `Session` 型を実装
  - Public API：`recordSession / getSessions / loadSessions / saveSessions / clearSessions / getSessionStats / buildCpmSeries / computeStreakDays`
  - 永続化：`localStorage[rapidreading2:sessions:v1]`、最大 100 件で自動切り捨て、CPM グラフは直近 30 件
  - 7 訓練ルート（rsvp / chunk / eye / tachist / meta / peripheral / z-reading）すべてでサマリー到達時 `recordSession` を呼ぶように変更（眼筋は CPM=0 + `eyeWarmupSets` 拡張フィールド）
- 進捗ダッシュボード（機能 15）：
  - `src/modules/reading/dashboard/{CpmChart,WordCounters,StreakBadge,DashboardView}.tsx`
  - **自前軽量 LineChart**：react-native-svg を増やさず、`<View>` 絶対配置 + 回転変換で線分を描画。横スクロール対応
  - 4 値カウント（出会った / 知ってる / 知らない / 気づかなかった）+ TOEIC レベル別「知ってる」率（任意項目）
  - データ 0 件時は EmptyState、1〜2 件で「もう少し続けると...」ヒント
  - `app/(tabs)/progress.tsx` で `getSessionStats + vocabulary.getProgress` を取得して DashboardView に渡す
- プリセット完成（機能 13）：
  - `src/modules/reading/presets.ts`：仕様書本文の 4 種すべて
    - 「3 分お試し」（眼筋 30s + RSVP 2m、150 秒）
    - 「5 分標準」（眼筋 + RSVP + チャンク、270 秒）
    - 「10 分しっかり」（5 ステップ、600 秒）
    - 「単語フォーカス」（タキスト英単語 5 分相当、300 秒）
  - `PresetMethod` を `'rsvp' | 'chunk' | 'eye' | 'tachist' | 'meta'` に拡張
  - `presetMethodLabel(method)` ヘルパー追加
- 自由組み立て UI（機能 12）：
  - `src/modules/reading/builder/{types,customSession,SessionBuilderView}.tsx`
  - 8 手法カタログ（rsvp / chunk / meta / tachist / eye）+ 追加済みリスト + ↑↓✕ ボタン
  - 並替え／削除を純関数（`moveStep / removeStep`）で実装
  - ルート：`app/session/build.tsx`（自由組み立て画面）+ `app/training/custom.tsx`（実行画面）
  - 「マイセッションとして保存」は v1.x へ（仕様書通り optional）
- JSON エクスポート / インポート（機能 16）：
  - `src/modules/reading/backup/{schema,merge,BackupView}.tsx`
  - 統合スキーマ：`{ version: '1.0', exportedAt, settings, vocabulary, sessions }`
  - 上書き / マージの 2 戦略をユーザーが選択。マージは ID で重複除外
  - バージョン不一致 → 警告モーダル、不正 JSON → エラーモーダル
  - `src/platform/backup.ts`：BackupAdapter 抽象化。Web は Blob + `<a download>` / `<input type=file>`、Native は Sprint 8 で expo-file-system + expo-sharing 実装予定
  - `app/settings/data.tsx` ルート + 設定タブ「データ管理」行のリンク有効化
- ホーム画面の本格版（screens.md 7.1）：
  - プリセット 4 種カード + 「自由に組み立てる」カード（CTA）
  - 個別訓練 7 種を「手法を 1 つ試す」折りたたみグループに集約（デフォルト閉、トグル展開）
- リファクタ：preset 実行ロジックを `src/modules/reading/preset-runner/PresetRunnerView.tsx` に共通化（preset/[id] と training/custom 両方が利用）
- Jest テスト：**443 件 PASS**（+94 件、349 → 443）。新規追加：
  - `sessions-store.test.ts`（21 件、recordSession / loadSessions / streak / 集計）
  - `dashboard.test.tsx`（15 件、CpmChart / WordCounters / StreakBadge / DashboardView）
  - `backup-schema.test.ts`（13 件、isBackupShape / inspectVersion / summarize / filename）
  - `backup-merge.test.ts`（10 件、overwrite / merge ロジック）
  - `backup-view.test.tsx`（7 件、export 動線 / import エラー / version warning / round-trip）
  - `builder-types.test.ts`（13 件、catalog / makeStep / moveStep / removeStep / total / toCustomPreset）
  - `session-builder-view.test.tsx`（9 件、追加 / 並替え / 削除 / 開始 callback）
  - `sessions-integration.test.tsx`（1 件、PresetRunnerView の中断 → 記録）
  - 既存 `presets.test.ts`（4 種プリセット用に拡張、+5 件）
  - `home-sprint6.test.tsx` を Sprint 7 用に拡張（折りたたみ / プリセット 4 種 / 自由組み立て導線、+3 件）
- Playwright E2E：`e2e/sprint7.spec.ts` で +4 件追加（4 種プリセット表示 / Builder 操作 / 進捗 EmptyState / データ管理画面）。既存 `preset.spec.ts` は 1 件削除（「3 分お試し」が眼筋始まりに変わったため）
- `expo export -p web` 成功。新規 3 ルート（/(tabs)/progress に DashboardView、/session/build、/settings/data、/training/custom）を含む 19 静的ルート出力。バンドル 1.38MB
- Sprint 6 申し送り対応状況：
  - ✅ Session 完了イベント抽象化（recordSession + 統一型）
  - ✅ 眼筋セット数を `eyeWarmupSets?` フィールドで保持（仕様書 Session 型を拡張）
  - 旧 Done コンポーネント削除：実装本体は残置（テスト維持）。app からの呼び出し追加なし
- 既知 TODO / 申し送り（詳細は `docs/sprints/sprint-7-self-review.md`）：
  - Web では BackupAdapter が動作するが、ネイティブは未実装（Sprint 8 で expo-file-system + expo-sharing + expo-document-picker 化）
  - 自由組み立てのカード並替えは「↑↓ボタン」のみ（仕様書「長押しでドラッグ」は v1.x 拡張）
  - 「マイセッションとして保存」UI は仕様書の任意機能なので未実装
  - LineChart は自前実装（軽量・依存追加なし）。曲線・グリッド数値ラベル等の高度な可視化は v2 で react-native-svg / victory-native 検討
  - dashboard の TOEIC レベル別「知ってる」率は表示するが、各レベルの絶対件数は出していない（タップで詳細など v1.x 拡張可）
  - 自動スクロール・focus 戻し（NavigationContainer の useFocusEffect）は使わず 1.5s ポーリングで再描画。タブ切替時のレスポンスを向上したい場合は v1.x で改善

### Sprint 8（最終 — 発音再生 / EAS Build / サンプル文 5 作品 / 仕上げ）

- **発音再生（機能 18）の本実装**：
  - `expo-speech ~12.0.2` を依存追加。`src/platform/speak.ts` に `ExpoSpeechAdapter` を追加（`speak` 前に `stop` を呼んで割込み再生を保証、仕様書 機能 18）
  - 既存 `WebSpeechAdapter` も同じ責務を維持（割込み再生）
  - `Platform.OS === 'web'` で Web、それ以外で Native の Adapter を `getDefaultSpeakAdapter()` が DI
  - `PronounceButton.tsx` を強化：playing 視覚状態（`scale 1.08` + `🔉` アイコン + `accent.secondary` 色）、長押しで `onUnavailableHint` callback 発火、a11y label が `idle / playing / unavailable` で切替
- **BackupAdapter Native 実装（Sprint 7 申し送り）**：
  - `expo-file-system / expo-sharing / expo-document-picker` を依存追加（SDK 51 互換 ~12.0.x / ~17.0.1）
  - `NativeBackupAdapter` 新規追加：
    - エクスポート：`FileSystem.writeAsStringAsync` で documentDirectory に書き出し → `Sharing.shareAsync` で共有シートを開く
    - インポート：`DocumentPicker.getDocumentAsync({ type: 'application/json' })` でファイル選択 → `FileSystem.readAsStringAsync` で読み込み
    - SDK ≥49 の `{ canceled, assets[] }` シェイプと SDK <49 の `{ type: 'success', uri }` の双方に対応
    - 依存はコンストラクタで DI 可能（テストではモックを差し込める）
  - `getDefaultBackupAdapter()` がプラットフォーム判定で Web/Native を自動選択
- **サンプル文 5 作品同梱（仕様書 6 章）**：
  - 既存 3 作品（坊っちゃん / 羅生門 / 走れメロス）に加え、宮沢賢治『銀河鉄道の夜』、新美南吉『ごん狐』を追加
  - 各 300〜800 文字の冒頭抜粋、出典 URL（青空文庫）明記
  - `LICENSE.md` を 5 作品分に更新（著者没年・パブリックドメイン要件を再確認）
- **EAS Build 設定整備（機能 19）**：
  - `eas.json` を `development / preview / production` の 3 プロファイルに整理。preview は iOS シミュレータ + Android APK、production は ストア提出向け（autoIncrement / app-bundle）
  - `app.json` を v1.0.0 リリース仕様に整備：
    - `version: "1.0.0"`（Sprint 7 まで `0.1.0`）
    - `userInterfaceStyle: "automatic"`（OS 連動）
    - `splash.dark` を追加（ダーク背景 `#0E1116`）
    - `web.themeColor / backgroundColor / lang / shortName / description` を追加（Web App Manifest 用、PWA 化への布石）
    - iOS `infoPlist.ITSAppUsesNonExemptEncryption: false`（暗号化使用なしを App Store に申告、審査スムーズ化）
  - `npx expo prebuild --platform ios --clean` / `--platform android --clean` のドライランがエラーなく成功（生成物は .gitignore で除外）
  - `npm run build:web` 成功、20 静的ルート出力（バンドル 1.39MB）。新規 /settings/about 含む
- **アプリ情報画面（screens.md 8.7）**：
  - `app/settings/about.tsx`：バージョン / 5 作品出典 / 単語データライセンス / プライバシー / OSS の 5 セクション
  - 設定タブの「アプリ情報」セクションに「アプリ情報」リンク行を追加
- **時刻別挨拶（screens.md 8.x）**：
  - `app/(tabs)/index.tsx` に `greetingForHour(hour)` 純関数を export。「おはようございます ☀ / こんにちは / こんばんは 🌙 / お疲れさまです」を時刻別に表示
  - 既存スモークテスト `__tests__/sample.test.tsx` を時刻耐性のある検証に置換
- **旧 Done コンポーネント削除（Sprint 5 / 6 / 7 申し送り）**：
  - `RsvpDoneView.tsx` `ChunkDoneView.tsx` を削除（app からの呼び出しは Sprint 5 で停止済み、Sprint 5 で SummaryView に置換）
  - 関連テスト `chunk-done.test.tsx` も削除（-3 件）
- **Jest テスト：493 件 PASS**（+50 件、443 → 493、目標 +15 件を大幅超過）。新規 / 変更：
  - `speak-adapter.test.ts`（16 件、Web / Native Adapter の割込み再生 + isAvailable + フォールバック）
  - `backup-native-adapter.test.ts`（17 件、export / pick / SDK バージョン互換 / エラーケース）
  - `samples.test.ts`（7 件、5 作品同梱 + パブリックドメイン要件 + 出典 URL）
  - `pronounce-button.test.tsx`（8 件、利用可能時 / 不可時 / 連続タップ / a11y label / 長押しヒント / 例外耐性）
  - `about-screen.test.tsx`（5 件、5 セクション表示）
  - `home-greeting.test.ts`（4 件、4 時間帯の挨拶）
  - `chunk-done.test.tsx` 削除（-3 件）
  - `sample.test.tsx` 1 件を時刻耐性に書き換え（カウント変化なし）
- Playwright E2E：72 件 PASS（既存維持、発音再生は音声出力に依存するため Playwright 検証対象外）
- `npm run typecheck` PASS / `npm run lint --max-warnings 0` PASS（既存の Sprint 7 由来 lint warning も併せて解消）
- 仕様書 機能 18 受け入れ基準：
  - ✅ iOS / Android で expo-speech 経由（ExpoSpeechAdapter 実装、実機検証はユーザー作業）
  - ✅ Web で Web Speech API 経由（既存実装維持）
  - ✅ 非対応環境でグレーアウト + ヒント（`isAvailable() === false` で disabled 表示 + 長押しで onUnavailableHint）
  - ✅ 連続タップで割込み再生（speak 前に stop / cancel を必ず呼ぶ）
  - ✅ SpeakAdapter モック差替テスト可能（`pronounce-button.test.tsx` で MockSpeakAdapter を DI）
- 仕様書 機能 19 受け入れ基準：
  - ✅ `expo start` で 3 ターゲット起動（Sprint 1 で確認、Sprint 8 で app.json 整備）
  - ✅ EAS Build コマンドが構成エラーなく実行開始（`eas.json` 3 プロファイル整備、`eas-cli config` で validate 確認）
  - ✅ `expo export -p web` 成功（20 静的ルート、バンドル 1.39MB）
  - ✅ Playwright で主要動線自動操作（既存 e2e/sprint*.spec.ts でカバー）
  - ✅ アプリアイコン / スプラッシュ / アプリ名表示（assets/ ダミー画像 + app.json 設定）
  - ✅ ネイティブ専用 API が Web で実行されない（Adapter 抽象により Platform.OS で分岐、Web は WebSpeechAdapter / WebBackupAdapter のみ）
- v1.x / v2 申し送り（詳細は `docs/sprints/sprint-8-self-review.md`）：
  - 実機ストアビルド・申請（証明書登録、メタデータ整備、スクリーンショット作成）
  - PWA 完全対応（Service Worker でアプリシェルキャッシュ）
  - アプリアイコン本実装（現状はダミー単色 PNG。Designer の sprint-8/screens.md 8.2 案を反映）
  - 連続発音再生（リスト全部を順番に再生）
  - 事前録音音声フォールバック（オフライン or TTS 非対応端末向け）
  - dev/vocab-debug ルートの本番ビルドからの完全除外（現状は `__DEV__` でホーム画面リンクを隠す）
  - LineChart の高度な可視化（曲線・グリッド数値ラベル等）
  - 自由組み立て UI のドラッグ並替え

### Sprint 9（v1.1-A — ハイライト無効化 / 続き再開 / 眼筋トレ拡張 / 熟語追加）

> **v1.1-A スコープ**：実機検証フィードバックに即した最小修正。新機能は最小限、既存画面のパッチが中心。
> 機能 20（視点追従訓練）は v1.1-B = Sprint 10 に独立分離。

- **vocabulary モジュール v1.1 拡張（V5、前段で完成）**：
  - `Word.kind: 'word' | 'idiom'` フィールド追加。v1.0 形式は `'word'` で補完（マイグレーション）
  - `getNextWord({ kind })` / `getWordsBatch({ kind })` フィルタ追加（既定 `'any'`、後方互換）
  - 熟語 200+ をプリセット同梱（`scripts/core-words/idioms.ts` から `preset.json` に組み込み、合計 ~1700 語）
  - `vocabulary-purity.test.ts` 引き続き PASS（モジュール独立性維持）

- **reading settings v1.1 拡張（V2、前段で完成）**：
  - `ReadingSettings.readingPositions: { [textId]: number }` 追加
  - 純関数 `setReadingPosition / clearReadingPosition / clearAllReadingPositions / getReadingPosition`
  - `parseSettings` で v1.0 → v1.1 マイグレーション（無ければ `{}` で初期化）
  - Backup スキーマも v1.1 化（`schema.ts` で readingPositions 含めて serialize/inspect/migrate）

- **サンプル文章の v1.1 スキーマ拡張（V2、前段で完成）**：
  - `SampleText.scope` フィールド（「全文」「第 1 章」など人間向け表示）
  - `getReadProgressRatio / getReadProgressPercent` 純関数
  - 5 作品分のテキストを `src/data/texts/sources/` に分離（`botchan.ts / rashomon.ts / merosu.ts / chumon.ts / gongitsune.ts`）
  - **全文化は未完了**：content filtering リスクで前段 Generator がブロックされたため、v1.0 状態の冒頭抜粋を維持。v1.1.x 継続課題

- **V1：機能 1（RSVP）/ 機能 2（チャンク読み）の単語ハイライト無効化**：
  - `app/training/{rsvp,chunk}.tsx` から `interleaveVocabulary` 呼び出しを削除（`chunkJapanese`/`chunkJapaneseGrouped` の `string[]` をそのまま Runner へ）
  - 訓練完走時：レビュー画面（機能 11）をスキップしてサマリー直行（`wordsEncountered = 0` の n=0 セッション）
  - `interleave.ts` 自体はコード残置（v2 / 機能 20 で再導入余地、純関数として単体テスト維持）

- **V4：機能 6（眼筋トレ）の TargetMode 拡張**：
  - Setup 画面に `TargetModeSelector`（マーク / 英単語 / 英熟語）追加。デフォルト mark（v1.0 互換）
  - vocab モード時：補助テキスト「英単語/熟語モードでは訓練後にレビュー画面が出ます。」表示
  - Runner 画面：vocab モード時は中央に英単語/熟語テキスト表示（マークモードは従来通り ●）
  - 軌跡の節目（半サイクル＝3 秒 vertical/horizontal/circular、4 秒 diagonal）で次の単語へ自動ローテーション
  - 出題済み単語数を「📚 N」で下部小表示
  - 完走後：mark → ホーム / vocab → ReviewIntroView → ReviewView → SummaryView（avgCpm=0 / wordsEncountered=N）

- **新コンポーネント 4 種**：
  - `MiniProgressBar`（components.md 28）：高さ 4px の細い進捗バー、ResumeFromCard 内 + Sample Sheet で利用
  - `TargetModeSelector`（components.md 25）：マーク / 英単語 / 英熟語 の 3 択 SegmentedControl 拡張
  - `ResumeFromCard`（components.md 26）：「続きから / 最初から」2 ボタンの Card、`currentPosition <= 0` で何も描画しない
  - `VocabKindSelector`（components.md 27）：単語 / 熟語 / 両方 の 3 択（Sprint 10 機能 20 で利用、Sprint 9 ではコンポーネントのみ用意）

- **機能 1, 2 の Setup に「続きから / 最初から」UI 統合**：
  - `RsvpSetupView` / `ChunkSetupView` に `currentPosition / onResume / onRestart` props を追加（既存 props 後方互換）
  - `currentPosition > 0` のとき ResumeFromCard 表示、`onStart`（「開始する」ボタン）を非表示
  - サンプル選択 Sheet の各行に MiniProgressBar + 「未読 / N% 読了 / 完読」ステータス
  - サンプルカードには `scope` フィールドと文字数（`X,XXX 文字` 形式）を表示

- **訓練中の readingPositions 更新ロジック**：
  - `RsvpRunnerView` / `ChunkRunnerView` に `onProgressChunkIndex(chunkIndex)` props を追加
  - `app/training/{rsvp,chunk}.tsx` 側で 1 秒間隔のデバウンスで `setReadingPosition` を保存
  - 完走時：`clearReadingPosition` で該当キー削除（未読扱いに戻る）
  - 中断時（× / 一時停止 → 終了）：最後の位置を保持

- **新規テスト（+49 件）**：
  - `mini-progress-bar.test.tsx`（7 件）
  - `target-mode-selector.test.tsx`（5 件）
  - `vocab-kind-selector.test.tsx`（5 件）
  - `resume-from-card.test.tsx`（6 件）
  - `eye-warmup-setup-target-mode.test.tsx`（6 件）
  - `eye-warmup-runner-vocab.test.tsx`（6 件）
  - `rsvp-resume.test.tsx`（6 件）
  - `chunk-resume.test.tsx`（4 件）
  - `v1-highlight-disabled.test.tsx`（3 件）
  - 既存 vocabulary / reading-settings / interleave / chunker テストはリグレッションゼロ

- **Jest テスト：542 件 PASS**（+49 件、493 → 542、目標 +15 件を大幅超過）
- `npm run typecheck` PASS / `npm run lint --max-warnings 0` PASS / `npm run build:web` PASS（バンドル 1.47MB）

- **既知 v1.1.x 申し送り**：
  - **サンプル文の全文化が未完了**：青空文庫の文学作品本文を Generator 出力経由で扱うと content filtering でブロックされる事象があり、v1.0 状態の冒頭抜粋（200〜800 文字程度）を維持している。`src/data/texts/sources/*.ts` のテキストを直接ユーザー手動編集する、もしくは `scripts/` 配下に青空文庫からの fetch + 前処理スクリプトを追加して実行時に取り込む形が必要
  - 機能 6 vocab モードの単語切替タイミングは「軌跡周期の 1/2」固定。仕様書「軌跡の節目」をより厳密に検出する場合は patterns.ts に「コーナー検出」を追加する（diagonal の方向転換、circular の極値）
  - 機能 20（視点追従訓練）は Sprint 10 で実装。VocabKindSelector を活用予定
  - 設定画面の「読了位置リセット」UI（screens.md 9.6）は本スプリントでは未実装。v1.1.x 継続。現状 `clearReadingPosition / clearAllReadingPositions` 関数は用意済みなので、画面側だけ追加すれば OK
  - dev/vocab-debug 画面の kind フィルタ追加（screens.md 9.8）は任意項目で本スプリントでは未実装

### Sprint 10（v1.1-B — 機能 20 視点追従英単語訓練 新規）

> **v1.1-B スコープ**：仕様書 機能 20 を独立機能として完全実装。機能 6（眼筋トレ、ゆっくり追従）とは別手法として並列配置。

- **新モジュール `src/modules/reading/eye-trace/`**：
  - `patterns.ts`（純粋ロジック）：7 必須動きパターン（vertical / horizontal / zigzag / zigzagReverse / figureEight / figureEightReverse / bounce）。各パターンは `(elapsedMs, prevElapsedMs, speedScale) → { x, y, milestone }` を返す純粋関数。`prefers-reduced-motion` 対応の `speedScale` パラメータ付き
  - `engine.ts`（純粋ロジック）：シーケンス制御。15 秒ごとに 7 パターンを順番固定で自動切替、1〜3 周回（`createEngine` / `tick` / `currentPattern` / `patternChanged` 等）。`react-native` / `expo-*` / `react` 非依存（`eye-trace-purity.test.ts` で検証）
  - `EyeTraceSetupView.tsx`：周回数 SegmentedControl（1/2/3）+ VocabKindSelector（単語/熟語/両方、既定「両方」）+ メトロノーム + 中断時レビュー有無トグル + パターン Disclosure
  - `EyeTraceRunnerView.tsx`：60fps（`requestAnimationFrame`）、ターゲット文字列が中央〜全画面で動く。軌跡の節目で次の単語に切替、パターン切替時にも切替
  - `index.ts`：公開 API バレル

- **数学的軌跡定義（patterns.ts）**：
  - **vertical / horizontal**：等速直線往復、片道 800ms（仕様書 約 0.8 秒）。leg 開始（端到達）が milestone
  - **zigzag**：右上 → 左下 → 右下 → 左上 を 1 秒ずつ。4 秒で 1 周、各角到達が milestone
  - **zigzagReverse**：左上 → 右下 → 左下 → 右上、同レート
  - **figureEight（八の字）**：リサジュー曲線 `x = sin(θ) * 0.95, y = (sin(2θ) / 2) * 0.95`、3 秒/周。半周ごと（中央通過）が milestone → 15 秒で約 10 切替
  - **figureEightReverse**：八の字の y 反転
  - **bounce（画面内バウンド）**：閉形式の三角波で壁反射シミュレーション（決定論的、初期角度 37 度固定でテスト可能）。整数境界跨ぎ = 壁反射 = milestone
  - reduce-motion 配慮：`speedScale=0.5` で 50% 減速（system.md 6.4 / screens.md 10.4.10）

- **新ルート `app/training/eye-trace.tsx`**：
  - フロー：setup → running → review-intro → review → summary → home
  - 完走 → レビュー（5.3）→ サマリー（5.5、`avgCpm=0` / `wordsEncountered=出題総数`）
  - 中断 + reviewOnAbort=ON → レビュー → サマリー（出題済みのみ）
  - 中断 + reviewOnAbort=OFF → 直接ホーム
  - vocabulary `getWordsBatch(150, { kind, level })` で開始時に最大 150 単語取得、軌跡節目でローテーション
  - Session 記録：`methods=['trace']`、`avgCpm=0`、`wordsEncountered=encountered.size`

- **ホーム画面導線**：
  - `home-start-eye-trace` カードを「手法を 1 つ試す」グループに追加
  - 文言：「視点追従英単語訓練 / 高速に動くターゲット（英単語/熟語）を 7 パターンで追う訓練。15 秒ごとに自動切替、約 2〜6 分。」

- **新規テスト（+80 件）**：
  - `eye-trace-patterns.test.ts`（30 件）：7 パターンの位置 + milestone 発火タイミング + reduce-motion + 連続 milestone 多発防止
  - `eye-trace-engine.test.ts`（30 件）：clampLaps / createEngine / tick（15 秒切替 / 周回繰返 / finished）/ patternChanged / sessionProgress / abort
  - `eye-trace-setup.test.tsx`（7 件）：主要要素・周回数切替・VocabKind 選択・開始ボタン・トグル・Disclosure・TOEIC ラベル
  - `eye-trace-runner.test.tsx`（9 件）：パターン名・進捗・ターゲット表示・× 中断 → オーバーレイ → onAbort（summary 付き）・メトロノーム・空 words 安全動作・熟語表示・出題済み数初期 1
  - `eye-trace-purity.test.ts`（2 件）：patterns.ts / engine.ts に react-native / expo / react / DOM 依存なし
  - `home-eye-trace.test.tsx`（2 件）：ホーム個別訓練グループに新カード表示 + 既存カードと共存

- **Jest テスト：622 件 PASS**（+80 件、542 → 622、目標 +25 件を大幅超過）
- `npm run typecheck` PASS / `npm run lint --max-warnings 0` PASS / `npm run build:web` PASS（バンドル 1.5MB）

- **仕様書 機能 20 受け入れ基準カバレッジ**：
  - [x] 動きパターン 7 種（必須）すべて実装：上下 / 左右 / 4 角ジグザグ（順 / 逆）/ 八の字 / 逆八の字 / バウンド
  - [x] 15 秒ごとに自動切替（engine の `PATTERN_DURATION_MS = 15_000`）
  - [x] 周回数 1/2/3 から選択（Setup の SegmentedControl）
  - [x] 完走でレビュー画面（機能 11）に自動遷移
  - [x] ターゲット = 英単語/熟語の文字表示（vocabulary `getWordsBatch({ kind })` 経由）
  - [x] 軌跡の節目で単語切替（時間ベースではない、各パターンの milestone フラグ）
  - [x] 出題単語リストを Session に記録、レビューで 3 択評価
  - [x] `Session.avgCpm = 0`、`Session.wordsEncountered = 出題総数`
  - [x] vocabulary は Public API 経由（モジュール独立性維持、`vocabulary-purity.test.ts` PASS 継続）
  - [x] iOS / Android / Web の 3 ターゲット（react-native + expo-router、`requestAnimationFrame` のフォールバック経路あり）
  - [x] × ボタンで中断、設定 ON 時は出題済みレビュー（reviewOnAbort トグル既定 ON）
  - [～] 60fps 維持：実装は requestAnimationFrame + memo / inline style transform、計測は v1.1.x 申し送り

- **既知 v1.1.x 申し送り**：
  - 8 番目の任意パターン（スパイラル等）は未実装。仕様書では 7 必須 + 1 任意で「最大 8」のため必須要件は満たす
  - プリセット「視点追従＋単語フォーカス」（screens.md 10.10）は未実装。仕様書 optional
  - 中断確認 Sheet（screens.md 10.6 の 2 ボタン Sheet）は簡略化：Setup の `reviewOnAbort` 設定で直接分岐するシンプル動線。ユーザー再確認は完走オーバーレイの「次へ」ボタンで実現
  - 一時停止オーバーレイ（screens.md 10.5）は未実装：機能 20 は短時間（最大 6 分）の集中訓練のため、× 中断のみで運用。v1.1.x で必要なら追加
  - 60fps の自動計測（Playwright performance API、screens.md 10.4.9）は未実装
  - サマリー画面の「kind 別内訳（単語 X / 熟語 Y）」（screens.md 10.8）と「7 種 × N 周」キャプション表示は未実装：既存 SummaryView に subtitle で「N 周 × 7 パターン」を渡す形で簡易対応。kind 別内訳が必要なら SummaryView 拡張が要る
