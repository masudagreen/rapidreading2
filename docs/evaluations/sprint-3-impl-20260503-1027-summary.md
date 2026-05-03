# Evaluator impl レビュー（Sprint 3）— 補完サマリー

> Evaluator のツール権限（Write 不在）の都合で当該レポートが原本不在のため、
> オーケストレーターが Evaluator の口頭報告から事実を補完して保存した最小レポート。

## 結論
**合格（OK）**

## 環境
- 評価日：2026-05-03
- 起動：`npm run build:web` → `npx serve dist -l 4173`
- ビューポート：375×812 / 1280×800

## A. 静的・テスト
- `npm test`：14 suites / 122 件 PASS
- `npx tsc --noEmit`：エラーゼロ
- `npm run build:web`：dist/ 出力成功（10 ルート、bundle 1.17 MB）

## B. 動作評価（機能 1: RSVP）
- ホーム → `/training/rsvp` 遷移 OK
- サンプル文 3 件（坊っちゃん / 羅生門 / 走れメロス）が Sheet で選択可能
- CPM 範囲 150〜900 / 50 刻み 確認
- フォントサイズ S/M/L 動作
- カウントダウン → 訓練中表示 → 自動完走 / × 終了 → done 画面遷移
- 訓練画面ミニマル度合い：純白背景 + 中央文字 + ✕ + 進捗バー 2px + 「CPM・残時間」+「♪ BPM」のみ。Designer mockup とほぼ完全一致
- タップ一時停止 → オーバーレイ「再開する / 終了する」表示
- done 画面：「平均 CPM / 訓練時間 / 出典」表示

## B. 動作評価（機能 8: メトロノーム）
- 訓練前 ON/OFF 切替 OK
- BPM 60〜240 / 10 刻み 確認
- 訓練中の `♪ XX BPM` トグル（switch role、aria-checked 連動）
- Web 音再生：AudioContext + Oscillator（`src/platform/audio.ts`）
- Native は v1.x 申し送り通り未実装

## B. 永続化
- `rapidreading2:reading:settings` に CPM / fontSize / メトロノーム ON/BPM が保存、リロード後完全復元

## C. リグレッション
- `/dev/vocab-debug`：辞書メタ・getNextWord・getProgress・export/import 全表示 OK
- `/settings`：テーマ・フォントサイズ・速読・TOEIC レベル・JSON 入出力 全表示 OK
- ホーム / 進捗 / 設定タブ正常表示

## D. R1 一方向依存
- `engine.ts` / `chunker.ts`：React/RN/Expo import ゼロ
- `vocabulary` ⊥ `reading`：双方向独立（grep 空）
- `vocabulary-purity.test.ts` PASS

## E. サンプル文章ライセンス
- `LICENSE.md`：3 作品とも著者没後 70 年経過確認、青空文庫の出典 URL 明記
- `samples.ts`：各エントリに author / authorDeceasedYear / sourceUrl 完備
- 引用範囲は冒頭 215〜236 文字、過度な転載ではない

## F. コード品質
- `src/modules/reading/` 配下に閉じている、`src/platform/audio.ts` でオーディオ抽象化
- スコープ外（チャンク読み・3 択レビュー・ダッシュボード等）の実装ゼロ

## Minor 観察（合否影響なし、Sprint 4 で対応）
- training 系ルートに Expo Router default header「training」が残存
- Stack header と AppHeader の二重表示の可能性

## 結論
合格。Sprint 4（チャンク読み + プリセット最小）へ進める。
