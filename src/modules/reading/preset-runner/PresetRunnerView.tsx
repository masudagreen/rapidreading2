/**
 * PresetRunnerView — プリセット / 自由組み立てセッション実行 View（Sprint 7）
 *
 * 共通ロジック：preset/[id].tsx と /training/custom.tsx で再利用する。
 *
 * - 各ステップを順次実行（rsvp / chunk / eye / tachist / meta）
 * - 単語が出題されていたら最終ステップ後にレビュー
 * - サマリー表示
 * - セッション履歴に記録（機能 15）
 */

import React, { useEffect, useMemo, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import {
  AppHeader,
  Button,
  SafeAreaContainer,
} from '@/components';
import { DEFAULT_SAMPLE_ID, SAMPLE_TEXTS } from '@/data/texts/samples';
import { ChunkRunnerView } from '@/modules/reading/chunk/ChunkRunnerView';
import { EyeWarmupRunnerView } from '@/modules/reading/eye-warmup/EyeWarmupRunnerView';
import type { EyePattern } from '@/modules/reading/eye-warmup/patterns';
import {
  DEFAULT_TRACE_SPEED_SCALE,
  EyeTraceRunnerView,
} from '@/modules/reading/eye-trace';
import { interleaveVocabulary } from '@/modules/reading/interleave';
import { MetaGuidingRunnerView } from '@/modules/reading/meta-guiding/MetaGuidingRunnerView';
import {
  totalDurationSec,
  type Preset,
  type PresetStep,
} from '@/modules/reading/presets';
import {
  ReviewIntroView,
  ReviewView,
  type ReviewResult,
} from '@/modules/reading/review';
import { chunkJapanese, chunkJapaneseGrouped } from '@/modules/reading/rsvp/chunker';
import { RsvpCountdownView } from '@/modules/reading/rsvp/RsvpCountdownView';
import { RsvpRunnerView } from '@/modules/reading/rsvp/RsvpRunnerView';
import { recordSession, type Session } from '@/modules/reading/sessions';
import {
  DEFAULT_READING_SETTINGS,
  loadReadingSettings,
  type ReadingSettings,
} from '@/modules/reading/settings';
import { SummaryView } from '@/modules/reading/summary';
import { TachistoscopeRunnerView } from '@/modules/reading/tachistoscope';
import { liftJapaneseChunks, type Chunk } from '@/modules/reading/types';
import * as vocabulary from '@/modules/vocabulary';
import { getDefaultAudioBackend } from '@/platform/audio';
import { getDefaultStorageAdapter } from '@/platform/storage';
import { useTheme } from '@/theme';

type Phase = 'countdown' | 'running' | 'review-intro' | 'review' | 'summary';

interface StepResult {
  method: PresetStep['method'];
  avgCpm: number;
  durationMs: number;
  aborted: boolean;
  eyeSets?: number;
}

const VOCAB_EVERY_RSVP = 5;
const VOCAB_EVERY_CHUNK = 4;

function pickChunksForDuration(
  baseChunks: readonly string[],
  cpm: number,
  durationSec: number,
): string[] {
  const targetChars = Math.max(1, Math.round((cpm / 60) * durationSec));
  const out: string[] = [];
  let acc = 0;
  for (const c of baseChunks) {
    if (acc >= targetChars) break;
    out.push(c);
    acc += c.replace(/\s+/g, '').length;
  }
  if (out.length === 0 && baseChunks.length > 0) out.push(baseChunks[0]!);
  return out;
}

interface StepBuild {
  chunks: Chunk[];
  insertedWords: vocabulary.Word[];
  tachistWords: vocabulary.Word[];
  metaChunks: string[];
}

function buildStepData(step: PresetStep, settings: ReadingSettings): StepBuild {
  const cpm = step.params?.cpm ?? settings.cpm;
  const sampleId = step.params?.sampleId ?? DEFAULT_SAMPLE_ID;
  const sample = SAMPLE_TEXTS.find((s) => s.id === sampleId) ?? SAMPLE_TEXTS[0]!;

  if (step.method === 'rsvp' || step.method === 'chunk') {
    const baseStringChunks =
      step.method === 'rsvp'
        ? pickChunksForDuration(chunkJapanese(sample.body), cpm, step.durationSec)
        : pickChunksForDuration(
            chunkJapaneseGrouped(sample.body, step.params?.chunkSize ?? 3),
            cpm,
            step.durationSec,
          );

    // 「お試し」系プリセットでは英単語挿入を無効化（params.noVocab=true）。
    if (step.params?.noVocab) {
      return {
        chunks: liftJapaneseChunks(baseStringChunks),
        insertedWords: [],
        tachistWords: [],
        metaChunks: [],
      };
    }

    const every = step.method === 'rsvp' ? VOCAB_EVERY_RSVP : VOCAB_EVERY_CHUNK;
    const target = Math.max(2, Math.min(5, Math.floor(baseStringChunks.length / every)));

    let words: vocabulary.Word[] = [];
    try {
      words = vocabulary.getWordsBatch(target, {
        level: vocabulary.getCurrentLevel(),
      });
    } catch {
      words = [];
    }
    const result = interleaveVocabulary(baseStringChunks, words, { every });
    const insertedWords: vocabulary.Word[] = [];
    for (const c of result.chunks) {
      if (c.kind === 'vocab') insertedWords.push(c.word);
    }
    return { chunks: result.chunks, insertedWords, tachistWords: [], metaChunks: [] };
  }

  if (step.method === 'meta') {
    const baseChunks = chunkJapanese(sample.body);
    return { chunks: [], insertedWords: [], tachistWords: [], metaChunks: baseChunks };
  }

  if (step.method === 'tachist') {
    const rounds = step.params?.tachistRounds ?? 10;
    const mode = step.params?.tachistMode ?? 'en';
    if (mode === 'en') {
      let words: vocabulary.Word[] = [];
      try {
        words = vocabulary.getWordsBatch(rounds, {
          level: vocabulary.getCurrentLevel(),
        });
      } catch {
        words = [];
      }
      return { chunks: [], insertedWords: [], tachistWords: words, metaChunks: [] };
    }
    return { chunks: [], insertedWords: [], tachistWords: [], metaChunks: [] };
  }

  return { chunks: [], insertedWords: [], tachistWords: [], metaChunks: [] };
}

export interface PresetRunnerViewProps {
  preset: Preset;
  onHome: () => void;
  /** セッション履歴に記録する methods 配列（preset.steps と独立に上書き可、
   *  例：自由組み立て時は ['custom', 'rsvp', 'chunk', ...] のような表現も可）。 */
  sessionMethods?: string[];
}

export function PresetRunnerView(
  props: PresetRunnerViewProps,
): React.ReactElement {
  const { preset, onHome, sessionMethods } = props;

  const [phase, setPhase] = useState<Phase>('countdown');
  const [stepIndex, setStepIndex] = useState(0);
  const [results, setResults] = useState<StepResult[]>([]);
  const [accumulatedWords, setAccumulatedWords] = useState<vocabulary.Word[]>([]);
  const [reviewResult, setReviewResult] = useState<ReviewResult | null>(null);
  const [settings, setSettings] = useState<ReadingSettings>(DEFAULT_READING_SETTINGS);
  const [sessionId, setSessionId] = useState<string>(() => `${preset.id}-${Date.now()}`);
  const [startedAt, setStartedAt] = useState<string>(() => new Date().toISOString());
  const [recorded, setRecorded] = useState(false);

  const storage = useMemo(() => getDefaultStorageAdapter(), []);

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      await vocabulary.hydrate();
      const loaded = await loadReadingSettings(storage);
      if (!cancelled) setSettings(loaded);
    })();
    return () => {
      cancelled = true;
    };
  }, [storage]);

  useEffect(() => {
    if (phase === 'countdown' && settings.metronome.enabled) {
      void getDefaultAudioBackend().prime();
    }
  }, [phase, settings.metronome.enabled]);

  const currentStep = preset.steps[stepIndex];
  const stepBuild = useMemo<StepBuild>(() => {
    if (!currentStep) {
      return { chunks: [], insertedWords: [], tachistWords: [], metaChunks: [] };
    }
    return buildStepData(currentStep, settings);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [stepIndex, sessionId, currentStep?.method]);

  // セッション保存（サマリーに到達したタイミングで 1 回だけ）
  useEffect(() => {
    if (phase !== 'summary' || recorded) return;
    const cpmResults = results.filter((r) => r.avgCpm > 0);
    const avgCpm =
      cpmResults.length > 0
        ? Math.round(cpmResults.reduce((s, r) => s + r.avgCpm, 0) / cpmResults.length)
        : 0;
    const eyeSets = results.reduce((s, r) => s + (r.eyeSets ?? 0), 0);
    const responses = reviewResult?.responses ?? [];
    const known = responses.filter((r) => r.response === 'known').length;
    const unknown = responses.filter((r) => r.response === 'unknown').length;
    const unseen = responses.filter((r) => r.response === 'unseen').length;
    const session: Session = {
      id: sessionId,
      startedAt,
      endedAt: new Date().toISOString(),
      methods: sessionMethods ?? preset.steps.map((s) => s.method),
      avgCpm,
      wordsEncountered: accumulatedWords.length,
      responses: { known, unknown, unseen },
      ...(eyeSets > 0 ? { eyeWarmupSets: eyeSets } : {}),
    };
    void recordSession(storage, session).then(() => setRecorded(true));
  }, [
    phase,
    recorded,
    preset,
    results,
    reviewResult,
    sessionId,
    startedAt,
    accumulatedWords.length,
    sessionMethods,
    storage,
  ]);

  const handleStepCompleted = (
    summary: { avgCpm: number; durationMs: number; eyeSets?: number },
    aborted: boolean,
  ): void => {
    if (!currentStep) return;
    const next = [
      ...results,
      {
        method: currentStep.method,
        avgCpm: summary.avgCpm,
        durationMs: summary.durationMs,
        aborted,
        ...(typeof summary.eyeSets === 'number' ? { eyeSets: summary.eyeSets } : {}),
      },
    ];
    setResults(next);
    const stepWords = [...stepBuild.insertedWords, ...stepBuild.tachistWords];
    setAccumulatedWords((prev) => [...prev, ...stepWords]);

    if (stepIndex + 1 < preset.steps.length && !aborted) {
      setStepIndex(stepIndex + 1);
      // v1.3: 2 ステップ目以降はカウントダウンをスキップ。
      setPhase('running');
    } else {
      const nextWordsTotal = accumulatedWords.length + stepWords.length;
      if (nextWordsTotal === 0 || aborted) {
        setReviewResult({ responses: [], skipped: true });
        setPhase('summary');
      } else {
        setPhase('review-intro');
      }
    }
  };

  const handleReviewIntroStart = (): void => setPhase('review');
  const handleReviewIntroSkip = (): void => {
    setReviewResult({ responses: [], skipped: true });
    setPhase('summary');
  };
  const handleReviewCompleted = (r: ReviewResult): void => {
    setReviewResult(r);
    setPhase('summary');
  };

  const handleAgain = (): void => {
    setSessionId(`${preset.id}-${Date.now()}`);
    setStartedAt(new Date().toISOString());
    setRecorded(false);
    setStepIndex(0);
    setResults([]);
    setAccumulatedWords([]);
    setReviewResult(null);
    setPhase('countdown');
  };

  if (phase === 'countdown') {
    return <RsvpCountdownView onFinished={() => setPhase('running')} />;
  }

  if (phase === 'running' && currentStep) {
    if (currentStep.method === 'rsvp') {
      return (
        <RsvpRunnerView
          chunks={stepBuild.chunks}
          cpm={currentStep.params?.cpm ?? settings.cpm}
          fontSize={currentStep.params?.fontSize ?? settings.fontSize}
          metronome={settings.metronome}
          onAbort={() =>
            handleStepCompleted(
              { avgCpm: currentStep.params?.cpm ?? settings.cpm, durationMs: 0 },
              true,
            )
          }
          onCompleted={(s) => handleStepCompleted(s, false)}
        />
      );
    }
    if (currentStep.method === 'chunk') {
      return (
        <ChunkRunnerView
          chunks={stepBuild.chunks}
          cpm={currentStep.params?.cpm ?? settings.cpm}
          fontSize={currentStep.params?.fontSize ?? settings.fontSize}
          metronome={settings.metronome}
          onAbort={() =>
            handleStepCompleted(
              { avgCpm: currentStep.params?.cpm ?? settings.cpm, durationMs: 0 },
              true,
            )
          }
          onCompleted={(s) => handleStepCompleted(s, false)}
        />
      );
    }
    if (currentStep.method === 'eye') {
      return (
        <EyeWarmupRunnerView
          pattern={(currentStep.params?.eyePattern ?? 'vertical') as EyePattern}
          totalSets={currentStep.params?.eyeSets ?? 1}
          metronome={settings.metronome}
          onAbort={() =>
            handleStepCompleted({ avgCpm: 0, durationMs: 0, eyeSets: 0 }, true)
          }
          onCompleted={(s) =>
            handleStepCompleted(
              { avgCpm: 0, durationMs: s.durationMs, eyeSets: s.setsCompleted },
              false,
            )
          }
        />
      );
    }
    if (currentStep.method === 'tachist') {
      const items =
        (currentStep.params?.tachistMode ?? 'en') === 'en'
          ? stepBuild.tachistWords.map((w) => w.en)
          : [];
      return (
        <TachistoscopeRunnerView
          items={items}
          flashMs={
            (currentStep.params?.tachistFlashMs ?? 200) as 100 | 200 | 300 | 500
          }
          metronome={settings.metronome}
          onAbort={() => handleStepCompleted({ avgCpm: 0, durationMs: 0 }, true)}
          onCompleted={(s) =>
            handleStepCompleted({ avgCpm: 0, durationMs: s.durationMs }, false)
          }
        />
      );
    }
    if (currentStep.method === 'meta') {
      return (
        <MetaGuidingRunnerView
          chunks={stepBuild.metaChunks}
          cpm={currentStep.params?.cpm ?? settings.cpm}
          widthLines={2}
          metronome={settings.metronome}
          onAbort={() =>
            handleStepCompleted(
              { avgCpm: currentStep.params?.cpm ?? settings.cpm, durationMs: 0 },
              true,
            )
          }
          onCompleted={(s) => handleStepCompleted(s, false)}
        />
      );
    }
    if (currentStep.method === 'trace') {
      const laps = currentStep.params?.traceLaps ?? 1;
      const targetMode = currentStep.params?.traceTargetMode ?? 'mark';
      const speedScale =
        currentStep.params?.traceSpeedScale ?? DEFAULT_TRACE_SPEED_SCALE;
      return (
        <EyeTraceRunnerView
          totalLaps={laps}
          words={[]}
          metronome={settings.metronome}
          speedScale={speedScale}
          targetMode={targetMode}
          onAbort={() => handleStepCompleted({ avgCpm: 0, durationMs: 0 }, true)}
          onCompleted={(s) =>
            handleStepCompleted({ avgCpm: 0, durationMs: s.durationMs }, false)
          }
        />
      );
    }
  }

  if (phase === 'review-intro') {
    return (
      <ReviewIntroView
        wordCount={accumulatedWords.length}
        onStart={handleReviewIntroStart}
        onSkip={handleReviewIntroSkip}
        autoDismiss={settings.reviewAutoDismiss}
      />
    );
  }

  if (phase === 'review') {
    return (
      <ReviewView
        words={accumulatedWords}
        sessionId={sessionId}
        onCompleted={handleReviewCompleted}
      />
    );
  }

  // summary
  const totalDurationMs = results.reduce((s, r) => s + r.durationMs, 0);
  const cpmResults = results.filter((r) => r.avgCpm > 0);
  const avgCpm =
    cpmResults.length > 0
      ? Math.round(cpmResults.reduce((s, r) => s + r.avgCpm, 0) / cpmResults.length)
      : settings.cpm;
  return (
    <SummaryView
      title={preset.label}
      subtitle={`${results.filter((r) => !r.aborted).length} / ${preset.steps.length} ステップ完了`}
      avgCpm={avgCpm}
      durationMs={totalDurationMs}
      encounteredWords={accumulatedWords}
      responses={reviewResult?.responses ?? []}
      reviewSkipped={reviewResult?.skipped ?? false}
      sampleAuthor={`目安 ${formatTotalSec(totalDurationSec(preset))}`}
      onAgain={handleAgain}
      onHome={onHome}
    />
  );
}

