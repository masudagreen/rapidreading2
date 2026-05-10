/**
 * 眼筋トレーニング Expo Router エントリポイント（機能 6 / Sprint 6）。
 *
 * v1.0：setup → running → home（マークモードのみ）
 *
 * v1.1 Sprint 9（V4）：TargetMode 拡張
 *   - mark：従来通り、完走後ホームへ
 *   - word：英単語を中央に表示、軌跡の節目で切替、完走後レビュー → サマリー
 *   - idiom：英熟語版、同様にレビュー → サマリー
 */

import { router, useLocalSearchParams } from 'expo-router';
import React, { useEffect, useMemo, useRef, useState } from 'react';

import type { TargetMode } from '@/components';
import { EyeWarmupRunnerView } from '@/modules/reading/eye-warmup/EyeWarmupRunnerView';
import { EyeWarmupSetupView } from '@/modules/reading/eye-warmup/EyeWarmupSetupView';
import type { EyePattern } from '@/modules/reading/eye-warmup/patterns';
import {
  ReviewIntroView,
  ReviewView,
  type ReviewResult,
} from '@/modules/reading/review';
import { recordSession, type Session } from '@/modules/reading/sessions';
import {
  DEFAULT_READING_SETTINGS,
  getTrainingSettings,
  loadReadingSettings,
  saveReadingSettings,
  type ReadingSettings,
} from '@/modules/reading/settings';
import { SummaryView } from '@/modules/reading/summary';
import * as vocabulary from '@/modules/vocabulary';
import type { Word } from '@/modules/vocabulary';
import { getDefaultAudioBackend } from '@/platform/audio';
import { getDefaultStorageAdapter } from '@/platform/storage';

type Phase = 'setup' | 'running' | 'review-intro' | 'review' | 'summary';

interface RunSummary {
  durationMs: number;
  setsCompleted: number;
  encounteredWordIds: string[];
}

/** vocab モード時に事前ロードする単語数（軌跡の節目ごとにローテーション）。 */
const VOCAB_BATCH_SIZE = 12;

