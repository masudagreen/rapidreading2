/**
 * 自由組み立てセッション実行画面（Sprint 7 / 機能 12）。
 *
 * URL: /training/custom
 *
 * /session/build から customSession に流されたステップ列を読み取り、
 * 即座に Preset 形式に変換して PresetRunnerView で実行する。
 */

import { router } from 'expo-router';
import React, { useMemo, useState } from 'react';

import {
  consumeCustomSession,
  toCustomPreset,
  type BuilderStep,
} from '@/modules/reading/builder';
import {
  PresetNotFound,
  PresetRunnerView,
} from '@/modules/reading/preset-runner';

export default function CustomSessionScreen(): React.ReactElement {
  // 状態を一度だけ消費し、コンポーネント生存中は保持
  const [steps] = useState<BuilderStep[] | null>(() => consumeCustomSession());

  const goHome = (): void => {
    if (router.canGoBack()) router.back();
    else router.replace('/' as never);
  };

  const preset = useMemo(() => {
    if (!steps || steps.length === 0) return null;
    return toCustomPreset(steps);
  }, [steps]);

  if (!preset) {
    return <PresetNotFound onHome={goHome} requestedId="custom" />;
  }
  return (
    <PresetRunnerView
      preset={preset}
      onHome={goHome}
      sessionMethods={['custom', ...preset.steps.map((s) => s.method)]}
    />
  );
}
