/**
 * セッション自由組み立てルート（screens.md 7.3 / 機能 12）。
 *
 * URL: /session/build
 *
 * BuilderView を表示し、開始ボタンで組んだステップを customSession 状態に
 * 流して /training/custom へ遷移する。
 */

import { router } from 'expo-router';
import React from 'react';

import {
  setCustomSession,
  SessionBuilderView,
  type BuilderStep,
} from '@/modules/reading/builder';

export default function BuildSessionScreen(): React.ReactElement {
  const handleStart = (steps: readonly BuilderStep[]): void => {
    setCustomSession(steps.slice());
    router.push('/training/custom' as never);
  };
  const handleBack = (): void => {
    if (router.canGoBack()) router.back();
    else router.replace('/' as never);
  };
  return <SessionBuilderView onStart={handleStart} onBack={handleBack} />;
}
