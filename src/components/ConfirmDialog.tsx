/**
 * ConfirmDialog — 確認チェック必須の OK/Cancel モーダル（v1.3）。
 *
 * 用途：「本当に削除する」のように、誤操作防止が必要な破壊的アクション。
 * チェックボックスを ON にしないと OK ボタンが押せない。
 *
 * 表示中は Modal で他操作をブロック。Cancel または背景タップで閉じる。
 */

import React, { useEffect, useState } from 'react';
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';

import { useTheme } from '@/theme';

import { Button } from './Button';

export interface ConfirmDialogProps {
  /** 開閉。 */
  visible: boolean;
  /** 見出し。例：「プリセットを削除」。 */
  title: string;
  /** 本文。1〜複数行。 */
  message?: string;
  /** チェックボックスの文言。既定「本当に削除する」。 */
  confirmLabel?: string;
  /** OK ボタンの文言。既定「削除」。 */
  okLabel?: string;
  /** Cancel ボタンの文言。既定「キャンセル」。 */
  cancelLabel?: string;
  /** OK が押されたとき呼ばれる（チェック必須）。 */
  onConfirm: () => void;
  /** 閉じる（Cancel / バックドロップ / バックハードウェアキー）。 */
  onCancel: () => void;
  /** OK を破壊的色（赤）で描画する。既定 true。 */
  destructive?: boolean;
  testID?: string;
}

export function ConfirmDialog(
  props: ConfirmDialogProps,
): React.ReactElement {
  const {
    visible,
    title,
    message,
    confirmLabel = '本当に削除する',
    okLabel = '削除',
    cancelLabel = 'キャンセル',
    onConfirm,
    onCancel,
    destructive = true,
    testID,
  } = props;
  const { theme } = useTheme();
  const [confirmed, setConfirmed] = useState(false);

  // 開く度にチェック状態をリセット
  useEffect(() => {
    if (visible) setConfirmed(false);
  }, [visible]);

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onCancel}
      accessibilityViewIsModal
    >
      <Pressable
        accessibilityLabel="ダイアログを閉じる"
        accessibilityRole="button"
        onPress={onCancel}
        style={[
          styles.backdrop,
          { backgroundColor: theme.colors.overlay },
        ]}
      >
        <View
          onStartShouldSetResponder={() => true}
          style={[
            styles.dialog,
            {
              backgroundColor: theme.colors.surface.elevated,
              borderRadius: theme.radius.lg,
              padding: theme.spacing.xl,
            },
          ]}
          testID={testID}
        >
          <Text
            accessibilityRole="header"
            style={{
              color: theme.colors.fg.primary,
              fontSize: theme.typography.h2.size,
              lineHeight: theme.typography.h2.lineHeight,
              fontWeight: theme.typography.h2.weight,
            }}
          >
            {title}
          </Text>
          {message ? (
            <Text
              style={{
                color: theme.colors.fg.secondary,
                fontSize: theme.typography.body.size,
                lineHeight: theme.typography.body.lineHeight,
                marginTop: theme.spacing.md,
              }}
            >
              {message}
            </Text>
          ) : null}

          {/* チェックボックス */}
          <Pressable
            testID={testID ? `${testID}-confirm-checkbox` : 'confirm-checkbox'}
            accessibilityRole="checkbox"
            accessibilityState={{ checked: confirmed }}
            accessibilityLabel={confirmLabel}
            onPress={() => setConfirmed((c) => !c)}
            style={[
              styles.checkboxRow,
              { marginTop: theme.spacing.lg },
            ]}
          >
            <View
              style={[
                styles.checkboxBox,
                {
                  borderColor: confirmed
                    ? destructive
                      ? theme.colors.danger
                      : theme.colors.accent.primary
                    : theme.colors.border.default,
                  backgroundColor: confirmed
                    ? destructive
                      ? theme.colors.danger
                      : theme.colors.accent.primary
                    : 'transparent',
                },
              ]}
            >
              {confirmed ? (
                <Text
                  aria-hidden
                  style={{
                    color: theme.colors.fg.inverse,
                    fontSize: 14,
                    lineHeight: 14,
                    fontWeight: '700',
                  }}
                >
                  ✓
                </Text>
              ) : null}
            </View>
            <Text
              style={{
                color: theme.colors.fg.primary,
                fontSize: theme.typography.body.size,
                lineHeight: theme.typography.body.lineHeight,
                marginLeft: theme.spacing.md,
                flex: 1,
              }}
            >
              {confirmLabel}
            </Text>
          </Pressable>

          <View style={[styles.buttonRow, { marginTop: theme.spacing.xl }]}>
            <View style={{ flex: 1 }}>
              <Button
                testID={testID ? `${testID}-cancel` : 'confirm-cancel'}
                label={cancelLabel}
                variant="ghost"
                size="md"
                fullWidth
                onPress={onCancel}
              />
            </View>
            <View style={{ width: theme.spacing.md }} />
            <View style={{ flex: 1 }}>
              <Button
                testID={testID ? `${testID}-ok` : 'confirm-ok'}
                label={okLabel}
                variant={destructive ? 'danger' : 'primary'}
                size="md"
                fullWidth
                disabled={!confirmed}
                onPress={onConfirm}
                accessibilityHint={
                  confirmed
                    ? `${okLabel}します`
                    : 'チェックを入れると有効になります'
                }
              />
            </View>
          </View>
        </View>
      </Pressable>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 16,
  },
  dialog: {
    width: '100%',
    maxWidth: 420,
  },
  checkboxRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  checkboxBox: {
    width: 22,
    height: 22,
    borderRadius: 4,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  buttonRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
});
