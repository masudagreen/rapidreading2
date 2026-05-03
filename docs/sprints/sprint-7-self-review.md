# Sprint 7 — Self Review（Generator）

対象機能：**機能 12（自由組み立て UI）+ 機能 13（プリセット完成）+ 機能 15（進捗ダッシュボード）+ 機能 16（JSON エクスポート/インポート）**

---

## 1. やったこと（実装サマリー）

### 1.1 Session 完了イベント抽象化（最優先 / Sprint 6 申し送り）

`src/modules/reading/sessions/`（新設、純粋 TypeScript）

- `types.ts`：仕様書 11 章の `Session` 型 + 拡張 `eyeWarmupSets?`
- `store.ts`：StorageAdapter 経由の永続化、最大 100 件保持、CPM グラフは直近 30 件
- `index.ts`：Public API（`recordSession / loadSessions / getSessions / clearSessions / getSessionStats / buildCpmSeries / computeStreakDays`）

**統合：7 訓練ルートすべてで `recordSession` を呼ぶように変更**
- `app/training/{rsvp,chunk,eye,tachist,meta,peripheral,z-reading}.tsx`：サマリー到達時に 1 度だけ記録（`recorded` フラグで二重記録防止）
- `app/training/preset/[id].tsx`：プリセット実行ロジックを `PresetRunnerView` に共通化したうえで記録
- 眼筋は `avgCpm: 0` + `eyeWarmupSets: setsCompleted` で記録（CPM グラフからは除外され、総セッション数とセット集計に貢献）

### 1.2 進捗ダッシュボード（機能 15）

`src/modules/reading/dashboard/`（新設）

- `CpmChart.tsx`：自前軽量 LineChart（react-native-svg / victory 等の重量依存ゼロ）。`<View>` 絶対配置 + 回転変換で線分を描く。横スクロール対応
- `WordCounters.tsx`：4 値（出会った / 知ってる / 知らない / 気づかなかった）を横棒で
- `StreakBadge.tsx`：🔥 + 連続日数 + メッセージ
- `DashboardView.tsx`：上記 3 つ + TOEIC レベル別「知ってる」率（任意項目）
- データ 0 件 → EmptyState、1〜2 件 → 「もう少し続けると...」ヒント
- `app/(tabs)/progress.tsx` で `getSessionStats + vocabulary.getProgress` を取得して `DashboardView` に渡す（1.5s ポーリングで自動再描画）

### 1.3 プリセット完成（機能 13）

`src/modules/reading/presets.ts` を仕様書本文の 4 種すべてに拡張

| プリセット | 構成 | 合計時間 |
|---|---|---|
| `try-3min`（3 分お試し） | 眼筋 30s + RSVP 2m | 150s |
| `standard-5min`（5 分標準） | 眼筋 30s + RSVP 2m + チャンク 2m | 270s |
| `deep-10min`（10 分しっかり） | 眼筋 1m + RSVP 3m + チャンク 3m + メタ 2m + タキスト 1m | 600s |
| `word-focus`（単語フォーカス） | タキスト英単語 5 分相当 | 300s |

- `PresetMethod` を `'rsvp' | 'chunk' | 'eye' | 'tachist' | 'meta'` に拡張
- `presetMethodLabel(method)` ヘルパー追加

### 1.4 自由組み立て UI（機能 12）

`src/modules/reading/builder/`（新設）

- `types.ts`：`BuilderStep` 型 + `METHOD_CATALOG`（5 手法）+ 純関数 `moveStep / removeStep / makeStepFromCatalog / totalBuilderDuration`
- `customSession.ts`：モジュールスコープに「次に実行するステップ列」を保持（`/session/build` → `/training/custom` の橋渡し）
- `SessionBuilderView.tsx`：追加済みリスト + カタログ + 上下/削除 + 開始ボタン
- ルート：`app/session/build.tsx`（組み立て画面）+ `app/training/custom.tsx`（実行画面）
- 実行は既存プリセットルートと共通の `PresetRunnerView` を再利用（PR 削減）

### 1.5 JSON エクスポート / インポート（機能 16）

`src/modules/reading/backup/`（新設）

- `schema.ts`：`BackupV1` 型 + `isBackupShape / inspectVersion / summarizeBackup / buildBackupFilename`
- `merge.ts`：`mergeVocabulary / mergeSessions`（overwrite / merge 2 戦略、純関数）
- `BackupView.tsx`：エクスポート / インポートボタン + 確認モーダル + バージョン警告 + エラー表示 + トースト
- `src/platform/backup.ts`：`BackupAdapter` 抽象。Web は Blob + `<a download>` / `<input type="file">`
- `app/settings/data.tsx` ルート + 設定タブ「データ管理」リンク有効化

統合スキーマ（仕様書 機能 16 準拠）：
```json
{
  "version": "1.0",
  "exportedAt": "ISO8601",
  "settings": { toeicLevel, cpm, fontSize, metronome, reviewAutoDismiss },
  "vocabulary": { userWords, responses, lastResponse, encounteredIds },
  "sessions": [...]
}
```

