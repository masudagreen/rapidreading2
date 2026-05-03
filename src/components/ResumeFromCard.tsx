/**
 * ResumeFromCard — components.md セクション 26（v1.1 新規）
 *
 * 機能 1（RSVP）/ 機能 2（チャンク読み）の Setup 画面で、選択した作品に
 * **前回の読了位置がある**場合に表示するカード。「続きから」「最初から」の
 * 2 択を提示する。
 *
 *   ┌──────────────────────────────┐
 *   │ 続きから（位置 12,340 / 92,400 文字）│
 *   │  ━━━━━━●━━━━━━━━━━━ 13% │
 *   │              [▶ 続きから読む] │
 *   │              [↺ 最初から]    │
 *   └──────────────────────────────┘
 *
 * `currentPosition === 0` のときは表示しない（呼び出し側でも条件分岐推奨）。
 */

import React from 'react';
import { Text, View } from 'react-native';

import { Button } from './Button';
import { Card } from './Card';
import { MiniProgressBar } from './MiniProgressBar';

import { useTheme } from '@/theme';

export interface ResumeFromCardProps {
  /** 作品タイトル（例：「坊っちゃん」）。a11y ラベルにも使われる。 */
  textTitle: string;
  /** 現在の文字位置（0 ベース）。0 以下なら本コンポーネントは何も描画しない。 */
  currentPosition: number;
  /** 作品の総文字数。0 以下なら何も描画しない。 */
  totalLength: number;
  onResume: () => void;
  onRestart: () => void;
  testID?: string;
}

function formatNumber(n: number): string {
  // 12340 → "12,340"
  return Math.floor(n).toLocaleString('en-US');
}

export function ResumeFromCard(props: ResumeFromCardProps): React.ReactElement | null {
  const { textTitle, currentPosition, totalLength, onResume, onRestart, testID } = props;
  const { theme } = useTheme();

  // 表示条件：位置が 0 超 + 総文字数が有効
  if (currentPosition <= 0 || totalLength <= 0) {
    return null;
  }

  const ratio = Math.min(1, Math.max(0, currentPosition / totalLength));
  const percent = Math.round(ratio * 100);
  const positionText = `位置 ${formatNumber(currentPosition)} / ${formatNumber(totalLength)} 文字`;
  const cardLabel = `${textTitle}の読了状況、${formatNumber(currentPosition)} 文字目、${percent} パーセント完了`;

  return (
    <Card testID={testID} accessibilityLabel={cardLabel}>
      <View testID={testID ? `${testID}-header` : undefined}>
        <Text
          style={{
            color: theme.colors.fg.primary,
            fontSize: theme.typography.body.size,
            lineHeight: theme.typography.body.lineHeight,
            fontWeight: '500',
          }}
        >
          続きから（{positionText}）
        </Text>
      </View>

      <View style={{ marginTop: theme.spacing.sm, marginBottom: theme.spacing.md }}>
        <MiniProgressBar
          value={ratio}
          showPercent
          accessibilityLabel=""
          testID={testID ? `${testID}-progress` : undefined}
        />
      </View>

      <Button
        testID={testID ? `${testID}-resume` : 'resume-from-card-resume'}
        label="続きから読む"
        variant="primary"
        size="md"
        fullWidth
        onPress={onResume}
        accessibilityLabel={`${textTitle}を ${formatNumber(currentPosition)} 文字目から続けて読む`}
        accessibilityHint="前回終了した位置から訓練を再開します"
      />

      <View style={{ height: theme.spacing.sm }} />

      <Button
        testID={testID ? `${testID}-restart` : 'resume-from-card-restart'}
        label="最初から"
        variant="ghost"
        size="md"
        fullWidth
        onPress={onRestart}
        accessibilityLabel={`${textTitle}を最初から読み直す`}
        accessibilityHint="前回の位置を破棄して、作品の冒頭から開始します"
      />
    </Card>
  );
}

