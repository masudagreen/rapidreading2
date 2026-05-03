# 評価レポート: Sprint 4 実装評価 Round 2 — Stack header 修正の確認

日時: 2026-05-03 10:27
判定: ✅ 合格

## サマリー

Round 1 で指摘した Major 2 件（training 配下のデフォルト「training」ヘッダー / dev・settings 配下の h1 二重表示）は、`app/_layout.tsx` の Stack.Screen 登録階層を整理する 1 ファイル差分で完全解消。リグレッションなし。Jest 166 件 PASS、TS エラー 0、`build:web` 14 ルート成功。

## 基準別スコア

| 基準 | 結果 |
|---|---|
| `npm test` | ✅ 166 件 PASS（20 suite、Round 1 と同件数） |
| `npx tsc --noEmit` | ✅ エラー 0 |
| `npm run build:web` | ✅ 14 静的ルート（Round 1 と同構成） |
| Round 1 Major 1（training header） | ✅ rsvp / chunk / preset/[id] 3 ルートすべてで非表示 |
| Round 1 Major 2（h1 二重表示） | ✅ vocab-debug / toeic-level / font-size 3 ルートすべて h1 1 つ |
| ミニマル原則（screens.md 4.2） | ✅ 訓練画面は ✕ + 中央文節 + 進捗バー + CPM/残時間 + BPM のみ |
| リグレッション | ✅ ホーム / プリセットセクション / RSVP・チャンクカード / タブバーすべて維持 |
| コンソールエラー | ✅ クリティカルなし（`/training/preset/[id]` 直 URL 404 は既知申し送り、SPA 内遷移は動作） |

## Round 1 NG 解消の確認結果

### Major 1: training 配下 Stack header
- `/training/rsvp` → h1 = ["RSVP 訓練"...]、画面トップ「←/RSVP 訓練/サンプル文…」（Stack header「training」消失）
- `/training/chunk` → h1 = ["チャンク読み"...]、画面トップ「←/チャンク読み/サンプル文…」（同上）
- `/training/preset/try-3min`（ホーム経由 SPA 遷移）→ runner 画面トップ「✕/中央文節/300 CPM・残り 0:39/♪ 60 BPM」のみ。スクリーンショット `round2-preset-running.png` で実体確認

### Major 2: h1 二重表示
- `/dev/vocab-debug` → h1Texts = ["Vocab Debug", "辞書メタ", "getNextWord", "getProgress", "export / import"]、"Vocab Debug" は 1 個のみ
- `/settings/toeic-level` → h1Count = 1、"TOEIC レベル" のみ
- `/settings/font-size` → h1Count = 1、"フォントサイズ" のみ

## 既知の申し送り（Round 1 と同じ、新規追加なし）

- `/training/preset/[id]` の直 URL アクセスは `expo export -p web` の dynamic route 制約で 404（SPA 内遷移は動作）。Sprint 8 で SPA fallback 設定検討と self-review §3 に既記載
- `chunkSize` の永続化未対応（Round 1 [Minor]、仕様書要件外、Sprint 5 以降）
- `reading/settings.ts` の type-only `vocabulary/types` import（Round 1 [Minor]、purity test 通過）

## 良かった点

- 修正範囲を `app/_layout.tsx` 1 ファイル 25 行差分に限定し、ロジックや View に手を入れずに完全解消。階層責務分離（root Stack は training グループ全体を 1 行で宣言、サブルートは `app/training/_layout.tsx` に委譲）の判断が的確
- AppHeader 併用画面の Stack header 抑止を 3 ルート（vocab-debug / toeic-level / font-size）一括で揃え、二重表示の根本原因を排除
- リグレッションゼロ。Jest 166 件 PASS 維持、ホーム / タブ / プリセットカード / RSVP・チャンクカード全て正常
