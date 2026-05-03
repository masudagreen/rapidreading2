# 評価レポート: Designer v1.1 amendment 成果物（design-qa モード）
日時: 2026-05-03 14:30
判定: ✅ 合格

## サマリー
v1.1 amendment 成果物（system.md / components.md / Sprint 3, 4, 5, 6, 9, 10 screens.md）を静的整合性・a11y・レスポンシブ・トークン整合性の観点でレビューした。**重要不整合ゼロ**、Critical / Major 問題ゼロ、合格。reduce-motion 配慮（system.md 6.4）と機能 20 の動きパターン仕様（screens.md 10.4.3, 10.4.5）は完全に一貫しており、新規コンポーネント 25〜28 の a11y label もすべて記述済み。熟語の長文ラップ仕様（5.3.1.1 numberOfLines: 2 + 18sp 縮小）も 360px 破綻を避ける記述あり。Minor 指摘 1 件のみ（components.md 22 HighlightedText に v1.0 旧仕様の残置記述）。

## 基準別スコア（design-qa）

| 項目 | 結果 |
|---|---|
| トークン整合性（数値値の一致） | ✅ 重要不整合ゼロ |
| 機能 20 reduce-motion 対応の一貫性 | ✅ system.md 6.4 / 6.5 と screens.md 10.4.5 / 10.4.10 で一貫（速度 50% 減 / 60ms フェード / `motion.tracking.flashOnSwitch=60ms`） |
| 熟語の長文ラップ仕様 | ✅ 5.3.1.1 で `numberOfLines: 2` / 18sp 自動縮小、Runner 10.4.2 で 240pt → 18sp → 16sp の段階縮小、a11y では `kind` 読み上げ含む |
| 新コンポーネント 25〜28 の a11y label | ✅ 全コンポーネントで accessibilityRole / Label / Hint 記述あり |
| ResumeFromCard / TargetModeSelector / VocabKindSelector の小画面対応 | ✅ ResumeFromCard はカード全体で 1 列縦積み、TargetMode/VocabKind は SegmentedControl ベース 3 セグメントで 360px 既定パディング 16 内に収まる構造（高さ 48） |
| v1.0 既存仕様への破壊 | ✅ 既存 mockup 3 件（home / rsvp-running / review-3choice）は v1.0 のまま流用可、Sprint 1 / 2 / 7 / 8 は無変更、機能 6 マークモードは v1.0 完全互換 |
| Designer のミニマル原則維持（機能 20） | ✅ Runner 10.4.1 はパターン名 / × / ターゲット文字列 / 進捗（micro）のみ。装飾なし、訓練画面ミニマル原則（system.md 10）に準拠 |

## 観点別の達成状況

### A. 整合性チェック（静的）
- system.md 6.5 の `motion.tracking.*` トークン値（`bouncePeriod: 200pt/sec` / `straightPeriod: 0.8s` / `zigzagPeriod: 1.0s` / `figure8Period: 3.0s` / `patternDuration: 15s` / `flashOnSwitch: 0/60ms` / `completionAnim: 600ms`）は screens.md 10.4.3 のパターン仕様（上下 0.8 秒 / 4 角 1.0 秒 / 八の字 3.0 秒 / バウンド 200pt/秒）と完全一致
- system.md 6.4 reduce-motion 記述（速度 50% 減 / 60ms フェード）と screens.md 10.4.5 / 10.4.10 / 10.4.10 の reduce-motion 対応記述が一致
- components.md 25〜28 が screens.md 内で正しく参照されている（25 → 6.1 + 10.2 / 26 → 3.1 + 4.1 / 27 → 10.2 / 28 → 26 内 + 3.1 サンプル文 Sheet + 9.6）
- system.md 14 v1.1 チェックリスト 5 項目はそれぞれ Sprint screens.md と整合
- 5.5.5.1 サマリー表示パターン早見表は 5.1 接続元定義 / Sprint 3.5 / 4.3 / 6.3 / 10.7 の遷移仕様と完全一致

