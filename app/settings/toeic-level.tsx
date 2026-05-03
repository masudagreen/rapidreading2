import { router } from 'expo-router';
import React from 'react';
import {
  Pressable,
  type PressableStateCallbackType,
  ScrollView,
  StyleSheet,
  Text,
  View,
  type StyleProp,
  type ViewStyle,
} from 'react-native';

import { AppHeader, Button, SafeAreaContainer } from '@/components';
import * as vocabulary from '@/modules/vocabulary';
import { useTheme } from '@/theme';

/**
 * TOEIC レベル選択画面（screens.md 2.1）
 *
 * 仕様書 機能 10 のメイン UI。
 * - 4 帯 + 全レベルから 1 つ選択
 * - 選択は永続化（vocabulary.setCurrentLevel 経由で StorageAdapter に書込）
 */

type LevelValue = vocabulary.TOEICLevel | 'all';

interface LevelOption {
  value: LevelValue;
  label: string;
  subtitle: string;
}

const OPTIONS: LevelOption[] = [
  {
    value: '<=500',
    label: '〜500（基礎）',
    subtitle: '高校卒業程度・約 500〜800 語',
  },
  {
    value: '500-700',
    label: '500〜700（中級）',
    subtitle: '日常英会話・約 1500〜2000 語',
  },
  {
    value: '700-900',
    label: '700〜900（上級）',
    subtitle: 'ビジネス英語・約 3000 語',
  },
  {
    value: '900+',
    label: '900〜（最上級）',
    subtitle: '高度語彙・4000+ 語',
  },
  {
    value: 'all',
    label: '全レベル',
    subtitle: '全範囲から出題',
  },
];

export default function ToeicLevelScreen(): React.ReactElement {
  const { theme } = useTheme();
  const initial = vocabulary.getCurrentLevel() ?? 'all';
  const [selected, setSelected] = React.useState<LevelValue>(initial);
  const [saving, setSaving] = React.useState(false);

  const onSave = React.useCallback(async () => {
    setSaving(true);
    try {
      await vocabulary.setCurrentLevel(selected);
      router.back();
    } finally {
      setSaving(false);
    }
  }, [selected]);

  return (
    <SafeAreaContainer
      edges={['top', 'left', 'right', 'bottom']}
      testID="toeic-level-root"
    >
      <AppHeader title="TOEIC レベル" onBack={() => router.back()} />
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={[
          styles.content,
          { padding: theme.spacing.lg, paddingBottom: theme.spacing.xl },
        ]}
      >
        <Text
          style={{
            color: theme.colors.fg.secondary,
            fontSize: theme.typography.body.size,
            lineHeight: theme.typography.body.lineHeight,
            marginBottom: theme.spacing.lg,
          }}
        >
          あなたの目標スコア帯を選んでください。出題される単語が自動的に絞り込まれます。
        </Text>

        <View
          style={{
            backgroundColor: theme.colors.surface.primary,
            borderRadius: theme.radius.md,
            borderWidth: StyleSheet.hairlineWidth,
            borderColor: theme.colors.border.subtle,
            overflow: 'hidden',
          }}
        >
          {OPTIONS.map((opt, idx) => (
            <RadioRow
              key={opt.value}
              option={opt}
              selected={selected === opt.value}
              onPress={() => setSelected(opt.value)}
              isLast={idx === OPTIONS.length - 1}
            />
          ))}
        </View>
      </ScrollView>

      <View
        style={{
          padding: theme.spacing.lg,
          borderTopWidth: StyleSheet.hairlineWidth,
          borderTopColor: theme.colors.border.subtle,
          backgroundColor: theme.colors.bg.primary,
        }}
      >
        <Button
          label="保存して戻る"
          variant="primary"
          size="lg"
          fullWidth
          onPress={onSave}
          loading={saving}
          accessibilityLabel="選択を保存して設定画面に戻る"
          testID="toeic-save"
        />
      </View>
    </SafeAreaContainer>
  );
}

interface RadioRowProps {
  option: LevelOption;
  selected: boolean;
  onPress: () => void;
  isLast: boolean;
}

function RadioRow({
  option,
  selected,
  onPress,
  isLast,
}: RadioRowProps): React.ReactElement {
  const { theme } = useTheme();

  const containerStyle = (
    state: PressableStateCallbackType,
  ): StyleProp<ViewStyle> => [
    {
      paddingVertical: theme.spacing.md,
      paddingHorizontal: theme.spacing.lg,
      paddingLeft: theme.spacing.lg,
      borderBottomWidth: isLast ? 0 : StyleSheet.hairlineWidth,
      borderBottomColor: theme.colors.border.subtle,
      flexDirection: 'row',
      alignItems: 'center',
      backgroundColor: state.pressed
        ? theme.colors.bg.secondary
        : 'transparent',
      // 選択時は左にアクセントバー（screens.md 2.1）
      borderLeftWidth: 4,
      borderLeftColor: selected ? theme.colors.accent.primary : 'transparent',
      minHeight: 76,
    },
  ];

  return (
    <Pressable
      accessibilityRole="radio"
      accessibilityState={{ selected }}
      accessibilityLabel={`${option.label}、${option.subtitle}`}
      onPress={onPress}
      testID={`toeic-option-${option.value}`}
      style={containerStyle}
    >
      <View
        style={[
          styles.radioCircle,
          {
            borderColor: selected
              ? theme.colors.accent.primary
              : theme.colors.border.default,
          },
        ]}
      >
        {selected ? (
          <View
            style={[
              styles.radioInner,
              { backgroundColor: theme.colors.accent.primary },
            ]}
          />
        ) : null}
      </View>
      <View style={{ marginLeft: theme.spacing.md, flex: 1 }}>
        <Text
          style={{
            color: theme.colors.fg.primary,
            fontSize: theme.typography.body.size,
            lineHeight: theme.typography.body.lineHeight,
            fontWeight: '600',
          }}
        >
          {option.label}
        </Text>
        <Text
          style={{
            color: theme.colors.fg.muted,
            fontSize: theme.typography.caption.size,
            lineHeight: theme.typography.caption.lineHeight,
            marginTop: 2,
          }}
        >
          {option.subtitle}
        </Text>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  scroll: { flex: 1 },
  content: { flexGrow: 1 },
  radioCircle: {
    width: 22,
    height: 22,
    borderRadius: 11,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  radioInner: {
    width: 12,
    height: 12,
    borderRadius: 6,
  },
});
