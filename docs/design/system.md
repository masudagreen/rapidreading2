# RapidReading2 デザインシステム

> 本書は **デザイントークン定義 / 視覚原則 / インタラクション原則 / アクセシビリティ基準**を一元管理するソース・オブ・トゥルースです。すべての画面・コンポーネントはこのシステムに従います。
> 仕様書（`docs/spec.md`）の機能 17（ダーク/ライト）、非機能 8.2（a11y）、8.3（モバイルファースト）に準拠。

---

## 0. デザイン原則

| # | 原則 | 説明 |
|---|---|---|
| P1 | **訓練に集中させる、それ以外は静かに** | 訓練画面は文字／タイマー／× ボタンのみ。装飾・グラデーション・アニメ過多は排除 |
| P2 | **片手・親指リーチ** | 主要 CTA は画面下 1/3 に置く（モバイル）。ヘッダー操作は副次扱い |
| P3 | **ダーク・ファースト** | 初期表示はダーク。夜間使用に耐える低輝度・低彩度を基準に設計 |
| P4 | **意味で命名、見た目で命名しない** | `color.bg.primary`、`spacing.md` のように意味命名。`#1F1F1F` 直接参照を禁止 |
| P5 | **状態は明示的に** | default / pressed / disabled / loading / error / success / focus を全コンポーネントで定義 |
| P6 | **未習得の階調を視覚化（unseen の独自仕様）** | 機能 11 では known / unknown / unseen を**色相＋階調＋アイコン**の 3 軸で区別 |
| P7 | **ネイティブ感** | RN 標準コンポーネント（Pressable, FlatList, Modal）の挙動に逆らわない。プラットフォーム差は吸収しすぎない |

---

## 1. カラートークン

### 1.1 命名規則

`color.<role>.<modifier>` の 2 階層。

- **role**：`bg`（背景）/ `surface`（カード等）/ `fg`（テキスト・前景）/ `border` / `accent` / `success` / `warning` / `danger` / `info` / `overlay`
- **modifier**：`primary`（既定）/ `secondary` / `muted` / `inverse` / `disabled`

### 1.2 ダークモード（既定）

| トークン | 値 (hex) | 用途 | コントラスト基準 |
|---|---|---|---|
| `color.bg.primary` | `#0E1116` | 画面背景（最下層） | 基準 |
| `color.bg.secondary` | `#161A21` | サブ背景（リスト下地） | 4.5:1 確保のため fg と組合せ |
| `color.surface.primary` | `#1C2027` | カード・モーダル本体 | 基準 |
| `color.surface.elevated` | `#252A33` | 浮いた要素（Sheet、Toast） | 基準 |
| `color.fg.primary` | `#F2F4F7` | 本文テキスト | bg.primary 比 17.16:1 (AAA) |
| `color.fg.secondary` | `#B8BFCC` | 補助テキスト | bg.primary 比 10.23:1 (AAA) |
| `color.fg.muted` | `#9098A8` | ヒント、キャプション | bg.primary 比 6.5:1 / surface.primary 比 5.6:1 (AA) |
| `color.fg.disabled` | `#4A5160` | 無効テキスト | 注：押下不可要素のみ。情報伝達用途では使わない |
| `color.fg.inverse` | `#0E1116` | アクセント上に乗る文字 | accent.primary 比 7.16:1 (AAA) |
| `color.border.subtle` | `#262B33` | カード境界 | 視認補助（非テキスト用、3:1 不要） |
| `color.border.default` | `#3A414C` | 入力枠 | 非テキスト境界として bg 比 1.84:1（focus 時に 9.06:1 へ強化） |
| `color.border.focus` | `#7BB7FF` | フォーカスリング | bg.primary 比 9.06:1 (隣接 3:1 を大幅クリア) |
| `color.accent.primary` | `#5EA0FF` | プライマリ CTA、リンク、active 状態 | bg.primary 比 7.16:1 (AAA) |
| `color.accent.secondary` | `#8E7DFF` | セカンダリアクセント、進捗 | bg.primary 比 5.88:1 (AA) |
| `color.success` | `#3DD68C` | 知ってる、完走通知 | bg.primary 比 10.08:1 (AAA) |
| `color.warning` | `#FFB851` | 知らない（unknown） | bg.primary 比 11.01:1 (AAA) |
| `color.danger` | `#FF6B6B` | 削除、エラー | bg.primary 比 6.81:1 (AAA) |
| `color.unseen` | `#C9518E` | **「気づいてない」専用色（独自仕様）** | bg.primary 比 4.55:1 (AA)、warning と色相で区別 |
| `color.unseen.fg` | `#E68FBE` | unseen の補助テキスト・小サイズ表示用（surface 上で AA 確保） | bg.primary 比 8.14:1 / surface.primary 比 7.03:1 (AAA) |
| `color.info` | `#5EA0FF` | 情報トースト、tooltip | accent と同値で OK |
| `color.overlay` | `rgba(0,0,0,0.6)` | モーダル背後の暗幕 | — |
| `color.training.bg` | `#000000` | **訓練画面専用背景**（純黒で集中度最大化） | — |
| `color.training.fg` | `#FFFFFF` | 訓練画面の文字 | 21:1 (AAA) |
| `color.training.fg.dim` | `#9AA1AC` | 訓練画面の小表示（速度・残時間） | 訓練 bg #000 比 8.07:1 (AAA) |

