/**
 * プリセットセッション実行画面（screens.md 4.6 / 7.1〜7.2）
 *
 * URL: /training/preset/[id]
 *
 * Sprint 7：4 種プリセット完成。実装本体は PresetRunnerView に集約し、
 * このファイルはルーティング + プリセット解決のみを担う。
 */

import { router, useLocalSearchParams } from 'expo-router';
import React, { useEffect, useMemo, useState } from 'react';

import { getPresetById, type Preset } from '@/modules/reading/presets';
import {
  PresetNotFound,
  PresetRunnerView,
} from '@/modules/reading/preset-runner';
import {
  loadSavedPresets,
  savedToPreset,
} from '@/modules/reading/savedPresets';
import { getDefaultStorageAdapter } from '@/platform/storage';

export default function PresetScreen(): React.ReactElement {
  const params = useLocalSearchParams<{ id?: string | string[] }>();
  const idParam = Array.isArray(params.id) ? params.id[0] : params.id;
  const builtin = idParam ? getPresetById(idParam) : undefined;
  const [resolvedCustom, setResolvedCustom] = useState<Preset | null>(null);
  const [searched, setSearched] = useState(false);
  const storage = useMemo(() => getDefaultStorageAdapter(), []);

  // 標準プリセットに無ければ savedPresets を見る
  useEffect(() => {
    if (builtin || !idParam) {
      setSearched(true);
      return;
    }
    let cancelled = false;
    void (async () => {
      const saved = await loadSavedPresets(storage);
      if (cancelled) return;
      const hit = saved.find((p) => p.id === idParam);
      if (hit) setResolvedCustom(savedToPreset(hit));
      setSearched(true);
    })();
    return () => {
      cancelled = true;
    };
  }, [builtin, idParam, storage]);

  const goHome = (): void => {
    if (router.canGoBack()) router.back();
    else router.replace('/' as never);
  };

  const preset = builtin ?? resolvedCustom;

  if (!preset) {
    if (!searched) {
      return <></>;
    }
    return <PresetNotFound onHome={goHome} requestedId={idParam} />;
  }
  return <PresetRunnerView preset={preset} onHome={goHome} />;
}
