/**
 * WordReviewChoice — components.md セクション 19 + screens.md 5.3（独自仕様の核）
 *
 * 訓練後の 3 択レビュー UI コンポーネント。
 *   1. 「知ってる」（known）→ success 系、高さ 60
 *   2. 「知らない」（unknown）→ warning 系、高さ 60
 *   3. 「気づいてない」（unseen）→ unseen 系、高さ 72、補助テキスト「一段階深い未習得」
 *
 * unseen の 4 軸表現：
 *   - **色**：theme.colors.unseen / unseenFg
 *   - **面積**：高さ 72（他 60）+ 枠 2px（他 1.5px）
 *   - **アイコン**：目に斜線（インライン SVG を react-native-svg なしで再現するため
 *     「目絵文字 + 斜線」をテキストで表現するか、Unicode "🚫"+「目」で代替）
 *     → react-native-svg は未導入のため、`U+1F441 U+200D U+1F5E8` のような
 *       合成は安定性に欠ける。ここでは Unicode "👁" + 「斜線」二重構造で再現。
 *       具体的には、「👁」絵文字に重ねて `╳` 罫線を absolute で重ねる。
 *   - **補助テキスト**：「一段階深い未習得」を別 Text 要素で改行表示（unseenFg 色）
 */

import React from 'react';
import {
  Pressable,
  type PressableStateCallbackType,
  StyleSheet,
  Text,
  View,
  type StyleProp,
  type ViewStyle,
} from 'react-native';

import { useTheme } from '@/theme';
import type { ResponseValue } from '@/modules/vocabulary';

export interface WordReviewChoiceProps {
  /** いずれかの選択でコールバックされる。 */
  onSelect: (response: ResponseValue) => void;
  /** 全体の testID プレフィックス。各ボタンに `-known` `-unknown` `-unseen` が付く。 */
  testIDPrefix?: string;
  disabled?: boolean;
  /** 縦並びの間隔調整（screens.md 5.3 既定）。 */
  gap?: number;
}

interface ChoiceButtonProps {
  label: string;
  sublabel?: string;
  iconRenderer: (color: string) => React.ReactNode;
  borderColor: string;
  textColor: string;
  pressedBgColor: string;
  height: number;
  borderWidth: number;
  accessibilityLabel: string;
  accessibilityHint?: string;
  onPress: () => void;
  testID?: string;
  disabled?: boolean;
  /** unseen 用：sublabel の色（surface 上で AA 確保のため別色 unseenFg）。 */
  sublabelColor?: string;
}

function ChoiceButton(props: ChoiceButtonProps): React.ReactElement {
  const {
    label,
    sublabel,
    iconRenderer,
    borderColor,
    textColor,
    pressedBgColor,
    height,
    borderWidth,
    accessibilityLabel,
    accessibilityHint,
    onPress,
    testID,
    disabled,
    sublabelColor,
  } = props;
  const { theme } = useTheme();

  const containerStyle = (state: PressableStateCallbackType): StyleProp<ViewStyle> => [
    styles.btn,
    {
      height,
      borderRadius: theme.radius.md,
      borderColor,
      borderWidth,
      paddingHorizontal: theme.spacing.lg,
      backgroundColor: state.pressed && !disabled ? pressedBgColor : 'transparent',
      opacity: disabled ? 0.4 : 1,
    },
    // RN 0.81 (Fabric) は style.transform=undefined を null 化して落ちるので、
    // 押下時のみ transform を持つサブスタイルを差し込む。
    state.pressed && !disabled ? styles.pressed : null,
  ];

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      accessibilityHint={accessibilityHint}
      accessibilityState={{ disabled }}
      onPress={disabled ? undefined : onPress}
      disabled={disabled}
      testID={testID}
      hitSlop={{ top: 4, bottom: 4, left: 4, right: 4 }}
      style={containerStyle}
    >
      <View style={styles.row} pointerEvents="none">
        <View style={styles.iconWrap}>{iconRenderer(textColor)}</View>
        <View style={styles.textWrap}>
          <Text
            style={{
              color: textColor,
              fontSize: theme.typography.bodyStrong.size,
              lineHeight: Math.round(theme.typography.bodyStrong.size * 1.2),
              fontWeight: '600',
            }}
          >
            {label}
          </Text>
          {sublabel ? (
            <Text
              testID={testID ? `${testID}-sublabel` : undefined}
              style={{
                color: sublabelColor ?? textColor,
                fontSize: 12,
                lineHeight: 14,
                marginTop: 4,
              }}
            >
              {sublabel}
            </Text>
          ) : null}
        </View>
      </View>
    </Pressable>
  );
}

/** チェック付き丸（knownのアイコン）。絵文字代替で確実に描画。 */
function KnownIcon(_color: string): React.ReactElement {
  return (
    <Text aria-hidden style={iconStyles.text}>
      ✓
    </Text>
  );
}