### 1.3 ライトモード

| トークン | 値 (hex) | 用途 | コントラスト |
|---|---|---|---|
| `color.bg.primary` | `#FAFBFC` | 画面背景 | 基準 |
| `color.bg.secondary` | `#F1F3F6` | サブ背景 | 基準 |
| `color.surface.primary` | `#FFFFFF` | カード | 基準 |
| `color.surface.elevated` | `#FFFFFF` + shadow | 浮き要素 | 基準 |
| `color.fg.primary` | `#0E1116` | 本文 | bg 比 18.25:1 (AAA) |
| `color.fg.secondary` | `#3A414C` | 補助 | bg 比 9.93:1 (AAA) |
| `color.fg.muted` | `#5C6470` | ヒント | bg 比 5.77:1 (AA) |
| `color.fg.disabled` | `#B8BFCC` | 無効 | — |
| `color.fg.inverse` | `#FFFFFF` | accent 上の文字 | 4.6:1 |
| `color.border.subtle` | `#E5E8EC` | カード境界 | — |
| `color.border.default` | `#CFD4DC` | 入力枠 | — |
| `color.border.focus` | `#1560C8` | フォーカスリング | bg 比 5.73:1（隣接背景比 3:1 を確保） |
| `color.accent.primary` | `#1560C8` | プライマリ CTA | bg 比 5.73:1 (AA) |
| `color.accent.secondary` | `#5840C0` | セカンダリ | bg 比 6.97:1 (AAA) |
| `color.success` | `#0E7A40` | known | bg 比 5.23:1 (AA) |
| `color.warning` | `#9C5A00` | unknown | bg 比 5.23:1 (AA) |
| `color.danger` | `#C12E2E` | 削除・エラー | bg 比 5.48:1 (AA) |
| `color.unseen` | `#A53670` | unseen 独自色 | bg 比 6.03:1 (AAA) |
| `color.info` | `#1560C8` | info | bg 比 5.73:1 (AA) |
| `color.overlay` | `rgba(15,17,22,0.45)` | 暗幕 | — |
| `color.training.bg` | `#FFFFFF` | 訓練背景（ライト時は白） | — |
| `color.training.fg` | `#0E1116` | 訓練文字 | 17.0:1 |
| `color.training.fg.dim` | `#5C6470` | 訓練小表示 | 訓練 bg #FFFFFF 比 5.98:1 (AA) |

> **重要**：訓練画面はライトモードでも輝度差を最大化する（純白 / 純黒）。これは訓練の集中度を優先する意図的判断。

### 1.4 unseen / unknown / known の視覚体系（独自仕様の核）

