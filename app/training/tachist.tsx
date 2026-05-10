/**
 * タキストスコープ訓練 Expo Router エントリポイント（機能 5 / Sprint 6）。
 *
 * - setup → running → review-intro → review → summary
 * - 英単語モード時は vocabulary.getWordsBatch で出題語を生成し、レビュー対象として記録
 * - 日本語モード時は extractShortWordsFromJapanese でサンプル文から短語を抽出
 *   レビュー画面はスキップして直接サマリーへ
 */

import { router, useLocalSearchParams } from 'expo-router';
import React, { useEffect, useMemo, useState } from 'react';

import { SAMPLE_TEXTS } from '@/data/texts/samples';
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
import {
  extractShortWordsFromJapanese,
  pickTachistItems,
  TachistoscopeRunnerView,
  TachistoscopeSetupView,
  type TachistFlashMs,
  type TachistMode,
  type TachistRoundCount,
} from '@/modules/reading/tachistoscope';
import * as vocabulary from '@/modules/vocabulary';
import { getDefaultAudioBackend } from '@/platform/audio';
import { getDefaultStorageAdapter } from '@/platform/storage';

type Phase = 'setup' | 'running' | 'review-intro' | 'review' | 'summary';

interface RunSummary {
  durationMs: number;
  aborted: boolean;
}

const DEFAULT_FLASH: TachistFlashMs = 200;
const DEFAULT_ROUNDS: TachistRoundCount = 10;