function formatTotalSec(sec: number): string {
  const mm = Math.floor(sec / 60);
  const ss = sec % 60;
  if (mm === 0) return `${ss} 秒`;
  if (ss === 0) return `${mm} 分`;
  return `${mm} 分 ${ss} 秒`;
}

export interface PresetNotFoundProps {
  requestedId?: string;
  onHome: () => void;
}

export function PresetNotFound(props: PresetNotFoundProps): React.ReactElement {
  const { requestedId, onHome } = props;
  const { theme } = useTheme();
  return (
    <SafeAreaContainer edges={['top', 'left', 'right']} testID="preset-notfound-root">
      <AppHeader title="プリセット" onBack={onHome} />
      <View style={[styles.center, { padding: theme.spacing.lg }]}>
        <Text
          style={{
            color: theme.colors.fg.primary,
            fontSize: theme.typography.h2.size,
            lineHeight: theme.typography.h2.lineHeight,
            fontWeight: theme.typography.h2.weight,
            textAlign: 'center',
          }}
        >
          プリセットが見つかりません
        </Text>
        <Text
          style={{
            color: theme.colors.fg.secondary,
            fontSize: theme.typography.body.size,
            lineHeight: theme.typography.body.lineHeight,
            textAlign: 'center',
            marginTop: theme.spacing.md,
          }}
        >
          ID: {requestedId ?? '(未指定)'}
        </Text>
        <View style={{ height: theme.spacing.xl }} />
        <Button label="ホームへ戻る" variant="primary" size="lg" onPress={onHome} />
      </View>
    </SafeAreaContainer>
  );
}

const styles = StyleSheet.create({
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
