# RapidReading2 コンポーネントカタログ

> 本書は **共通コンポーネントの仕様**（API・状態・a11y・variant）を定義します。
> 全画面はここで定義されたコンポーネントを組合せて構成します。
> トークン名は `system.md` を参照。

---

## 目次

1. [Button](#1-button) — Primary / Secondary / Ghost / Danger / Icon / FAB
2. [Card](#2-card)
3. [ListItem](#3-listitem)
4. [TextInput / FormField](#4-textinput--formfield)
5. [Slider](#5-slider) — CPM / BPM など連続値
6. [Stepper](#6-stepper) — 50 / 10 刻み調整
7. [SegmentedControl](#7-segmentedcontrol) — タブ／択一
8. [ToggleSwitch](#8-toggleswitch)
9. [RadioGroup](#9-radiogroup) — 3 択以上
10. [ProgressBar](#10-progressbar) — 直線・円形
11. [CountdownDisplay](#11-countdowndisplay)
12. [AppHeader](#12-appheader)
13. [TabBar](#13-tabbar) — ボトムナビ
14. [Modal / Sheet](#14-modal--sheet)
15. [Toast / Snackbar](#15-toast--snackbar)
16. [EmptyState](#16-emptystate)
17. [LoadingIndicator](#17-loadingindicator)
18. [PronounceButton](#18-pronouncebutton) — 機能 18
19. [WordReviewChoice](#19-wordreviewchoice) — 機能 11 専用 3 択
20. [SessionMethodCard](#20-sessionmethodcard) — 機能 12 訓練手法カード
21. [PresetCard](#21-presetcard) — 機能 13
22. [HighlightedText](#22-highlightedtext) — 機能 5・訓練文中の単語強調
23. [Chip / Badge](#23-chip--badge)
24. [LineChart / BarChart](#24-linechart--barchart) — 機能 15
25. [TargetModeSelector](#25-targetmodeselector) — **v1.1 新規**、機能 6 / 機能 20 のターゲット種別選択
26. [ResumeFromCard](#26-resumefromcard) — **v1.1 新規**、機能 1 / 機能 2 の「続きから / 最初から」選択
27. [VocabKindSelector](#27-vocabkindselector) — **v1.1 新規**、機能 20 の出題対象（単語 / 熟語 / 両方）選択
28. [MiniProgressBar](#28-miniprogressbar) — **v1.1 新規**、ResumeFromCard・サンプル文 Sheet 内の既読率小バー

---

## 1. Button

### 1.1 Variant

| variant | 用途 | 背景 | 文字 | 枠 |
|---|---|---|---|---|
| `primary` | 主要 CTA（開始 / 保存） | `accent.primary` | `fg.inverse` | none |
| `secondary` | 副次 CTA（戻る / キャンセル） | `surface.primary` | `accent.primary` | `border.default` 1px |
| `ghost` | テキストリンク的 | transparent | `accent.primary` | none |
| `danger` | 削除・破壊的操作 | `danger` | `fg.inverse` | none |
| `success` | 完了系 | `success` | `fg.inverse` | none |

### 1.2 Size

| size | height | padding-h | font | 用途 |
|---|---|---|---|---|
| `sm` | 36 | 12 | `bodyStrong` 13sp | リスト内アクション |
| `md` (既定) | 44 | 16 | `bodyStrong` 15sp | 一般 |
| `lg` | 52 | 20 | `bodyStrong` 17sp | 主要 CTA、ホーム画面 |

### 1.3 状態

- `default`：上記
- `pressed`：背景を 8% 暗く（ライト時は `accent.primary` を 10% 暗く）、scale 0.98（120ms）
- `disabled`：opacity 0.4、`accessibilityState.disabled = true`
- `loading`：右側に小スピナー、文字は維持、押下不可

### 1.4 a11y

```
accessibilityRole="button"
accessibilityLabel="開始"
accessibilityState={{ disabled, busy: loading }}
hitSlop={{ top: 4, bottom: 4, left: 4, right: 4 }}  // タップ領域 44 確保
```

### 1.5 IconButton

アイコンのみのボタン。常に 44×44。`accessibilityLabel` 必須。

### 1.6 FAB（Floating Action Button）

- size：56×56、`radius.pill`、`elev.3`
- 右下、SafeArea から `space.lg` オフセット
- ホーム画面の「セッション開始」など主要動線で使用

---

## 2. Card

```
[Card]
 ┌──────────────────────────────┐
 │ <内容>                         │
 │                                │
 └──────────────────────────────┘
```

| プロパティ | 値 |
|---|---|
| 背景 | `surface.primary` |
| 角丸 | `radius.lg` |
| パディング | `space.lg` |
| シャドウ | `elev.1`（ライト）／ `border.subtle` 1px（ダーク） |
| pressed（タップ可の場合） | scale 0.99、opacity 0.95 |

### 2.1 状態

- `interactive=true` のとき pressed 状態を持つ
- `selected=true` のとき左 4px の `accent.primary` バー

---

## 3. ListItem

```
 ┌──────────────────────────────┐
 │ [icon] タイトル              ▷ │
 │        サブテキスト              │
 └──────────────────────────────┘
```

| プロパティ | 値 |
|---|---|
| 高さ | 最小 56（タップ領域 44 + 上下余白） |
| 左右パディング | `space.lg` |
| 区切り線 | 下端 1px `border.subtle` |
| 右端 | chevron アイコン or トグル or バッジ |

### 3.1 状態

- `pressed`：背景 `bg.secondary`
- `disabled`：opacity 0.4

---

## 4. TextInput / FormField

```
ラベル
┌──────────────────────────────┐
│ プレースホルダ                  │
└──────────────────────────────┘
ヒントまたはエラー
```

| プロパティ | 値 |
|---|---|
| 高さ | 48 |
| パディング | `space.md` |
| 角丸 | `radius.md` |
| 枠 | 1px `border.default` |
| focus | 枠 2px `border.focus`、shadow `elev.1` |
| error | 枠 `danger`、ヒント色 `danger` |

a11y：`accessibilityLabel`（ラベル相当）、`accessibilityHint`（ヒント）。

---

## 5. Slider

CPM（150〜900）、BPM（60〜240）、音量（0〜100）など連続値の入力。

```
150 ●━━━━━━━━━━━━━━━━━━━━━ 900
                ▲
              300
```

| 要素 | 値 |
|---|---|
| トラック | 4px、`border.default` |
| アクティブトラック | 4px、`accent.primary` |
| つまみ | 24×24、`radius.pill`、`accent.primary`、shadow `elev.2` |
| ヒットエリア | 上下 +20px |

### 5.1 a11y

`accessibilityRole="adjustable"`、`accessibilityValue={{ min, max, now, text: "300 CPM" }}`、上下フリックで増減。

---

## 6. Stepper

`[ - ]  300  [ + ]` — 50 刻みなど離散調整に。

| 要素 | 値 |
|---|---|
| ボタン | 44×44、`radius.md`、`surface.primary` |
| 中央表示 | `bodyStrong` 17sp、最小幅 64 |
| disabled | min/max 到達時、ボタンが `fg.disabled` に |

a11y：各ボタンに `accessibilityLabel="増やす" / "減らす"`、現在値を `accessibilityValue.text` で読み上げ。

---

## 7. SegmentedControl

```
[  ダーク  ][  ライト  ][  システム  ]
```

| 要素 | 値 |
|---|---|
| 高さ | 36 |
| 角丸 | `radius.md` |
| 背景 | `bg.secondary` |
| 選択中セグメント | `surface.primary`、`elev.1` |
| 文字 | 選択中 `fg.primary`、非選択 `fg.secondary` |

a11y：`accessibilityRole="tablist"`、各タブ `accessibilityState={{ selected }}`。

---

## 8. ToggleSwitch

iOS 風スイッチ。RN 標準 `Switch` を `accent.primary` で着色。

a11y：`accessibilityRole="switch"`、`accessibilityState.checked`。

---

## 9. RadioGroup

```
○ 〜500（基礎）
● 500〜700（中級）
○ 700〜900（上級）
○ 900〜（最上級）
○ 全レベル
```

| 要素 | 値 |
|---|---|
| 各オプション高 | 56 |
| 円 | 24×24、選択時に `accent.primary` の中円 |

a11y：`accessibilityRole="radio"`、`accessibilityState.selected`。

---

## 10. ProgressBar

### 10.1 Linear

```
[████████████████░░░░░░░░░░░░] 60%
```

| 要素 | 値 |
|---|---|
| 高さ | 6（既定）/ 8（強調） |
| 背景 | `border.subtle` |
| バー | `accent.primary` |
| 角丸 | `radius.pill` |

### 10.2 Circular

カウントダウン・残時間に使用。直径 64、ストローク 4。

a11y：`accessibilityRole="progressbar"`、`accessibilityValue={{ min:0, max:100, now }}`。

---

## 11. CountdownDisplay

訓練開始前のカウントダウン（3, 2, 1）。

```
   ┌───────┐
   │   3   │  ← 大きく中央表示
   └───────┘
```

- 数字：96sp、`fg.primary`
- 各 1 秒、`type.display` ＋ scale 1.0 → 0.6 + opacity 1 → 0（`motion.medium`）でフェード
- 3 → 2 → 1 → 「スタート！」と推移
- a11y：`accessibilityLiveRegion="polite"`、各数字を読み上げ

---

## 12. AppHeader

```
 ┌──────────────────────────────┐
 │ ← ホーム                ⚙ ⓘ │
 └──────────────────────────────┘
```

| 要素 | 値 |
|---|---|
| 高さ | 56（content）+ SafeArea top |
| 背景 | `bg.primary`（透過なし）|
| タイトル | `h2` 20sp、中央寄せまたは左寄せ |
| 戻るボタン | 左、44×44、`Ionicons.chevron-back` |
| アクション | 右、各 44×44 |

a11y：戻るボタン `accessibilityLabel="戻る"`。

---

## 13. TabBar（ボトムナビ）

```
 ┌──────────────────────────────┐
 │  🏠       📊      ⚙          │
 │ ホーム   進捗    設定          │
 └──────────────────────────────┘
```

| 要素 | 値 |
|---|---|
| 高さ | 56 + SafeArea bottom |
| 背景 | `surface.primary`、上端 `border.subtle` 1px |
| アクティブ色 | `accent.primary` |
| 非アクティブ色 | `fg.secondary` |
| ラベル | `caption` 13sp |

タブ：`ホーム` / `進捗` / `設定`（3 タブ構成）。

a11y：各タブ `accessibilityRole="tab"`、`accessibilityState.selected`。

---

## 14. Modal / Sheet

### 14.1 Modal（中央表示）

確認ダイアログ等。

```
   ┌──────────────────────┐
   │ 上書きしますか？        │
   │                       │
   │ JSON データを既存と   │
   │ 上書きします。         │
   │                       │
   │ [キャンセル] [上書き] │
   └──────────────────────┘
```

| 要素 | 値 |
|---|---|
| 幅 | 画面幅 - `space.xl` * 2、最大 360 |
| 角丸 | `radius.xl` |
| 背景 | `surface.elevated` |
| 暗幕 | `color.overlay` |
| 入場 | scale 0.96 → 1、opacity 0 → 1、`motion.medium` |

### 14.2 Sheet（下端 modal）

設定詳細・パラメータ調整に。下端から上にスライド。

```
        ┃ ← ハンドル
   ┌──────────────────────────────┐
   │ チャンクサイズを選択         │
   │ ──────────────────────       │
   │ ○ 2 文節                     │
   │ ● 3 文節                     │
   │ ○ 4 文節                     │
   │ ○ 5 文節                     │
   │ ──────────────────────       │
   │ [   完了   ]                  │
   └──────────────────────────────┘
```

| 要素 | 値 |
|---|---|
| 角丸 | 上端 `radius.xl`、下端 0 |
| ハンドル | 36×4、`radius.pill`、`fg.muted` |
| 高さ | コンテンツ依存、最大画面 80% |
| ドラッグ | 下方向にドラッグで閉じる |

a11y：focus trap、`accessibilityViewIsModal={true}`、Esc / 戻るで閉じる。

---

## 15. Toast / Snackbar

| 要素 | 値 |
|---|---|
| 配置 | 画面下、SafeArea + `space.lg` |
| 高さ | 最小 48 |
| 背景 | success → `success` / warning → `warning` / danger → `danger` / info → `surface.elevated` |
| 文字 | `fg.inverse`（カラー時）/ `fg.primary`（info） |
| 滞在 | 3 秒（情報）/ 5 秒（警告） |

a11y：`accessibilityLiveRegion="polite"`。

---

## 16. EmptyState

```
        ┌────┐
        │ 📊 │
        └────┘
   まだデータがありません

  最初のセッションを始めて
   進捗を記録しましょう

   [  セッションを始める  ]
```

- 中央配置、上下マージン `space.3xl`
- アイコン 64×64、`fg.muted`
- 見出し `h3`、説明 `body` `fg.secondary`
- CTA は任意

---

## 17. LoadingIndicator

- スピナー：`ActivityIndicator` size large、color `accent.primary`
- 全画面ロード：背景 `bg.primary`、中央スピナー + テキスト
- インライン：行内 16×16 スピナー

---

## 18. PronounceButton（機能 18）

```
[ 🔊 ]    ← idle
[ 🔉 ]    ← playing（アイコン僅かにアニメ）
[ 🔇 ]    ← unavailable（disabled、ヒント表示）
```

| 状態 | アイコン | 色 | 挙動 |
|---|---|---|---|
| `idle` | volume-medium | `accent.primary` | タップで発音再生（`SpeakAdapter.speak`） |
| `playing` | volume-high | `accent.primary` + 微小なパルス | 別ボタンタップで `cancel()` → 新しい再生 |
| `unavailable` | volume-mute | `fg.disabled` | タップ不可、長押しで「再生不可」トースト |

サイズ：44×44 ヒットエリア、視覚的アイコン 24×24。

a11y：
- `accessibilityRole="button"`
- `accessibilityLabel={`${word} の発音を再生`}`
- 不可時 `accessibilityHint="この環境では発音再生に対応していません"`、`accessibilityState.disabled = true`

---

## 19. WordReviewChoice（機能 11、独自仕様の核）

訓練後 3 択レビュー画面の中核コンポーネント。**unseen を視覚的に区別する独自設計**。

### 19.1 レイアウト（縦積み既定）

```
 ┌──────────────────────────────┐
 │  abandon                  🔊 │
 │  動詞 / 〜を捨てる            │
 └──────────────────────────────┘

 ┌──────────────────────────────┐
 │ ✓ 知ってる                    │  ← success 系、最上部（ポジティブ）
 └──────────────────────────────┘
 ┌──────────────────────────────┐
 │ ? 知らない                    │  ← warning 系
 └──────────────────────────────┘
 ┌──────────────────────────────┐
 │ [eye-off] 気づいてない         │  ← unseen 専用色（赤紫）、左アイコン = 目に斜線
 │           一段階深い未習得     │  ← 補助テキストは改行（display: block 必須）
 └──────────────────────────────┘
```

**ラベルと補助テキストは必ず改行する**。ASCII モックアップの 2 行構成を実装でも忠実に再現するため、ラベル `<Text>` と補助テキスト `<Text>` は別要素として縦積みする（Web 模倣 HTML では `display: block`）。

#### HTML 構造例（Web mockup / RN 実装の参照）

```html
<button class="choice-btn choice-unseen" aria-label="気づいてない、一段階深い未習得">
  <span class="icon" aria-hidden="true">
    <!-- Ionicons.eye-off の SVG 化、currentColor 継承 -->
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"
         stroke-linecap="round" stroke-linejoin="round">
      <path d="M2 12s3.5-6 10-6c2.2 0 4.1.7 5.7 1.6"/>
      <path d="M22 12s-3.5 6-10 6c-2.2 0-4.1-.7-5.7-1.6"/>
      <circle cx="12" cy="12" r="3"/>
      <line x1="3" y1="21" x2="21" y2="3"/>
    </svg>
  </span>
  <span class="text">                 <!-- display: block -->
    <span class="label">気づいてない</span>      <!-- display: block -->
    <span class="sublabel">一段階深い未習得</span> <!-- display: block, color: unseen.fg -->
  </span>
</button>
```

RN 実装では `@expo/vector-icons` の `Ionicons` から `name="eye-off"` を読み込み、`color={token.color.unseen}` を渡す。

### 19.2 視覚仕様

| ボタン | 既定状態 | pressed | 補足 |
|---|---|---|---|
| 知ってる | 枠 `success` 1.5px、文字 `success`、左に `Ionicons.checkmark-circle`（SVG `circle` + `polyline`） | 背景 `success` 10%、文字維持 | アイコン 24、文字 `bodyStrong` |
| 知らない | 枠 `warning` 1.5px、文字 `warning`、左に `Ionicons.help-circle` | 背景 `warning` 10% | 同上 |
| 気づいてない | 枠 `unseen` 1.5px、文字 `unseen`、左に `Ionicons.eye-off`（目に斜線、SVG では `<path>` の目輪郭 + `<circle>` 瞳 + `<line>` 斜線で表現）、**補助テキスト「一段階深い未習得」を `caption` で内包**（色は `unseen.fg`、改行表示） | 背景 `unseen` 10% | **意図的に他 2 つよりやや濃い面積比**にする |

### 19.3 階調の独自表現

3 択の心理的距離を**ボタン高**でも表現：

- 知ってる：高さ 60（軽い）
- 知らない：高さ 60
- 気づいてない：高さ 72（補助テキスト分高い、認知負荷が高いことを面積で示す）

### 19.4 配置（モバイル既定）

縦積み。上から「知ってる → 知らない → 気づいてない」の順。

- ポジティブ → ネガティブ → 最深ネガティブの心理的階段
- サムリーチ：3 つとも親指範囲に入るように画面下半分に配置（上に単語、下に 3 択）

### 19.5 a11y

```
accessibilityRole="button"
accessibilityLabel="知ってる"
accessibilityHint="この単語を知っている場合に選択"

accessibilityLabel="知らない"
accessibilityHint="この単語を知らない場合に選択"

accessibilityLabel="気づいてない、一段階深い未習得"
accessibilityHint="単語が表示されていたことすら気づかなかった場合に選択。知らないより一段階深い未習得として記録されます"
```

unseen の `accessibilityLabel` は **screens.md と一致させ「気づいてない、一段階深い未習得」とする**。スクリーンリーダーで unseen の意味を明示的に伝える。

---

## 20. SessionMethodCard（機能 12）

訓練手法カード。ホームの「自由組み立て」リスト要素。

```
 ┌──────────────────────────────┐
 │ 📖 RSVP（高速逐次表示）        │
 │ 文節を中央に高速フラッシュ      │
 │ デフォルト 300 CPM             │
 │                          [追加] │
 └──────────────────────────────┘
```

- 高さ：100〜120
- 左：手法アイコン、右：[追加] Button sm（既に追加済みなら [パラメータ] / [削除]）
- 既に追加された場合の枠強調：`selected=true`（左 4px `accent.primary` バー）

---

## 21. PresetCard（機能 13）

プリセットセッション専用カード。ホーム画面で目立つ。

```
 ┌──────────────────────────────┐
 │ 3分お試し                     │
 │ 眼筋 → RSVP → レビュー        │
 │ 約 3 分                        │
 │                          [▶開始] │
 └──────────────────────────────┘
```

- 高さ：120
- 背景：グラデーション可（accent → accent.secondary、ダークモードでは控えめに）
- 主 CTA は内蔵 [開始] ボタン
- タップで詳細 Sheet を開いて確認後開始も可

---

## 22. HighlightedText

訓練文中で英単語を強調表示するコンポーネント。

- ターゲット単語：背景 `accent.primary` 20% + 下線 `accent.primary`
- 通常テキスト：`color.training.fg`
- RSVP の中央表示で、対象単語のみ色を変える（`accent.primary` 文字色 + bold）
- チャンク表示で塊の中に対象単語が含まれる場合、当該単語のみハイライト

---

## 23. Chip / Badge

```
[ TOEIC 700-900 ]   [ unseen 12 ]
```

- 高さ：24
- パディング：左右 `space.sm`
- 角丸：`radius.pill`
- フォント：`micro` 11sp / `caption` 13sp
- バリアント：`info` / `success` / `warning` / `danger` / `unseen` / `neutral`

---

## 24. LineChart / BarChart（機能 15）

### 24.1 LineChart（CPM 折れ線）

```
CPM
 400 ┤        ╭─●
 350 ┤   ╭─●──╯
 300 ┤●──╯
     └────────────
      1  10  20 30
       (セッション)
```

| 要素 | 値 |
|---|---|
| 線 | 2px、`accent.primary` |
| 点 | 6×6、`accent.primary` |
| 軸 | 1px、`border.subtle` |
| ラベル | `caption` 13sp、`fg.muted` |
| 横スクロール | 30 件超で横スクロール、フリック動作 |
| 空状態 | EmptyState を内包 |

a11y：折れ線全体に `accessibilityLabel="直近 30 セッションの平均 CPM の推移、最新 380 CPM"`、各点は `accessibilityElementsHidden`。

### 24.2 BarChart（単語 4 値）

```
出会った  ████████████████ 124
知ってる  ██████ 48
知らない  ████████ 62
気づかなかった ██ 14
```

- 横棒、ラベル左、数値右
- 色：accent.secondary / success / warning / unseen
- 凡例不要（ラベル兼）

---

## 25. TargetModeSelector（v1.1 新規）

機能 6 眼筋トレ Setup（v1.1 拡張）/ 機能 20 視点追従訓練 Setup で使用する「ターゲット種別」3 択選択コンポーネント。SegmentedControl（コンポーネント 7）をベースに、各セグメントに**アイコン + ラベル**を含む拡張版。

### 25.1 構造

```
[ ●  マーク ][ Aa  英単語 ][ Aa+  英熟語 ]
```

| プロパティ | 型 / 値 |
|---|---|
| `value` | `"mark" \| "word" \| "idiom"` |
| `onChange` | `(value) => void` |
| `disabledModes?` | `Array<"mark" \| "word" \| "idiom">`（機能 20 では `mark` を `disabledModes: ["mark"]` で常時非表示 / disabled） |

### 25.2 視覚

| value | アイコン | ラベル | アイコン色 |
|---|---|---|---|
| `mark` | `●`（直径 12） | マーク | `accent.primary` |
| `word` | `Aa` | 英単語 | `accent.primary` |
| `idiom` | `Aa+` | 英熟語 | `accent.primary`（`+` 記号で熟語の「複合性」を暗示） |

- セグメント高さ：48
- 選択中：背景 `accent.primary` 8% + アイコン・テキスト `accent.primary` + 太字
- 非選択：背景 `surface.primary` + アイコン・テキスト `fg.secondary`

### 25.3 状態

- `default` / `selected` / `disabled`（disabledModes に含まれる場合、opacity 0.4、押下無効）

### 25.4 a11y

```
accessibilityRole="tablist"
// 各セグメント
accessibilityRole="tab"
accessibilityState={{ selected: value === segValue }}
accessibilityLabel="英単語、TOEIC レベル別の英単語をターゲットに表示"
accessibilityHint="このモードでは訓練後にレビュー画面が表示されます"
```

### 25.5 利用箇所

- 機能 6（眼筋トレ）Setup 画面（Sprint 6 / 6.1、v1.1 拡張）
- 機能 20（視点追従訓練）では使わず、代わりに 27 VocabKindSelector を使う（kind: "word"|"idiom"|"any"、マーク非対応）

---

## 26. ResumeFromCard（v1.1 新規）

機能 1（RSVP）/ 機能 2（チャンク読み）の Setup 画面で、選択した作品に**前回の読了位置がある**場合に表示するカード。「続きから」「最初から」の 2 択を提示する。

### 26.1 構造

```
 ┌──────────────────────────────┐
 │ 続きから（位置 12,340 / 92,400 文字）│ ← ヘッダー、type.body
 │  ━━━━━━●━━━━━━━━━━━ 13% │ ← MiniProgressBar（28 参照）
 │              [▶ 続きから読む] │ ← Button primary md（既定 CTA）
 │              [↺ 最初から]    │ ← Button ghost md（副次）
 └──────────────────────────────┘
```

| プロパティ | 型 / 値 |
|---|---|
| `textId` | `string`（作品 ID） |
| `currentPosition` | `number`（文字位置） |
| `totalLength` | `number`（作品の総文字数） |
| `onResume` | `() => void`（続きから） |
| `onRestart` | `() => void`（最初から） |

### 26.2 視覚

| 要素 | 値 |
|---|---|
| カード背景 | `surface.primary` |
| カード角丸 | `radius.lg` |
| カードパディング | `space.lg` |
| ヘッダー | `type.body` 15sp、`fg.primary`、「続きから（位置 X / Y 文字）」 |
| MiniProgressBar | `space.sm` 上下マージン |
| 続きから Button | `primary` `md`、左にアイコン `play`、ラベル「続きから読む」 |
| 最初から Button | `ghost` `md`、左にアイコン `refresh-circle`、ラベル「最初から」 |
| ボタン間スペース | `space.sm` |

### 26.3 表示条件

- `currentPosition > 0` のときのみ ResumeFromCard を表示
- `currentPosition === 0` または該当 textId のキーが `Settings.readingPositions` に無い場合は **非表示**（Setup 画面の「開始する」ボタンが「最初から」相当として動作する）

### 26.4 a11y

```
// カード全体
accessibilityRole="region"
accessibilityLabel="坊っちゃんの読了状況、12340 文字目、13 パーセント完了"

// 「続きから」ボタン
accessibilityLabel="坊っちゃんを 12340 文字目から続けて読む"
accessibilityHint="前回終了した位置から訓練を再開します"

// 「最初から」ボタン
accessibilityLabel="坊っちゃんを最初から読み直す"
accessibilityHint="前回の位置を破棄して、作品の冒頭から開始します"
```

### 26.5 利用箇所

- 機能 1 Setup（Sprint 3 / 3.1、v1.1 改修）
- 機能 2 Setup（Sprint 4 / 4.1、v1.1 改修）

---

## 27. VocabKindSelector（v1.1 新規）

機能 20 視点追従訓練 Setup で使用する「出題対象」3 択。25 TargetModeSelector と似ているが「マーク」を持たず、`kind: "word"|"idiom"|"any"` の 3 値（vocabulary Public API のフィルタオプションと一致）。

### 27.1 構造

```
[ Aa  単語 ][ Aa+  熟語 ][ Aa Aa+  両方 ]
```

| プロパティ | 型 / 値 |
|---|---|
| `value` | `"word" \| "idiom" \| "any"` |
| `onChange` | `(value) => void` |
| `helperText?` | `string`（条件表示の説明文、例：「両方を出題対象にします。」） |

### 27.2 視覚

| value | アイコン | ラベル |
|---|---|---|
| `word` | `Aa` | 単語 |
| `idiom` | `Aa+` | 熟語 |
| `any` | `Aa Aa+` | 両方 |

- 25 TargetModeSelector と同じ高さ・色・選択挙動

### 27.3 状態

- `default` / `selected`（既定 `any`）

### 27.4 a11y

```
accessibilityRole="tablist"
// 各セグメント
accessibilityLabel="両方を出題対象、単語と熟語をミックスで出題"
accessibilityHint="設定中の TOEIC レベルから、単語と熟語の両方が出題されます"
```

### 27.5 利用箇所

- 機能 20 Setup（Sprint 10 / 10.2）

---

## 28. MiniProgressBar（v1.1 新規）

ResumeFromCard / サンプル文 Sheet などで使う、小さな既読率インジケータ。LinearProgress（コンポーネント 10 ProgressBar）の縮小版。

### 28.1 構造

```
 ━━━━━━●━━━━━━━━━━━━━ 13%
```

| プロパティ | 型 / 値 |
|---|---|
| `value` | `number`（0〜1） |
| `showPercent?` | `boolean`（既定 true） |
| `width?` | `number`（既定 親要素いっぱい） |

### 28.2 視覚

| 要素 | 値 |
|---|---|
| トラック高さ | 4px |
| トラック色 | `border.subtle` |
| 進捗色 | `accent.primary` |
| パーセントテキスト | `type.caption` 13sp、`fg.secondary`、右端に表示 |
| 角丸 | `radius.pill`（両端丸） |

### 28.3 a11y

- `accessibilityRole="progressbar"`、`accessibilityValue.now=value*100`、`accessibilityValue.text="13 パーセント完了"`
- 親要素（ListItem 等）の SR ラベルに包含されていれば、自身の SR は冗長として無効化可

### 28.4 利用箇所

- 26 ResumeFromCard 内
- 機能 1 / 2 Sample Sheet（Sprint 3 / 3.1 改修）の各作品行
- 9.6 設定 / データ管理の読了位置リスト

---

## 29. その他のスニペット

### 29.1 セーフエリアラッパー

```jsx
<SafeAreaView edges={['top','bottom','left','right']} style={{ backgroundColor: token.color.bg.primary, flex:1 }}>
  ...
</SafeAreaView>
```

### 29.2 主要 CTA の配置パターン

```
 ┌──────────────────────────────┐
 │ ヘッダー                       │
 │                                │
 │ コンテンツ（スクロール可）      │
 │                                │
 │                                │
 ├──────────────────────────────┤
 │ [    主要 CTA  最大幅       ] │  ← 画面下、SafeArea + space.lg
 └──────────────────────────────┘
```

### 29.3 訓練画面の最小スケルトン

```
 ┌──────────────────────────────┐
 │                            ×  │  ← 上右、44×44
 │                                │
 │                                │
 │                                │
 │            訓練文              │  ← 中央
 │                                │
 │                                │
 │                                │
 │           300 CPM              │  ← 下中央 micro
 │            🎵 OFF              │  ← メトロノーム時のみ表示
 └──────────────────────────────┘
```

---
