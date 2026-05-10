/**
 * セッション自由組み立てルート（screens.md 7.3 / 機能 12 / v1.3）。
 *
 * URL:
 *   - /session/build           新規作成
 *   - /session/build?edit=ID   既存マイプリセットを編集
 *
 * 編集モード：
 *   - 既存 SavedPreset を読み込み initialSteps / initialTitle に渡す
 *   - 「保存して戻る」で updateSavedPreset → ホームへ replace
 *   - 右上 × （onCancel）で編集破棄してホームへ replace
 *   - 戻る（onBack）はホームへ replace（編集モードのみ）
 */

import { router, useLocalSearchParams } from 'expo-router';
import React, { useEffect, useMemo, useState } from 'react';
import { Platform } from 'react-native';

import {
  builderStepsFromPresetSteps,
  setCustomSession,
  SessionBuilderView,
  type BuilderStep,
} from '@/modules/reading/builder';
import {
  appendSavedPreset,
  generateDefaultLabel,
  generateSavedPresetId,
  loadSavedPresets,
  updateSavedPreset,
  type SavedPreset,
} from '@/modules/reading/savedPresets';
import { getDefaultStorageAdapter } from '@/platform/storage';

export default function BuildSessionScreen(): React.ReactElement {
  const params = useLocalSearchParams<{ edit?: string | string[] }>();
  const editId = Array.isArray(params.edit) ? params.edit[0] : params.edit;
  const isEditing = typeof editId === 'string' && editId.length > 0;

  const storage = useMemo(() => getDefaultStorageAdapter(), []);
  const [saved, setSaved] = useState<SavedPreset[]>([]);
  const [editTarget, setEditTarget] = useState<SavedPreset | null>(null);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      const list = await loadSavedPresets(storage);
      if (cancelled) return;
      setSaved(list);
      if (isEditing) {
        const hit = list.find((p) => p.id === editId) ?? null;
        setEditTarget(hit);
      }
      setHydrated(true);
    })();
    return () => {
      cancelled = true;
    };
  }, [storage, isEditing, editId]);

  const initialSteps: BuilderStep[] = useMemo(() => {
    if (!editTarget) return [];
    return builderStepsFromPresetSteps(editTarget.steps);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [editTarget?.id]);

  const handleStart = (steps: readonly BuilderStep[]): void => {
    setCustomSession(steps.slice());
    router.push('/training/custom' as never);
  };

  const handleSavePreset = (
    steps: readonly BuilderStep[],
    title: string,
  ): void => {
    if (steps.length === 0) return;
    const trimmedTitle = title.trim() || generateDefaultLabel(saved);
    if (isEditing && editTarget) {
      // 既存編集
      const updated: SavedPreset = {
        ...editTarget,
        label: trimmedTitle,
        steps: steps.map((s) => ({
          method: s.method,
          durationSec: s.durationSec,
          ...(s.params ? { params: { ...s.params } } : {}),
        })),
      };
      void (async () => {
        await updateSavedPreset(storage, saved, updated);
        // 編集モードはホームへ戻る
        router.replace('/' as never);
      })();
      return;
    }
    // 新規作成
    const next: SavedPreset = {
      id: generateSavedPresetId(),
      label: trimmedTitle,
      createdAt: new Date().toISOString(),
      steps: steps.map((s) => ({
        method: s.method,
        durationSec: s.durationSec,
        ...(s.params ? { params: { ...s.params } } : {}),
      })),
    };
    void (async () => {
      await appendSavedPreset(storage, saved, next);
      router.replace('/' as never);
    })();
    // Web では Alert 待たずに即遷移
    if (Platform.OS !== 'web') {
      // 何もしない（async 内で replace 済み）
    }
  };

  const goHome = (): void => {
    router.replace('/' as never);
  };

  const handleBack = (): void => {
    if (isEditing) {
      // 編集モードでは戻る = ホーム（編集破棄）
      goHome();
      return;
    }
    if (router.canGoBack()) router.back();
    else router.replace('/' as never);
  };

  // 編集モードのデータロード待ち（チラつき防止）
  if (isEditing && !hydrated) {
    return <></>;
  }

  return (
    <SessionBuilderView
      onStart={handleStart}
      onSavePreset={handleSavePreset}
      onBack={handleBack}
      onCancel={isEditing ? goHome : undefined}
      editing={isEditing}
      {...(initialSteps.length > 0 ? { initialSteps } : {})}
      {...(editTarget ? { initialTitle: editTarget.label } : {})}
    />
  );
}