export default function EyeWarmupScreen(): React.ReactElement {
  const params = useLocalSearchParams<{ direct?: string | string[] }>();
  const direct = Array.isArray(params.direct) ? params.direct[0] : params.direct;
  const isDirect = direct === '1';
  const [phase, setPhase] = useState<Phase>(isDirect ? 'running' : 'setup');
  const [pattern, setPattern] = useState<EyePattern>('vertical');
  const [totalSets, setTotalSets] = useState<number>(3);
  const [targetMode, setTargetMode] = useState<TargetMode>('mark');
  const [settings, setSettings] = useState<ReadingSettings>(DEFAULT_READING_SETTINGS);
  const [hydrated, setHydrated] = useState(false);
  const [vocabWords, setVocabWords] = useState<readonly Word[]>([]);
  const [runSummary, setRunSummary] = useState<RunSummary | null>(null);
  const [reviewResult, setReviewResult] = useState<ReviewResult | null>(null);
  const [sessionId, setSessionId] = useState<string>(() => `eye-${Date.now()}`);
  const [recorded, setRecorded] = useState(false);
  const startedAtRef = useRef<string>(new Date().toISOString());

  const storage = useMemo(() => getDefaultStorageAdapter(), []);

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      await vocabulary.hydrate();
      const loaded = await loadReadingSettings(storage);
      if (!cancelled) {
        setSettings(loaded);
        setHydrated(true);
        const ts = getTrainingSettings(loaded);
        if (ts.eyePattern) setPattern(ts.eyePattern);
        if (typeof ts.eyeSets === 'number') setTotalSets(ts.eyeSets);
        if (ts.eyeTargetMode) setTargetMode(ts.eyeTargetMode);
        if (isDirect) {
          if (loaded.metronome.enabled) {
            void getDefaultAudioBackend().prime();
          }
          startedAtRef.current = new Date().toISOString();
          setVocabWords(loadVocabBatch(ts.eyeTargetMode ?? 'mark'));
        }
      }
    })();
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [storage, isDirect]);

  const updateSettings = (next: ReadingSettings): void => {
    setSettings(next);
    if (hydrated) {
      void saveReadingSettings(storage, next);
    }
  };

  // vocab モード時に出題候補を事前ロード
  const loadVocabBatch = (mode: TargetMode): readonly Word[] => {
    if (mode === 'mark') return [];
    try {
      return vocabulary.getWordsBatch(VOCAB_BATCH_SIZE, {
        kind: mode === 'word' ? 'word' : 'idiom',
        level: vocabulary.getCurrentLevel(),
      });
    } catch {
      return [];
    }
  };

  const goRunning = (): void => {
    if (settings.metronome.enabled) {
      void getDefaultAudioBackend().prime();
    }
    startedAtRef.current = new Date().toISOString();
    setSessionId(`eye-${Date.now()}`);
    setRecorded(false);
    setRunSummary(null);
    setReviewResult(null);
    // vocab モード時は単語をロード
    setVocabWords(loadVocabBatch(targetMode));
    setPhase('running');
  };

  const handleCompleted = (s: RunSummary): void => {
    setRunSummary(s);
    if (targetMode === 'mark') {
      // マークモード：従来通り、完走 UI で「閉じる」→ ホーム
      recordEyeSession(s, [], false);
      goHome();
      return;
    }
    // vocab モード：レビューへ
    if (s.encounteredWordIds.length === 0) {
      // 単語が一つも出題されなかった（プリセット欠落等）→ サマリー直行（reviewSkipped 扱い）
      setReviewResult({ responses: [], skipped: true });
      setPhase('summary');
      return;
    }
    setPhase('review-intro');
  };

  const handleReviewIntroStart = (): void => setPhase('review');
  const handleReviewIntroSkip = (): void => {
    setReviewResult({ responses: [], skipped: true });
    setPhase('summary');
  };
  const handleReviewCompleted = (result: ReviewResult): void => {
    setReviewResult(result);
    setPhase('summary');
  };

  const handleAbort = (): void => {
    // 中断時：マーク → ホーム、vocab → サマリー直行（n=0 として）
    if (targetMode === 'mark') {
      goHome();
    } else {
      setReviewResult({ responses: [], skipped: true });
      setRunSummary({ durationMs: 0, setsCompleted: 0, encounteredWordIds: [] });
      setPhase('summary');
    }
  };

  const goHome = (): void => {
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace('/' as never);
    }
  };

  const goSetup = (): void => {
    setSessionId(`eye-${Date.now()}`);
    setRunSummary(null);
    setReviewResult(null);
    setRecorded(false);
    if (isDirect) {
      goRunning();
    } else {
      setPhase('setup');
    }
  };

  // 眼筋トレ：セッション履歴記録（マークモードのみ即時記録、vocab はサマリー到達時）
  const recordEyeSession = (
    s: RunSummary,
    responses: ReviewResult['responses'] | null,
    isVocab: boolean,
  ): void => {
    const known = (responses ?? []).filter((r) => r.response === 'known').length;
    const unknown = (responses ?? []).filter((r) => r.response === 'unknown').length;
    const unseen = (responses ?? []).filter((r) => r.response === 'unseen').length;
    const session: Session = {
      id: sessionId,
      startedAt: startedAtRef.current,
      endedAt: new Date().toISOString(),
      methods: ['eye'],
      avgCpm: 0,
      wordsEncountered: isVocab ? s.encounteredWordIds.length : 0,
      responses: { known, unknown, unseen },
      eyeWarmupSets: s.setsCompleted,
    };
    void recordSession(storage, session);
  };

  // サマリー到達時のセッション記録（vocab モード用）
  useEffect(() => {
    if (phase !== 'summary' || recorded || !runSummary) return;
    recordEyeSession(runSummary, reviewResult?.responses ?? null, targetMode !== 'mark');
    setRecorded(true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase, recorded, runSummary, reviewResult, targetMode]);

  // vocab モードのレビュー対象単語（出題された ID から復元）
  const reviewWords = useMemo<readonly Word[]>(() => {
    if (!runSummary) return [];
    if (targetMode === 'mark') return [];
    const ids = new Set(runSummary.encounteredWordIds);
    return vocabWords.filter((w) => ids.has(w.id));
  }, [runSummary, vocabWords, targetMode]);

  switch (phase) {
    case 'setup':
      return (
        <EyeWarmupSetupView
          pattern={pattern}
          onChangePattern={setPattern}
          totalSets={totalSets}
          onChangeTotalSets={setTotalSets}
          settings={settings}
          onChangeSettings={updateSettings}
          targetMode={targetMode}
          onChangeTargetMode={setTargetMode}
          onStart={goRunning}
          onBack={goHome}
        />
      );
    case 'running':
      return (
        <EyeWarmupRunnerView
          pattern={pattern}
          totalSets={totalSets}
          metronome={settings.metronome}
          onMetronomeChange={(m) => updateSettings({ ...settings, metronome: m })}
          targetMode={targetMode}
          words={vocabWords}
          onAbort={handleAbort}
          onCompleted={handleCompleted}
        />
      );
    case 'review-intro':
      return (
        <ReviewIntroView
          wordCount={reviewWords.length}
          onStart={handleReviewIntroStart}
          onSkip={handleReviewIntroSkip}
          autoDismiss={settings.reviewAutoDismiss}
        />
      );
    case 'review':
      return (
        <ReviewView
          words={reviewWords}
          sessionId={sessionId}
          onCompleted={handleReviewCompleted}
        />
      );
    case 'summary':
      return (
        <SummaryView
          avgCpm={0}
          durationMs={runSummary?.durationMs ?? 0}
          encounteredWords={reviewWords}
          responses={reviewResult?.responses ?? []}
          reviewSkipped={reviewResult?.skipped ?? false}
          title="眼筋トレ"
          onAgain={goSetup}
          onHome={goHome}
        />
      );
  }
}