仕様書 機能 11 で「気づいてない」が「知らない」より一段階深い未習得であることを視覚化する。**色相 × 階調 × アイコン**の 3 軸：

| 状態 | 色（ダーク） | 色（ライト） | アイコン | 補助テキスト |
|---|---|---|---|---|
| **known** | `success` `#3DD68C` | `success` `#0E7A40` | チェック ✓ | 「知ってる」 |
| **unknown** | `warning` `#FFB851` | `warning` `#9C5A00` | ？ | 「知らない」 |
| **unseen** | `unseen` `#C9518E`（赤紫）／補助テキストは `unseen.fg` `#E68FBE` | `unseen` `#A53670` | `eye-off`（目に斜線、SVG または `Ionicons.eye-off`） | 「気づいてない」 |

意図的に **unseen を warning とは異なる色相（赤紫）**に配置することで「単に未知ではなく、認知すらできていない」ことを視覚的に表す。

---

## 2. タイポグラフィ

### 2.1 フォントファミリー方針

- **OS 標準フォントを優先**（ロード時間ゼロ・ネイティブ感）
  - iOS：San Francisco（system）
  - Android：Roboto / Noto Sans CJK JP
  - Web：`-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Noto Sans JP", sans-serif`
- **訓練画面のみ**、視認性の高い等幅寄りフォントを選択肢に（ただし v1 はシステムフォントで OK）
- 多言語化を見据え、`expo-google-fonts` を v2 で導入する余地を残すが v1 では不要

### 2.2 タイポトークン

| トークン | サイズ (sp) | 行高 | weight | 用途 |
|---|---|---|---|---|
| `type.display` | 32 | 40 | 700 | 訓練画面の文節（既定中サイズ）、サマリーの数値 |
| `type.h1` | 24 | 32 | 700 | 画面タイトル |
| `type.h2` | 20 | 28 | 600 | セクション見出し |
| `type.h3` | 17 | 24 | 600 | カード見出し |
| `type.body` | 15 | 22 | 400 | 本文 |
| `type.bodyStrong` | 15 | 22 | 600 | 強調本文（ボタン文字等） |
| `type.caption` | 13 | 18 | 400 | キャプション、ヒント |
| `type.micro` | 11 | 14 | 500 | 訓練画面の速度・残時間表示、バッジ |

### 2.3 訓練文用ダイナミックサイズ（機能 1 受け入れ基準：フォントサイズ S/M/L）

| 設定 | RSVP / チャンク | タキストスコープ |
|---|---|---|
| S | 24sp | 28sp |
| M（既定） | 32sp | 40sp |
| L | 44sp | 56sp |

行高は本文の 1.4 倍。文字間（letterSpacing）は 0。

---

## 3. スペーシング

8pt グリッドを基本に、4pt 微調整を許容。

| トークン | 値 |
|---|---|
| `space.xxs` | 2 |
| `space.xs` | 4 |
| `space.sm` | 8 |
| `space.md` | 12 |
| `space.lg` | 16 |
| `space.xl` | 24 |
| `space.2xl` | 32 |
| `space.3xl` | 48 |

### 3.1 レイアウト指針

- 画面端パディング：`space.lg` (16) ／ 小型端末（360px）でも `space.lg`
- カード内パディング：`space.lg` (16)
- リストアイテム間：`space.md` (12)
- セクション間：`space.xl` (24)
- セーフエリア：上下とも SafeAreaView でパディングを足す。下部 CTA はホームインジケーター回避のため `paddingBottom: insets.bottom + space.lg`

---

## 4. 角丸

| トークン | 値 |
|---|---|
| `radius.sm` | 6 |
| `radius.md` | 10 |
| `radius.lg` | 14 |
| `radius.xl` | 20 |
| `radius.pill` | 9999 |

- ボタン：`radius.md`（中サイズ）／ `radius.pill`（FAB、トグル）
- カード：`radius.lg`
- モーダル / Sheet：上端のみ `radius.xl`、下端 0

---

