/**
 * PronounceButton — components.md セクション 18 / Sprint 8 で本実装。
 *
 * 単語の発音を再生するボタン。
 * Sprint 8 で SpeakAdapter（expo-speech / Web Speech API）の DI が完了し、
 * ボタンタップで音が鳴るようになる。
 *
 * 状態：
 * - idle：tap で speak()
 * - playing：別タップで上書き再生（adapter.speak が前を cancel する）
 * - unavailable：adapter.isAvailable() が false なら disabled、長押しでヒント
 */

import React, { useCallback, useEffect, useRef, useState } from 'react';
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
import type { SpeakAdapter } from '@/modules/vocabulary';

export interface PronounceButtonProps {
  /** 発音させる英単語（または短文）。 */
  text: string;
  /** vocabulary.getSpeakAdapter() の結果を渡す（SSR / テスト時に DI したい場合に上書き）。 */
  adapter: SpeakAdapter;
  /** ボタンのアクセシビリティラベル（既定：「<text> の発音を再生」）。 */
  accessibilityLabel?: string;
  /** 推奨：単語のレビュー画面では `${index + 1} 単語目` 等を含める。 */
  testID?: string;
  size?: 'sm' | 'md';
  style?: StyleProp<ViewStyle>;
  /** 利用不可時の長押しで呼ばれる（Toast 等）。省略時は何もしない。 */
  onUnavailableHint?: (text: string) => void;
}

/** 仕様書 機能 18：再生中の表示時間（ms）。実際の TTS 完了は捕捉しないため目安。 */
const PLAYING_VISUAL_MS = 1100;

export function PronounceButton(props: PronounceButtonProps): React.ReactElement {
  const {
    text,
    adapter,
    accessibilityLabel,
    testID,
    size = 'md',
    style,
    onUnavailableHint,
  } = props;
  const { theme } = useTheme();
  const [playing, setPlaying] = useState(false);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const available = adapter.isAvailable();
  const dim = size === 'sm' ? 36 : 44;
  const iconSize = size === 'sm' ? 18 : 22;

  // unmount 時にタイマーを片付け
  useEffect(() => {
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, []);

  const handlePress = useCallback(() => {
    if (!available) {
      onUnavailableHint?.(text);
      return;
    }
    try {
      adapter.speak(text, { language: 'en-US' });
    } catch {
      // 失敗時は無視（fallback: 視覚的に何も起こらない）
      return;
    }
    // 視覚フィードバック：playing 状態を一定時間維持
    setPlaying(true);
    if (timerRef.current) clearTimeout(timerRef.current);
    timerRef.current = setTimeout(() => {
      setPlaying(false);
      timerRef.current = null;
    }, PLAYING_VISUAL_MS);
  }, [adapter, available, text, onUnavailableHint]);

  const handleLongPress = useCallback(() => {
    if (available) return;
    onUnavailableHint?.(text);
  }, [available, text, onUnavailableHint]);

  const containerStyle = (state: PressableStateCallbackType): StyleProp<ViewStyle> => [
    styles.base,
    {
      width: dim,
      height: dim,
      borderRadius: theme.radius.md,
      opacity: !available ? 0.45 : state.pressed ? 0.6 : 1,
      transform: [{ scale: playing ? 1.08 : 1 }],
    },
    style,
  ];

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={
        accessibilityLabel ??
        (playing
          ? `${text} の発音を再生中`
          : available
            ? `${text} の発音を再生`
            : `${text} の発音、再生不可`)
      }
      accessibilityHint={
        available
          ? '英単語の発音を再生します'
          : 'この環境では発音再生に対応していません。長押しで詳細を表示します。'
      }
      accessibilityState={{ disabled: !available }}
      onPress={handlePress}
      onLongPress={handleLongPress}
      // disabled にすると長押しでヒントが出せないため、視覚 disabled のみで onPress 内で分岐
      testID={testID}
      hitSlop={{ top: 6, bottom: 6, left: 6, right: 6 }}
      style={containerStyle}
    >
      <View pointerEvents="none">
        {/* 発音アイコン：絵文字代替（@expo/vector-icons は v1.x で検討） */}
        <Text
          aria-hidden
          style={{
            color: !available
              ? theme.colors.fg.disabled
              : playing
                ? theme.colors.accent.secondary
                : theme.colors.accent.primary,
            fontSize: iconSize,
            lineHeight: iconSize + 2,
            textAlign: 'center',
          }}
        >
          {playing ? '🔉' : available ? '🔊' : '🔇'}
        </Text>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: {
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'transparent',
  },
});