/** ？マーク付き丸（unknown）。 */
function UnknownIcon(_color: string): React.ReactElement {
  return (
    <Text aria-hidden style={iconStyles.text}>
      ?
    </Text>
  );
}

/**
 * 「目に斜線」アイコン（unseen の独自表現）。
 *
 * react-native-svg を未導入のため、Unicode 文字の組合せで「目に斜線」を表現：
 *   👁 を表示 + その上に「╳」相当の斜線を絶対配置で重ねる。
 *
 * mockups/review-3choice.html の SVG（目輪郭 + 瞳 + 斜線）と
 * 視覚的等価ではないが、「目に斜線」のメタファは伝わる。
 * Sprint 8 で react-native-svg を入れたら忠実な SVG に差し替え可。
 */
function UnseenIcon(color: string): React.ReactElement {
  return (
    <View style={iconStyles.unseenContainer}>
      <Text aria-hidden style={[iconStyles.text, { color }]}>
        👁
      </Text>
      <Text
        aria-hidden
        style={[
          iconStyles.text,
          iconStyles.slashOverlay,
          { color },
        ]}
      >
        ／
      </Text>
    </View>
  );
}

export function WordReviewChoice(props: WordReviewChoiceProps): React.ReactElement {
  const { onSelect, testIDPrefix = 'word-review-choice', disabled = false, gap } = props;
  const { theme } = useTheme();

  const finalGap = gap ?? theme.spacing.md;

  return (
    <View style={[styles.choices, { gap: finalGap }]} testID={testIDPrefix}>
      <ChoiceButton
        label="知ってる"
        iconRenderer={KnownIcon}
        borderColor={theme.colors.success}
        textColor={theme.colors.success}
        pressedBgColor={withAlpha(theme.colors.success, 0.1)}
        height={60}
        borderWidth={1.5}
        accessibilityLabel="知ってる"
        accessibilityHint="この単語を知っている場合に選択。次の単語に進みます"
        onPress={() => onSelect('known')}
        testID={`${testIDPrefix}-known`}
        disabled={disabled}
      />
      <ChoiceButton
        label="知らない"
        iconRenderer={UnknownIcon}
        borderColor={theme.colors.warning}
        textColor={theme.colors.warning}
        pressedBgColor={withAlpha(theme.colors.warning, 0.1)}
        height={60}
        borderWidth={1.5}
        accessibilityLabel="知らない"
        accessibilityHint="知らなかった場合に選択"
        onPress={() => onSelect('unknown')}
        testID={`${testIDPrefix}-unknown`}
        disabled={disabled}
      />
      <ChoiceButton
        label="気づいてない"
        sublabel="一段階深い未習得"
        iconRenderer={UnseenIcon}
        borderColor={theme.colors.unseen}
        textColor={theme.colors.unseen}
        sublabelColor={theme.colors.unseenFg}
        pressedBgColor={withAlpha(theme.colors.unseen, 0.1)}
        height={72}
        borderWidth={2}
        accessibilityLabel="気づいてない、一段階深い未習得"
        accessibilityHint="単語が表示されていたことすら気づかなかった場合に選択。知らないより一段階深い未習得として進捗に記録されます"
        onPress={() => onSelect('unseen')}
        testID={`${testIDPrefix}-unseen`}
        disabled={disabled}
      />
    </View>
  );
}

/**
 * `#RRGGBB` を `rgba(r,g,b,a)` 形式に変換する小ユーティリティ。
 * 不正な値が来たらそのまま返す（StyleSheet 側で透明扱いになる）。
 */
function withAlpha(hex: string, alpha: number): string {
  const m = /^#([0-9a-fA-F]{6})$/.exec(hex.trim());
  if (!m) return hex;
  const num = parseInt(m[1] as string, 16);
  const r = (num >> 16) & 0xff;
  const g = (num >> 8) & 0xff;
  const b = num & 0xff;
  return `rgba(${r},${g},${b},${alpha})`;
}

const styles = StyleSheet.create({
  choices: {
    width: '100%',
    flexDirection: 'column',
  },
  btn: {
    width: '100%',
    backgroundColor: 'transparent',
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  iconWrap: {
    width: 28,
    height: 28,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  textWrap: {
    flex: 1,
    flexDirection: 'column',
    alignItems: 'flex-start',
    justifyContent: 'center',
  },
  pressed: {
    transform: [{ scale: 0.99 }],
  },
});

const iconStyles = StyleSheet.create({
  text: {
    fontSize: 20,
    lineHeight: 24,
    fontWeight: '700',
    textAlign: 'center',
  },
  unseenContainer: {
    width: 28,
    height: 28,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  slashOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    fontSize: 24,
    fontWeight: '900',
    transform: [{ rotate: '20deg' }],
  },
});
