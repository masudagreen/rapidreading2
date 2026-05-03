/**
 * データ管理画面 — screens.md 7.7 / 機能 16
 *
 * 設定 → データ管理 への遷移先。BackupView を表示するだけ。
 */

import { router } from 'expo-router';
import React from 'react';

import { BackupView } from '@/modules/reading/backup';
import { getDefaultBackupAdapter } from '@/platform/backup';

export default function DataScreen(): React.ReactElement {
  const adapter = React.useMemo(() => getDefaultBackupAdapter(), []);
  return (
    <BackupView
      adapter={adapter}
      onBack={() => {
        if (router.canGoBack()) router.back();
        else router.replace('/(tabs)/settings' as never);
      }}
    />
  );
}