## 5. シャドウ／エレベーション

モバイルでは控えめに。ネイティブ `elevation` (Android) と `shadow` (iOS) を併記。

| トークン | iOS（shadow） | Android（elevation） | Web（box-shadow） | 用途 |
|---|---|---|---|---|
| `elev.0` | なし | 0 | none | 平坦 |
| `elev.1` | offset(0,1) blur 2 opacity .08 | 1 | `0 1px 2px rgba(0,0,0,.08)` | カード（ライトモード） |
| `elev.2` | offset(0,2) blur 6 opacity .12 | 3 | `0 2px 6px rgba(0,0,0,.12)` | モーダル、Toast |
| `elev.3` | offset(0,4) blur 12 opacity .16 | 6 | `0 4px 12px rgba(0,0,0,.16)` | FAB、ドロワー |

ダークモードではシャドウを弱め、`color.border.subtle` で境界を補助する。

---

## 6. アニメーション・モーション

### 6.1 デュレーション

| トークン | 値 (ms) | 用途 |
|---|---|---|
| `motion.fast` | 120 | プレス、ホバー |
| `motion.medium` | 220 | モーダル、シート |
| `motion.slow` | 360 | 画面遷移、グラフ描画 |

### 6.2 イージング

| トークン | 値 | 用途 |
|---|---|---|
| `motion.easeOut` | `cubic-bezier(0.16, 1, 0.3, 1)` | 入場 |
| `motion.easeIn` | `cubic-bezier(0.7, 0, 0.84, 0)` | 退場 |
| `motion.standard` | `cubic-bezier(0.2, 0, 0.2, 1)` | 標準 |
| `motion.linear` | `linear` | RSVP・カウントダウン・メトロノーム |

### 6.3 訓練アニメ実装方針（非機能 8.1）

- **react-native-reanimated v3** または `Animated` の `useNativeDriver: true`
- RSVP の文節切替は **opacity ＋ translateY 微小（4px）の `easeOut` 120ms**
- メタガイディングのバー進行は **`linear` 等速**（CPM 連動）
- 眼筋トレのターゲット移動は **`linear` 等速**（軌道は予計算）

### 6.4 reduce-motion 配慮

OS の reduce-motion 設定が ON の場合、`motion.fast` は 0ms に置換し、文節切替は `opacity` のみ（translate なし）。RSVP 等の必須アニメは維持（訓練の本質のため）するが、装飾アニメは無効化。

**v1.1 追加（機能 20）**：機能 20「視点追従英単語訓練」は本質的に高速アニメだが、`prefers-reduced-motion: reduce` 時は以下の配慮を入れる：

- 各パターンの軌道速度を **50% に減速**（眼筋負荷を下げて完走を優先）
- 軌跡節目での単語切替は**即時切替ではなく 60ms フェード**に置換（ターゲット文字列の点滅感を抑える）
- パターン切替時のターゲット位置リセットも 60ms フェードで滑らかに

ただしフレームレート目標 60fps は引き続き維持する。

### 6.5 機能 20 視点追従訓練のアニメトークン（v1.1 新規）

仕様書 機能 20 の高速移動向けに、専用トークンを定義する。これらは機能 20 の Runner 画面（Sprint 10 / 10.4）でのみ使用する。

| トークン | 値 | 用途 |
|---|---|---|
| `motion.tracking.linear` | `linear` | 上下 / 左右 / 4 角ジグザグの直線移動 |
| `motion.tracking.bezier` | `cubic-bezier(0.45, 0.05, 0.55, 0.95)` | 八の字 / 逆八の字（ベジェ滑らか） |
| `motion.tracking.bouncePeriod` | `200pt/sec`（基準速度） | 画面内バウンドの基準移動速度 |
| `motion.tracking.straightPeriod` | `0.8s` | 上下 / 左右の片道時間（端 → 端） |
| `motion.tracking.zigzagPeriod` | `1.0s` | 4 角ジグザグの 1 角 → 次の角の遷移時間 |
| `motion.tracking.figure8Period` | `3.0s` | 八の字 / 逆八の字の 1 周時間 |
| `motion.tracking.patternDuration` | `15s` | 各パターンの自動切替時間（仕様書固定） |
| `motion.tracking.flashOnSwitch` | `0ms`（既定） / `60ms`（reduce-motion 時） | 軌跡節目での単語切替フェード時間 |
| `motion.tracking.completionAnim` | `600ms` | 完走時の `🎯` 拡大アニメ |

