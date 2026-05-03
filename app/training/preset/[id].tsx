/**
 * プリセットセッション実行画面（screens.md 4.6 / 7.1〜7.2）
 *
 * URL: /training/preset/[id]
 *
 * Sprint 7：4 種プリセット完成。実装本体は PresetRunnerView に集約し、
 * このファイルはルーティング + プリセット解決のみを担う。
 */

import { router, useLocalSearchParams } from 'expo-router';
import React from 'react';

import { getPresetById } from '@/modules/reading/presets';
import {
  PresetNotFound,
  PresetRunnerView,
} from '@/modules/reading/preset-runner';

export default function PresetScreen(): React.ReactElement {
  const params = useLocalSearchParams<{ id?: string | string[] }>();
  const idParam = Array.isArray(params.id) ? params.id[0] : params.id;
  const preset = idParam ? getPresetById(idParam) : undefined;

  const goHome = (): void => {
    if (router.canGoBack()) router.back();
    else router.replace('/' as never);
  };

  if (!preset) {
    return <PresetNotFound onHome={goHome} requestedId={idParam} />;
  }
  return <PresetRunnerView preset={preset} onHome={goHome} />;
}
