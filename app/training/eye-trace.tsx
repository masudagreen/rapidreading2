/**
 * 視点追従英単語訓練 Expo Router エントリポイント（機能 20 / Sprint 10）。
 *
 * フロー：setup → running → review-intro → review → summary → home
 *  - 完走 → review-intro → review → summary
 *  - 中断 + reviewOnAbort=ON  → review-intro → review → summary（出題済みのみ）
 *  - 中断 + reviewOnAbort=OFF → 直接ホーム（Session 記録：wordsEncountered=0）
 *
 * Session.avgCpm は常に 0（CPM を持たない訓練、仕様書 機能 20）。
 */

import { router, useLocalSearchParams } from 'expo-router';
import React, { useEffect, useMemo, useRef, useState } from 'react';

import type { TargetMode, VocabKindValue } from '@/components';
import {
  DEFAULT_TRACE_SPEED_SCALE,
  EyeTraceRunnerView,
  EyeTraceSetupView,
  MAX_TRACE_SPEED_SCALE,
  MIN_TRACE_SPEED_SCALE,
} from '@/modules/reading/eye-trace';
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
  encounteredWordIds: string[];
  /** 中断時 = true（reviewOnAbort=OFF なら Session.wordsEncountered=0 にする）。 */
  aborted: boolean;
}

/**
 * 1 周あたりの単語見積：7 パターン × 平均 12 単語/パターン ≒ 84 単語/周。
 * 余裕を持って 150 単語ロード。3 周まで対応。
 */
const VOCAB_BATCH_SIZE = 150;

const TOEIC_LEVEL_LABEL: Record<vocabulary.TOEICLevel | 'all', string> = {
  '<=500': 'TOEIC 500 以下（初級）',
  '500-700': 'TOEIC 500〜700（中級）',
  '700-900': 'TOEIC 700〜900（上級）',
  '900+': 'TOEIC 900+（最上級）',
  all: '全レベル',
};

