/**
 * RSVP カウントダウン画面（screens.md 3.2）
 *
 * 3 → 2 → 1 → スタート！ → 訓練画面 へ。
 * カウントダウン中タップで即座にスキップ可能（screens.md a11y 仕様）。
 */

import React, { useEffect, useRef, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { SafeAreaContainer } from '@/components';
import { useTheme } from '@/theme';

export interface RsvpCountdownViewProps {
  onFinished: () => void;
  /** カウント幅（ms）。テスト用に短縮できる。 */
  intervalMs?: number;
}

export function RsvpCountdownView(props: RsvpCountdownViewProps): React.ReactElement {
  const { onFinished, intervalMs = 1000 } = props;
  const { theme } = useTheme();

  const [step, setStep] = useState<3 | 2 | 1 | 0>(3);
  const finishedRef = useRef(false);

  useEffect(() => {
    const id = setInterval(() => {
      setStep((s) => {
        if (s <= 1) {
          if (!finishedRef.current) {
            finishedRef.current = true;
            // 「スタート！」を 0.4s 表示してから完了
            setTimeout(() => onFinished(), 400);
          }
          return 0;
        }
        return (s - 1) as 3 | 2 | 1;
      });
    }, intervalMs);
    return () => clearInterval(id);
  }, [intervalMs, onFinished]);

  const handleSkip = (): void => {
    if (finishedRef.current) return;
    finishedRef.current = true;
    onFinished();
  };

  const display = step === 0 ? 'スタート！' : String(step);

  return (
    <SafeAreaContainer
      edges={['top', 'bottom', 'left', 'right']}
      background={theme.colors.training.bg}
      testID="rsvp-countdown-root"
    >
      <Pressable
        accessibilityLabel="カウントダウンをスキップ"
        accessibilityHint="タップで訓練を即座に開始する"
        onPress={handleSkip}
        style={styles.center}
        testID="rsvp-countdown-skip"
      >
        <View style={styles.inner}>
          <Text
            accessibilityLiveRegion="polite"
            style={{
              color: theme.colors.training.fg,
              fontSize: step === 0 ? 56 : 96,
              lineHeight: step === 0 ? 64 : 104,
              fontWeight: '700',
              textAlign: 'center',
            }}
            testID="rsvp-countdown-number"
          >
            {display}
          </Text>
          {step !== 0 ? (
            <Text
              style={{
                color: theme.colors.training.fgDim,
                fontSize: theme.typography.caption.size,
                lineHeight: theme.typography.caption.lineHeight,
                marginTop: 24,
                textAlign: 'center',
              }}
            >
              準備してください
            </Text>
          ) : null}
        </View>
      </Pressable>
    </SafeAreaContainer>
  );
}

const styles = StyleSheet.create({
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    width: '100%',
  },
  inner: {
    alignItems: 'center',
  },
});