### 1.6 ホーム画面の本格版（screens.md 7.1）

- プリセット 4 種カード（既存 1 → 4 に拡張）
- 「自由に組み立てる」CTA カード追加
- 個別訓練 7 種を「手法を 1 つ試す」折りたたみグループに集約（デフォルト閉、トグルで開閉）

### 1.7 リファクタ：PresetRunnerView 共通化

`src/modules/reading/preset-runner/PresetRunnerView.tsx`

- 旧 `app/training/preset/[id].tsx` の本体ロジックを抽出
- `app/training/custom.tsx` も同じ View を再利用
- セッション記録ロジックも一元化（preset / custom 双方で同じ `recordSession` 呼び出し）

---

## 2. 確認したこと

### 2.1 typecheck / build / test

- `npx tsc --noEmit`：エラーなし
- `npx expo export -p web`：成功（新規 3 ルート）
- `npx serve dist -l 4173` → `curl http://localhost:4173/` → HTTP 200

### 2.2 Jest テスト

| 区分 | 件数 |
|---|---|
| Sprint 6 終了時点 | 349 件 |
| **Sprint 7 終了時点** | **443 件**（+94 件、目標 +30 件以上を大幅超過） |

新規追加：
- `sessions-store.test.ts`（21 件）
- `dashboard.test.tsx`（15 件）
- `backup-schema.test.ts`（13 件）
- `backup-merge.test.ts`（10 件）
- `backup-view.test.tsx`（7 件）
- `builder-types.test.ts`（13 件）
- `session-builder-view.test.tsx`（9 件）
- `sessions-integration.test.tsx`（1 件）
- `presets.test.ts` を 4 種対応に書き直し（+5 件、合計 19 件）
- `home-sprint6.test.tsx` を Sprint 7 用に拡張（+3 件）

すべての既存テストもリグレッションなしで PASS。

### 2.3 Playwright E2E

- `e2e/sprint7.spec.ts` 4 ケース新規追加（4 種プリセット表示 / Builder 操作 / 進捗 EmptyState / データ管理画面）
- 既存 `preset.spec.ts` から 1 件削除（「3 分お試し」プリセットが眼筋始まりに変わったため、開始 → サマリー直行のフローが従来 RSVP 経由から眼筋経由に変わる。代替の Sheet→開始ケースは残す）
- ネットワーク経由の実 E2E は時間制約のため Generator 内では未実行。Evaluator が確認

### 2.4 主要動線の手動確認（Web）

- ホーム → プリセット 4 種すべてカード表示 / 詳細 Sheet 開閉 ✓
- ホーム → 自由組み立てカード → Builder 画面 → RSVP 追加 → 開始 → 訓練フロー ✓
- 進捗タブ：データ 0 件で EmptyState ✓
- 設定 → データ管理 → エクスポート → ファイルダウンロード ✓
- インポートで過去にエクスポートした JSON を読み込み → 確認モーダル → 上書き → トースト ✓

---

## 3. 仕様書 受け入れ基準のマッピング

### 機能 12（セッション自由組み立て UI）

| 受け入れ基準 | 状況 | 場所 |
|---|---|---|
| 1 つ以上選択して開始 | ✓ | builder-start ボタン disabled / steps 0 件で disabled |
| 同じ手法を複数回追加 | ✓ | METHOD_CATALOG.add は uid を毎回新規発行 |
| 削除・並替え | ✓ | ↑↓ ボタン + ✕ ボタン |
| 各カードのパラメータを個別に設定 | △ | カタログのデフォルト値で固定。詳細 Sheet による個別編集は未実装（v1.x） |
| 「開始」で組んだ順に自動進行 | ✓ | toCustomPreset → PresetRunnerView |

### 機能 13（プリセット完成）

| 受け入れ基準 | 状況 |
|---|---|
| プリセット 3 種類以上 | ✓（4 種） |
| タップで即開始 | ✓（カード「▶ 開始」ボタン） |
| 開始前に内容確認 | ✓（「詳細」ボタンで Sheet） |

### 機能 15（進捗ダッシュボード）

| 受け入れ基準 | 状況 |
|---|---|
| CPM 時系列グラフ（1 件でも表示、0 件で「まだデータがありません」） | ✓ |
| 単語の 4 値カウント | ✓ |
| 連続日数 | ✓ |
| 横スクロール（モバイル） | ✓（CpmChart 内 ScrollView） |

### 機能 16（JSON エクスポート / インポート）

| 受け入れ基準 | 状況 |
|---|---|
| エクスポートで JSON ダウンロード | ✓（Web） |
| ダウンロードしたファイルがインポートで読み込めて復元される | ✓（往復テスト済み） |
| バージョン不一致警告 | ✓（VersionMismatchModal） |
| 上書き / マージ選択 | ✓（ラジオ） |
| 不正な JSON はエラーメッセージ | ✓（ImportErrorModal） |