export default function EyeTraceScreen(): React.ReactElement {
  const params = useLocalSearchParams<{ direct?: string | string[] }>();
  const direct = Array.isArray(params.direct) ? params.direct[0] : params.direct;
  const isDirect = direct === '1';
  const [phase, setPhase] = useState<Phase>(isDirect ? 'running' : 'setup');
  const [totalLaps, setTotalLaps] = useState<number>(1);
  // v1.3: 既定 mark（マーク。語彙レビューなし）。
  const [targetMode, setTargetMode] = useState<TargetMode>('mark');
  const isMark = targetMode === 'mark';
  const [reviewOnAbort, setReviewOnAbort] = useState<boolean>(true);
  const [speedScale, setSpeedScale] = useState<number>(DEFAULT_TRACE_SPEED_SCALE);
  const handleChangeSpeedScale = (v: number): void => {
    if (!Number.isFinite(v)) return;
    setSpeedScale(Math.min(MAX_TRACE_SPEED_SCALE, Math.max(MIN_TRACE_SPEED_SCALE, v)));
  };
  const [settings, setSettings] = useState<ReadingSettings>(
    DEFAULT_READING_SETTINGS,
  );
  const [hydrated, setHydrated] = useState(false);
  const [vocabWords, setVocabWords] = useState<readonly Word[]>([]);
  const [runSummary, setRunSummary] = useState<RunSummary | null>(null);
  const [reviewResult, setReviewResult] = useState<ReviewResult | null>(null);
  const [sessionId, setSessionId] = useState<string>(() => `trace-${Date.now()}`);
  const [recorded, setRecorded] = useState(false);
  const startedAtRef = useRef<string>(new Date().toISOString());

  const storage = useMemo(() => getDefaultStorageAdapter(), []);
  const currentLevel = vocabulary.getCurrentLevel();
  const toeicLevelLabel = TOEIC_LEVEL_LABEL[currentLevel ?? 'all'];

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      await vocabulary.hydrate();
      const loaded = await loadReadingSettings(storage);
      if (!cancelled) {
        setSettings(loaded);
        setHydrated(true);
        const ts = getTrainingSettings(loaded);
        if (ts.traceLaps) setTotalLaps(ts.traceLaps);
        if (ts.traceTargetMode) setTargetMode(ts.traceTargetMode);
        if (typeof ts.traceSpeedScale === 'number')
          setSpeedScale(ts.traceSpeedScale);
        if (isDirect) {
          if (loaded.metronome.enabled) {
            void getDefaultAudioBackend().prime();
          }
          startedAtRef.current = new Date().toISOString();
          const tm = ts.traceTargetMode ?? 'mark';
          if (tm !== 'mark') {
            const kind: VocabKindValue = tm === 'idiom' ? 'idiom' : 'word';
            setVocabWords(loadVocabBatch(kind));
          }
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

  const loadVocabBatch = (kind: VocabKindValue): readonly Word[] => {
    try {
      return vocabulary.getWordsBatch(VOCAB_BATCH_SIZE, {
        kind,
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
    setSessionId(`trace-${Date.now()}`);
    setRecorded(false);
    setRunSummary(null);
    setReviewResult(null);
    // mark モードでは vocab は不要
    const kind: VocabKindValue =
      targetMode === 'idiom' ? 'idiom' : 'word';
    setVocabWords(isMark ? [] : loadVocabBatch(kind));
    setPhase('running');
  };

  const handleCompleted = (s: {
    durationMs: number;
    encounteredWordIds: string[];
  }): void => {
    setRunSummary({
      durationMs: s.durationMs,
      encounteredWordIds: s.encounteredWordIds,
      aborted: false,
    });
    // mark モード or 出題なし → 直接サマリー
    if (isMark || s.encounteredWordIds.length === 0) {
      setReviewResult({ responses: [], skipped: true });
      setPhase('summary');
      return;
    }
    setPhase('review-intro');
  };

  // 「中断」ボタン経由（screens.md 10.6 の中断確認）：
  //   mark モード               → 直接ホーム（語彙レビューなし）
  //   reviewOnAbort=ON          → 出題済み単語のレビュー画面 → サマリー
  //   reviewOnAbort=OFF         → Session 記録（wordsEncountered=0）してホームへ
  const handleAbort = (s: {
    durationMs: number;
    encounteredWordIds: string[];
  }): void => {
    if (isMark || !reviewOnAbort) {
      goHome();
      return;
    }
    // ON：レビューに進む
    setRunSummary({
      durationMs: s.durationMs,
      encounteredWordIds: s.encounteredWordIds,
      aborted: true,
    });
    if (s.encounteredWordIds.length === 0) {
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

  const goHome = (): void => {
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace('/' as never);
    }
  };

  const goSetup = (): void => {
    setSessionId(`trace-${Date.now()}`);
    setRunSummary(null);
    setReviewResult(null);
    setRecorded(false);
    if (isDirect) {
      goRunning();
    } else {
      setPhase('setup');
    }
  };

  const recordTraceSession = (
    s: RunSummary,
    responses: ReviewResult['responses'] | null,
  ): void => {
    const known = (responses ?? []).filter((r) => r.response === 'known').length;
    const unknown = (responses ?? []).filter((r) => r.response === 'unknown').length;
    const unseen = (responses ?? []).filter((r) => r.response === 'unseen').length;
    const session: Session = {
      id: sessionId,
      startedAt: startedAtRef.current,
      endedAt: new Date().toISOString(),
      methods: ['trace'],
      avgCpm: 0,
      // 仕様書 機能 20：Session.wordsEncountered に出題総数を記録
      wordsEncountered: s.encounteredWordIds.length,
      responses: { known, unknown, unseen },
    };
    void recordSession(storage, session);
  };

  // サマリー到達時のセッション記録
  useEffect(() => {
    if (phase !== 'summary' || recorded || !runSummary) return;
    recordTraceSession(runSummary, reviewResult?.responses ?? null);
    setRecorded(true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase, recorded, runSummary, reviewResult]);

  // レビュー対象単語（出題された ID から復元）
  const reviewWords = useMemo<readonly Word[]>(() => {
    if (!runSummary) return [];
    const ids = new Set(runSummary.encounteredWordIds);
    return vocabWords.filter((w) => ids.has(w.id));
  }, [runSummary, vocabWords]);

  switch (phase) {
    case 'setup':
      return (
        <EyeTraceSetupView
          totalLaps={totalLaps}
          onChangeTotalLaps={setTotalLaps}
          targetMode={targetMode}
          onChangeTargetMode={setTargetMode}
          reviewOnAbort={reviewOnAbort}
          onChangeReviewOnAbort={setReviewOnAbort}
          speedScale={speedScale}
          onChangeSpeedScale={handleChangeSpeedScale}
          settings={settings}
          onChangeSettings={updateSettings}
          toeicLevelLabel={toeicLevelLabel}
          onStart={goRunning}
          onBack={goHome}
        />
      );
    case 'running':
      return (
        <EyeTraceRunnerView
          totalLaps={totalLaps}
          words={vocabWords}
          metronome={settings.metronome}
          onMetronomeChange={(m) =>
            updateSettings({ ...settings, metronome: m })
          }
          speedScale={speedScale}
          targetMode={targetMode}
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
          title="視点追従英単語訓練"
          subtitle={`${totalLaps} 周 × 7 パターン`}
          onAgain={goSetup}
          onHome={goHome}
        />
      );
  }
}