export default function TachistScreen(): React.ReactElement {
  const params = useLocalSearchParams<{ direct?: string | string[] }>();
  const direct = Array.isArray(params.direct) ? params.direct[0] : params.direct;
  const isDirect = direct === '1';
  const [phase, setPhase] = useState<Phase>(isDirect ? 'running' : 'setup');
  // v1.3: 英単語機能はデフォルト OFF。タキストは日本語モードを既定とする。
  const [mode, setMode] = useState<TachistMode>('ja');
  const [flashMs, setFlashMs] = useState<TachistFlashMs>(DEFAULT_FLASH);
  const [rounds, setRounds] = useState<TachistRoundCount>(DEFAULT_ROUNDS);
  const [settings, setSettings] = useState<ReadingSettings>(DEFAULT_READING_SETTINGS);
  const [hydrated, setHydrated] = useState(false);
  const [runSummary, setRunSummary] = useState<RunSummary | null>(null);
  const [reviewResult, setReviewResult] = useState<ReviewResult | null>(null);
  const [sessionId, setSessionId] = useState<string>(() => `tachist-${Date.now()}`);
  const [startedAt, setStartedAt] = useState<string>(() => new Date().toISOString());
  const [recorded, setRecorded] = useState(false);
  const [toeicLevel, setToeicLevel] = useState<vocabulary.TOEICLevel | 'all' | undefined>(
    undefined,
  );

  const storage = useMemo(() => getDefaultStorageAdapter(), []);

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      await vocabulary.hydrate();
      const loaded = await loadReadingSettings(storage);
      if (!cancelled) {
        setSettings(loaded);
        setToeicLevel(vocabulary.getCurrentLevel());
        setHydrated(true);
        const ts = getTrainingSettings(loaded);
        if (ts.tachistMode) setMode(ts.tachistMode);
        if (ts.tachistFlashMs) setFlashMs(ts.tachistFlashMs);
        if (typeof ts.tachistRounds === 'number')
          setRounds(ts.tachistRounds as TachistRoundCount);
        if (isDirect && loaded.metronome.enabled) {
          void getDefaultAudioBackend().prime();
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [storage, isDirect]);

  // setup に戻る度に最新 toeic レベルを反映
  useEffect(() => {
    if (phase === 'setup') {
      setToeicLevel(vocabulary.getCurrentLevel());
    }
  }, [phase]);

  const updateSettings = (next: ReadingSettings): void => {
    setSettings(next);
    if (hydrated) {
      void saveReadingSettings(storage, next);
    }
  };

  // 出題語列とレビュー用 Word 配列をモードに応じて生成
  const { items, reviewWords } = useMemo(() => {
    if (mode === 'en') {
      let words: vocabulary.Word[] = [];
      try {
        words = vocabulary.getWordsBatch(rounds, {
          level: vocabulary.getCurrentLevel(),
        });
      } catch {
        words = [];
      }
      return {
        items: words.map((w) => w.en),
        reviewWords: words,
      };
    }
    // 日本語モード：複数のサンプル文から短語を集めて重複なく rounds 件抽出
    const pool: string[] = [];
    for (const s of SAMPLE_TEXTS) {
      pool.push(...extractShortWordsFromJapanese(s.body));
    }
    const dedup = Array.from(new Set(pool));
    return {
      items: pickTachistItems(dedup, rounds),
      reviewWords: [] as vocabulary.Word[],
    };
    // sessionId / mode / rounds で再計算
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mode, rounds, sessionId]);

  const goSetup = (): void => {
    setSessionId(`tachist-${Date.now()}`);
    setRunSummary(null);
    setReviewResult(null);
    setRecorded(false);
    if (isDirect) {
      goRunning();
    } else {
      setPhase('setup');
    }
  };

  const goRunning = (): void => {
    if (settings.metronome.enabled) {
      void getDefaultAudioBackend().prime();
    }
    setStartedAt(new Date().toISOString());
    setPhase('running');
  };

  const handleRunDone = (s: RunSummary): void => {
    setRunSummary(s);
    if (mode === 'en' && reviewWords.length > 0 && !s.aborted) {
      setPhase('review-intro');
    } else {
      setReviewResult({ responses: [], skipped: true });
      setPhase('summary');
    }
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

  // 平均 CPM（「文字 / 分」を概算）
  const computeAvgCpm = (): number => {
    const total = items.reduce((s, it) => s + it.length, 0);
    const dur = runSummary?.durationMs ?? 0;
    if (dur <= 0 || total <= 0) return 0;
    return Math.round((total / dur) * 60000);
  };

  // セッション記録（機能 15）
  useEffect(() => {
    if (phase !== 'summary' || recorded) return;
    const responses = reviewResult?.responses ?? [];
    const known = responses.filter((r) => r.response === 'known').length;
    const unknown = responses.filter((r) => r.response === 'unknown').length;
    const unseen = responses.filter((r) => r.response === 'unseen').length;
    const session: Session = {
      id: sessionId,
      startedAt,
      endedAt: new Date().toISOString(),
      methods: ['tachist'],
      avgCpm: computeAvgCpm(),
      wordsEncountered: reviewWords.length,
      responses: { known, unknown, unseen },
    };
    void recordSession(storage, session).then(() => setRecorded(true));
    // computeAvgCpm は items / runSummary に依存
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase, recorded, sessionId, startedAt, reviewResult, runSummary, storage]);

  switch (phase) {
    case 'setup':
      return (
        <TachistoscopeSetupView
          mode={mode}
          onChangeMode={setMode}
          flashMs={flashMs}
          onChangeFlashMs={setFlashMs}
          rounds={rounds}
          onChangeRounds={setRounds}
          toeicLevel={toeicLevel}
          settings={settings}
          onChangeSettings={updateSettings}
          onStart={goRunning}
          onBack={goHome}
        />
      );
    case 'running':
      return (
        <TachistoscopeRunnerView
          items={items}
          flashMs={flashMs}
          metronome={settings.metronome}
          onMetronomeChange={(m) => updateSettings({ ...settings, metronome: m })}
          onAbort={() => handleRunDone({ durationMs: 0, aborted: true })}
          onCompleted={(s) => handleRunDone({ ...s, aborted: false })}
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
          title="タキストスコープ 完了"
          subtitle={`${items.length} 語 / 表示 ${flashMs / 1000} 秒`}
          avgCpm={computeAvgCpm()}
          durationMs={runSummary?.durationMs ?? 0}
          encounteredWords={reviewWords}
          responses={reviewResult?.responses ?? []}
          reviewSkipped={reviewResult?.skipped ?? false}
          onAgain={goSetup}
          onHome={goHome}
        />
      );
  }
}