> 上記の `Period` 値は推奨値。Generator は端末のリフレッシュレート（60Hz / 90Hz / 120Hz）に応じて滑らかさを保つよう調整可能。15 秒の `patternDuration` だけは仕様書 V3 で固定（変更不可）。

---

## 7. アイコン方針

- **`@expo/vector-icons`** をベース（`Ionicons` をデフォルトセット、`MaterialIcons` 補助）
- サイズトークン：`icon.xs` 16 / `icon.sm` 20 / `icon.md` 24 / `icon.lg` 32
- インタラクティブアイコンは必ず 44×44 のヒットエリアを確保
- 訓練画面の × ボタンは `Ionicons.close` 28pt、ヒットエリア 44×44

### 7.1 用途別マッピング（一部）

| 用途 | アイコン | 色 |
|---|---|---|
| 閉じる | `close` | fg.primary |
| 一時停止 | `pause` | accent |
| 再開 | `play` | accent |
| 設定 | `settings-outline` | fg.secondary |
| 進捗 | `stats-chart` | accent.secondary |
| 発音再生 | `volume-medium` | accent |
| 発音再生中 | `volume-high` | accent |
| 発音不可 | `volume-mute` | fg.disabled |
| 知ってる | `checkmark-circle` | success |
| 知らない | `help-circle` | warning |
| 気づいてない | `eye-off` | unseen |
| メトロノーム | `musical-notes` | fg.secondary |

---

## 8. アクセシビリティ基準

### 8.1 コントラスト

- 通常テキスト：最低 4.5:1（AA）、本文・見出しは 7:1（AAA）目標
- ラージテキスト（18sp 以上）：最低 3:1（AA）
- 非テキスト（アイコン・境界）：最低 3:1
- フォーカスリングは隣接背景に対して 3:1

### 8.2 タップ領域

- 最小 44×44 CSS px / dp
- アイコンが小さくてもヒットエリアを `hitSlop` で広げる

### 8.3 React Native a11y プロパティ

各インタラクティブ要素に：

```
accessible={true}
accessibilityLabel="開始"           // スクリーンリーダー向け
accessibilityHint="3 分のセッションを開始します" // 必要に応じ
accessibilityRole="button"
accessibilityState={{ disabled: false, selected: true }}
```

訓練画面の動的文節表示は `accessibilityElementsHidden` / `importantForAccessibility="no-hide-descendants"` で読み上げ対象から除外（v1 仕様、機能 8.2 と整合）。

### 8.4 フォーカス（PC / キーボード）

- フォーカスリング：`color.border.focus` の 2px 枠 + 2px オフセット
- Tab 順は視覚順序に一致
- モーダル開いたら focus trap、閉じたら呼び出し元に戻す
- esc キーでモーダル閉じる（Web）

### 8.5 スクリーンリーダー（最低限）

- 重要 CTA、設定、ナビゲーションは読み上げ可能
- 訓練画面の動的部分は除外（仕様）
- ライブリージョン（カウントダウン、トースト）は `accessibilityLiveRegion="polite"`

---

## 9. レスポンシブ／ブレークポイント

| 名 | 値 | 想定端末 |
|---|---|---|
| `bp.xs` | 0 | （フォールバック） |
| `bp.sm` | 360 | Android 小型（既定の最小） |
| `bp.md` | 375 | iPhone SE/12/13（基準） |
| `bp.lg` | 768 | タブレット縦 |
| `bp.xl` | 1280 | PC（Web） |