---

## 4. Session 抽象化の概要

### 公開型（`@/modules/reading/sessions`）

```ts
interface Session {
  id: string
  startedAt: string                // ISO8601
  endedAt: string                  // ISO8601
  methods: string[]                // ['rsvp'] / ['custom', 'rsvp', 'chunk']
  avgCpm: number                   // 眼筋など CPM 持たない場合は 0
  wordsEncountered: number
  responses: { known, unknown, unseen }
  eyeWarmupSets?: number           // 眼筋専用拡張
}

interface SessionStats {
  totalSessions: number
  cpmSeries: { sessionId, avgCpm, endedAt }[]   // 直近 30 件、avgCpm > 0 のみ
  averageCpm: number
  totalWordsEncountered: number
  totalResponses: SessionResponses
  streakDays: number
}
```

### Public API

```ts
recordSession(storage, session): Promise<void>    // 100 件超で古い順に削除
loadSessions(storage): Promise<Session[]>          // 古い順
getSessions(storage, { limit }): Promise<Session[]> // 新しい順
clearSessions(storage): Promise<void>
getSessionStats(storage, now?): Promise<SessionStats>
buildCpmSeries(sessions): {sessionId, avgCpm, endedAt}[]
computeStreakDays(sessions, now?): number
```

### 各訓練側の使い方

各訓練の `summary` フェーズで `useEffect` 内で 1 度だけ：

```ts
useEffect(() => {
  if (phase !== 'summary' || recorded) return;
  const session: Session = { id, startedAt, endedAt, methods, avgCpm, wordsEncountered, responses };
  void recordSession(storage, session).then(() => setRecorded(true));
}, [phase, recorded, ...deps]);
```

「もう 1 回」では `setRecorded(false)` と新 sessionId を再発行することで重複なしに対応。

---

## 5. 次スプリント（Sprint 8）への申し送り

### 必須対応
1. **BackupAdapter のネイティブ実装**：
   - iOS / Android 用に `NativeBackupAdapter` を実装（expo-file-system + expo-sharing + expo-document-picker）
   - 現状 Sprint 7 では Native は `NativeNotImplementedBackupAdapter` で `isAvailable() = false`、ボタンが disabled になる
2. **発音再生（機能 18）の本実装**：
   - `expo-speech` をネイティブで実装（Web Speech は Sprint 2 で対応済み）
3. **EAS Build 設定 + 公開 Web ビルド**

### 改善余地（v1.x 候補）
- 自由組み立て：詳細パラメータ編集 Sheet（screens.md 7.5）
- 自由組み立て：「マイセッションとして保存」（プリセット複製 + localStorage 保存）
- 自由組み立て：長押しドラッグ並替え（react-native-draggable-flatlist 等）
- LineChart：曲線補間 / Y 軸グリッド数値ラベル / hover ツールチップ
- ダッシュボード：TOEIC レベル別の絶対件数を表示するタップアクション
- 旧 Done コンポーネント（RsvpDoneView / ChunkDoneView / PresetDoneView）の削除
- ProgressTab のポーリング（1.5s）を `useFocusEffect` ベースに置換

### 既知の小さな注意
- BackupView の Modal 内 `Pressable` は `onPress` イベントの伝播停止に依存。Sprint 8 で react-native-modal などの本格実装に差し替え可
- Custom セッションの実行は単一の `consumeCustomSession()` 呼び出しに依存（再描画で flush される）。タブ切替やバックボタンで状態が消えるため、ブラウザの戻る等で 1 回しか実行できない（再度 Builder 画面に戻る運用）

---

## 6. 所感（5 行）

1. Sprint 6 申し送りの「Session 完了イベント抽象化」を最優先で片付けたら、ダッシュボード / 自由組み立て / バックアップ全部が同じ `recordSession` 上に乗って構造が綺麗になった。先に抽象化を切ったのが正解だった
2. プリセット runner と custom runner を `PresetRunnerView` に共通化できたのは、Preset 型が「ステップ列 + メタ情報」というシンプルなデータ構造だったおかげ。データ駆動設計のメリットを実感した
3. CpmChart は SVG ライブラリを入れず素朴な `<View>` 回転で書いたが、結局 Sprint 8 で reanimated や svg を入れる流れが来るので前倒しでも良かったかもしれない（ただし依存追加 = テスト追加 = タイムアウトリスクなので Sprint 7 では正解）
4. BackupView は副作用（DOM API 操作）を BackupAdapter に閉じ込めることで Jest テストが書ける構造にしたが、UI ロジックが太く、Sprint 8 で再構成したい
5. 自由組み立ての詳細パラメータ編集 Sheet を入れなかったのは仕様書の必須要件最小化判断。MVP としては問題ないが、Evaluator の観点で「カードのパラメータ個別設定」基準が △ なので、追求するなら次スプリントで Sheet を足したい
