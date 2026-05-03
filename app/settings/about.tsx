/**
 * アプリ情報画面 — screens.md 8.7
 *
 * 設定 → アプリ情報。
 * - バージョン情報
 * - サンプル文の出典明記（仕様書 6 章）
 * - 単語データのライセンス（仕様書 機能 9）
 * - OSS ライセンスへの導線（外部リンクは v1.x 拡張）
 */

import Constants from 'expo-constants';
import { router } from 'expo-router';
import React from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';

import { AppHeader, SafeAreaContainer } from '@/components';
import { SAMPLE_TEXTS } from '@/data/texts/samples';
import * as vocabulary from '@/modules/vocabulary';
import { useTheme } from '@/theme';

function SectionHeader({ title }: { title: string }): React.ReactElement {
  const { theme } = useTheme();
  return (
    <Text
      accessibilityRole="header"
      style={{
        color: theme.colors.fg.secondary,
        fontSize: theme.typography.h3.size,
        lineHeight: theme.typography.h3.lineHeight,
        fontWeight: theme.typography.h3.weight,
        marginTop: theme.spacing.xl,
        marginBottom: theme.spacing.sm,
        paddingHorizontal: theme.spacing.lg,
      }}
    >
      {title}
    </Text>
  );
}

function InfoBlock({
  children,
  testID,
}: {
  children: React.ReactNode;
  testID?: string;
}): React.ReactElement {
  const { theme } = useTheme();
  return (
    <View
      testID={testID}
      style={{
        backgroundColor: theme.colors.surface.primary,
        paddingHorizontal: theme.spacing.lg,
        paddingVertical: theme.spacing.lg,
        borderTopWidth: StyleSheet.hairlineWidth,
        borderBottomWidth: StyleSheet.hairlineWidth,
        borderColor: theme.colors.border.subtle,
      }}
    >
      {children}
    </View>
  );
}

export default function AboutScreen(): React.ReactElement {
  const { theme } = useTheme();
  const version = Constants.expoConfig?.version ?? '1.0.0';
  const meta = vocabulary.getDictionaryMeta();

  return (
    <SafeAreaContainer edges={['top', 'left', 'right']} testID="about-root">
      <AppHeader
        title="アプリ情報"
        onBack={() => {
          if (router.canGoBack()) router.back();
          else router.replace('/(tabs)/settings' as never);
        }}
      />
      <ScrollView
        contentContainerStyle={{ paddingBottom: theme.spacing['3xl'] }}
        testID="about-scroll"
      >
        <SectionHeader title="バージョン" />
        <InfoBlock testID="about-version">
          <Text
            style={{
              color: theme.colors.fg.primary,
              fontSize: theme.typography.body.size,
              fontWeight: '600',
            }}
          >
            RapidReading2
          </Text>
          <Text
            style={{
              color: theme.colors.fg.muted,
              fontSize: theme.typography.caption.size,
              marginTop: 4,
            }}
          >
            バージョン {version}
          </Text>
        </InfoBlock>

        <SectionHeader title="サンプル文出典" />
        <InfoBlock testID="about-samples">
          {SAMPLE_TEXTS.map((s) => (
            <View key={s.id} style={{ marginBottom: theme.spacing.sm }}>
              <Text
                style={{
                  color: theme.colors.fg.primary,
                  fontSize: theme.typography.body.size,
                  lineHeight: theme.typography.body.lineHeight,
                }}
              >
                ・{s.author}『{s.title.replace(/(冒頭)$/, '').replace(/[((]冒頭[))]/, '').trim()}』
              </Text>
              <Text
                style={{
                  color: theme.colors.fg.muted,
                  fontSize: theme.typography.caption.size,
                  marginLeft: theme.spacing.md,
                }}
              >
                {s.author}（{s.authorDeceasedYear} 年没、パブリックドメイン）
              </Text>
            </View>
          ))}
          <Text
            style={{
              color: theme.colors.fg.muted,
              fontSize: theme.typography.caption.size,
              marginTop: theme.spacing.sm,
            }}
          >
            すべて青空文庫より。著者没後 70 年経過のパブリックドメイン作品です。
          </Text>
        </InfoBlock>

        <SectionHeader title="単語データ" />
        <InfoBlock testID="about-dictionary">
          <Text
            style={{
              color: theme.colors.fg.primary,
              fontSize: theme.typography.body.size,
            }}
          >
            プリセット辞書：{meta.totalWords} 語
          </Text>
          <Text
            style={{
              color: theme.colors.fg.muted,
              fontSize: theme.typography.caption.size,
              marginTop: 4,
            }}
          >
            ライセンス：{meta.license}
          </Text>
          <Text
            style={{
              color: theme.colors.fg.muted,
              fontSize: theme.typography.caption.size,
              marginTop: theme.spacing.sm,
            }}
          >
            英辞郎等の市販リストは使用していません。すべてオープンライセンスのデータから自前で編集したものです。
          </Text>
        </InfoBlock>

        <SectionHeader title="プライバシー" />
        <InfoBlock testID="about-privacy">
          <Text
            style={{
              color: theme.colors.fg.primary,
              fontSize: theme.typography.body.size,
              lineHeight: theme.typography.body.lineHeight,
            }}
          >
            個人情報は一切収集しません。
          </Text>
          <Text
            style={{
              color: theme.colors.fg.muted,
              fontSize: theme.typography.caption.size,
              lineHeight: theme.typography.caption.lineHeight,
              marginTop: theme.spacing.sm,
            }}
          >
            アカウント不要・サーバー送信なし・アナリティクス無効。すべての学習データは端末内に保存され、JSON エクスポートで自分で持ち出せます。
            発音再生は OS / ブラウザの音声合成 API を使用し、単語以外の情報は外部送信しません。
          </Text>
        </InfoBlock>

        <SectionHeader title="OSS / ライブラリ" />
        <InfoBlock testID="about-oss">
          <Text
            style={{
              color: theme.colors.fg.primary,
              fontSize: theme.typography.body.size,
              lineHeight: theme.typography.body.lineHeight,
            }}
          >
            本アプリは以下のオープンソースソフトウェアを利用しています：
          </Text>
          <Text
            style={{
              color: theme.colors.fg.muted,
              fontSize: theme.typography.caption.size,
              lineHeight: theme.typography.caption.lineHeight,
              marginTop: theme.spacing.sm,
            }}
          >
            ・React Native（MIT）{'\n'}
            ・Expo SDK 51（MIT）{'\n'}
            ・Expo Router（MIT）{'\n'}
            ・@react-native-async-storage/async-storage（MIT）{'\n'}
            ・expo-speech / expo-file-system / expo-sharing / expo-document-picker（MIT）
          </Text>
          <Text
            style={{
              color: theme.colors.fg.muted,
              fontSize: theme.typography.caption.size,
              marginTop: theme.spacing.sm,
            }}
          >
            個別のライセンス全文は v1.x で「OSS ライセンス」画面に集約予定です。
          </Text>
        </InfoBlock>
      </ScrollView>
    </SafeAreaContainer>
  );
}