- **既定設計は 375pt**
- 360px で崩れないこと（Q&A・ヒント文の改行確認）
- 1280px ではコンテンツ幅を最大 480px に固定し、中央配置（モバイル UI を PC で間延びさせない）
- タブレットは「崩れない最低限」（v1）

### 9.1 セーフエリア

- iOS：`react-native-safe-area-context` の `SafeAreaView` または `useSafeAreaInsets`
- Android：ステータスバー高さは `StatusBar.currentHeight`
- ノッチ・ホームインジケーター・パンチホールを回避

---

## 10. 訓練画面のミニマル原則（独自仕様）

訓練中の UI 要素は以下のみに制限：

1. 画面中央：訓練文（RSVP の場合は文節、チャンクの場合は塊）
2. 画面上部右：× 終了ボタン（44×44）
3. 画面上部中央 or 下部：速度（CPM）/ 残り時間 / 進捗バーのいずれか 1 つを `type.micro` `color.training.fg.dim` で表示
4. 画面下部：メトロノーム ON/OFF アイコン（メトロノーム機能利用時のみ表示、44×44）

**禁止**：

- 装飾線、グラデーション
- 訓練と無関係な広告・通知
- 切替不可能な煩雑なヘッダー

タップ起点でのみ「一時停止オーバーレイ」を表示する（中央に「再開」ボタン）。

---

## 11. データ可視化（機能 15 進捗ダッシュボード）

- **ライブラリ方針**：`react-native-svg` ベースで自前描画 or `victory-native`。Web 互換性のため軽量自前実装を優先
- **カラーマッピング**：
  - CPM 折れ線：`color.accent.primary`
  - 単語 4 値棒グラフ：known=success / unknown=warning / unseen=unseen / 出会った合計=accent.secondary
- **空状態**：データ 0 件時は「まだデータがありません。最初のセッションを始めましょう」+ CTA「セッションを始める」
- **横スクロール**：直近 30 セッションを 1 画面に収める。スワイプで過去にスクロール

---

## 12. トーストとフィードバック

- **配置**：画面下部、SafeArea + `space.lg` 上
- **滞在**：3 秒（情報）/ 5 秒（警告・エラー）
- **アクセント**：success → `success`、エラー → `danger`、情報 → `info`
- **フォーカス**：トーストは focus を奪わない（既存操作を妨げない）

---

## 13. 国際化（v1 は日本語のみ）

- 文言はリソースキー化（`i18n.t("home.start")` 形式）
- 数値・日付は `Intl` 標準を利用
- v2 で英語化を見据え、テキスト文字列を直接ハードコードしない指針

---

## 14. デザインレビュー時のチェックリスト

新規画面/コンポーネントを設計するときは以下を確認：

- [ ] ダーク・ライト両方で AA 以上のコントラスト
- [ ] 360px / 375px / 1280px で崩れない
- [ ] タップ領域 44×44 確保
- [ ] 主要 CTA が画面下 1/3 に存在（モバイル）
- [ ] 全インタラクティブ要素に accessibilityLabel
- [ ] 状態（default / pressed / disabled / loading / error）が定義されている
- [ ] reduce-motion 配慮（**v1.1**：機能 20 では 6.4 に従って速度 50% 減 + 切替フェード 60ms）
- [ ] 訓練画面はミニマル原則に従う
- [ ] unseen は known/unknown と色相＋アイコンで区別
- [ ] **v1.1 追加**：機能 1 / 2 の訓練文に英単語が混入しない（V1）
- [ ] **v1.1 追加**：「続きから / 最初から」UI が前回読了位置の有無で適切に出し分けられる（V2）
- [ ] **v1.1 追加**：機能 6 の TargetMode 切替時に TOEIC レベル項目の出し分けが動作（V4）
- [ ] **v1.1 追加**：機能 20 の単語切替が時間ベースではなく軌跡節目同期になっている（V3）
- [ ] **v1.1 追加**：熟語（kind="idiom"）が単語と同じ UI で表示でき、長文（"in addition to" 等）でもカードが崩れない（V5）

---