### B. レスポンシブ評価（机上）
- Runner 10.4 のターゲット文字列最大幅 240pt は 360px 端末（パディング 16×2 = 余幅 328pt）内に収まる
- 熟語表示時、240pt 超で 18sp → 16sp の段階縮小が記述されており「in addition to」（約 195pt @20sp）/「look forward to」（約 175pt @20sp）クラスは 18sp で確実に収まる
- ResumeFromCard は縦積み構造で 360px 1 列、ボタン 2 つ縦並び（components.md 26.1 構造図）、破綻リスクなし
- TargetModeSelector / VocabKindSelector は高さ 48 の 3 セグメント、360px - 32（パディング）= 328pt を 3 等分（約 109pt/セグメント）でアイコン + ラベル収納可能
- Sprint 6.1 / Sprint 10.2 Setup の縦スクロール構造は 1280px で `system.md 9` の最大幅 480px ルールを継承（Generator 実装責務、設計上の破綻なし）

### C. a11y 評価
- 機能 20 の reduce-motion 対応：system.md 6.4 / 6.5 + screens.md 10.4.5 / 10.4.10 で一貫
- パターン名（左上 micro）は `accessibilityLiveRegion="polite"` で「パターン 2 / 7、左右」を切替時に 1 回読み上げ → SR ユーザーが進行を把握できる
- ターゲット文字列は `accessibilityElementsHidden`（訓練画面ミニマル原則、system.md 8.3 と一致）
- VocabKindSelector の helperText 仕様（components.md 27.1）+ screens.md 10.2 の「両方を出題対象にします」補助テキストは `accessibilityLabelledBy` 関連付け前提で記述
- WordReviewChoice の熟語対応（5.3.1.1 a11y）は `kind` を読み上げに含む（"in addition to、熟語、〜に加えて"）→ SR ユーザーに熟語であることが伝わる
- ResumeFromCard の a11y label（components.md 26.4）は具体的（"坊っちゃんの読了状況、12340 文字目、13 パーセント完了"）で正解漏洩なし

## 機能 20 の動きパターン仕様 / a11y 配慮の評価
- **動きパターン**：7 必須パターン（上下 / 左右 / 4 角ジグザグ順 / 4 角逆 / 八の字 / 逆八の字 / 画面内バウンド）+ パターン 8 任意。各パターンの周期・節目数・切替頻度が screens.md 10.4.3 で具体的に数値化されており、Generator が実装に迷わないレベルの解像度
- **軌跡節目同期切替**（仕様書 V3 の核）：各パターンごとの節目イベント（折り返し / 角到達 / 交差点通過 / 反射）が 10.4.4 表で完全列挙、時間ベース切替の禁止が明記
- **a11y 配慮**：reduce-motion 時の速度 50% 減 + 60ms フェードは仕様書受け入れ基準「60fps 維持」と独立して優先される旨が 10.4.10 末尾に明記。眼筋負荷の高い高速アニメに対する配慮として適切

## 良かった点（次回も維持してほしい）
1. **5.5.5.1 サマリー表示パターン早見表**：v1.1 で接続元が増えたサマリー画面の表示分岐を 1 つの表に集約。Generator の実装漏れリスクを大幅に削減
2. **system.md 14 チェックリストへの v1.1 5 項目追加**：将来のレビュー時に v1.1 由来の検証ポイントが明示される
3. **components.md 25〜28 の disabledModes / helperText など条件表示プロパティ**：機能 6 と機能 20 で同じ TargetMode 系を別コンポーネント化（25 と 27）した責務分離は妥当（25 は mark を持ち、27 は持たない）
4. **`motion.tracking.*` トークン名前空間**：機能 20 専用トークンを `motion.tracking.*` に namespace 分離 → 既存 `motion.fast/medium/slow` を破壊せず、設計の凝集度が高い

## Minor 指摘（1 件、合否判定には影響しない）

### [Minor] components.md 22 HighlightedText に v1.0 旧仕様の残置記述
- 該当箇所：components.md L582 「チャンク表示で塊の中に対象単語が含まれる場合、当該単語のみハイライト」
- 機能 1 / 2 の interleave ハイライトは v1.1 で削除（仕様書 V1）されたため、本記述は機能 5 タキストスコープ用途に限定する旨を補足するか、削除が望ましい
- 修正の方向性：HighlightedText の冒頭または各箇条に「**v1.1：機能 5 タキストスコープ専用。機能 1 / 2 では使われない（V1 でハイライト無効化）**」の注記を追加
- 影響度：実装には影響しない（Generator は screens.md 5.1 注記で「v1.1 で削除、コード残置」を読むため）。文書の自己整合性向上のためのみ

## 結論

**合格。Designer v1.1 amendment 成果物は次工程（人間レビュー → Phase 2 スプリントループ Sprint 9 / 10 実装）へ進めて問題なし。** Minor 指摘 1 件はオプション修正、必須ではない。
