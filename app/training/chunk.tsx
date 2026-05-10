/**
 * チャンク読み訓練の Expo Router エントリポイント（screens.md 4.x）。
 *
 * v1.1 Sprint 9 で機能 1（RSVP）と同じ V1 / V2 改修を適用：
 *   - 英単語ハイライト無効化（interleaveVocabulary 削除、レビュー画面スキップ）
 *   - サマリー直行（n=0 単語セッション）
 *   - 続き再開（ResumeFromCard、readingPositions[textId] 共有）
 */

import { router, useLocalSearchParams } from 'expo-router';
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';

import { SAMPLE_TEXTS, DEFAULT_SAMPLE_ID, type SampleText } from '@/data/texts/samples';
import { ChunkRunnerView } from '@/modules/reading/chunk/ChunkRunnerView';
import {
  ChunkSetupView,
  DEFAULT_CHUNK_SIZE,
  type ChunkSize,
} from '@/modules/reading/chunk/ChunkSetupView';
import { chunkJapaneseGrouped } from '@/modules/reading/rsvp/chunker';
import { RsvpCountdownView } from '@/modules/reading/rsvp/RsvpCountdownView';
import { recordSession, type Session } from '@/modules/reading/sessions';
import {
  clearReadingPosition,
  DEFAULT_READING_SETTINGS,
  getReadingPosition,
  getTrainingSettings,
  loadReadingSettings,
  saveReadingSettings,
  setReadingPosition,
  type ReadingSettings,
} from '@/modules/reading/settings';
import { SummaryView } from '@/modules/reading/summary';
import * as vocabulary from '@/modules/vocabulary';
import { getDefaultAudioBackend } from '@/platform/audio';
import { getDefaultStorageAdapter } from '@/platform/storage';

type Phase = 'setup' | 'countdown' | 'running' | 'summary';

interface RunSummary {
  avgCpm: number;
  durationMs: number;
  aborted: boolean;
}

const POSITION_SAVE_DEBOUNCE_MS = 1000;

export default function ChunkScreen(): React.ReactElement {
  const params = useLocalSearchParams<{ direct?: string | string[] }>();
  const direct = Array.isArray(params.direct) ? params.direct[0] : params.direct;
  const isDirect = direct === '1';
  const [phase, setPhase] = useState<Phase>(isDirect ? 'countdown' : 'setup');
  const [settings, setSettings] = useState<ReadingSettings>(DEFAULT_READING_SETTINGS);
  const [hydrated, setHydrated] = useState(false);
  const [sampleId, setSampleId] = useState<string>(DEFAULT_SAMPLE_ID);
  const [chunkSize, setChunkSize] = useState<ChunkSize>(DEFAULT_CHUNK_SIZE);
  const [runSummary, setRunSummary] = useState<RunSummary | null>(null);
  const [sessionId, setSessionId] = useState<string>(() => `chunk-${Date.now()}`);
  const [startedAt, setStartedAt] = useState<string>(() => new Date().toISOString());
  const [recorded, setRecorded] = useState(false);
  const [startPosition, setStartPosition] = useState<number>(0);

  const storage = useMemo(() => getDefaultStorageAdapter(), []);
  const lastSavedPositionRef = useRef<number>(0);
  const lastSavedAtRef = useRef<number>(0);
  const settingsRef = useRef<ReadingSettings>(settings);
  settingsRef.current = settings;

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      await vocabulary.hydrate();
      const loaded = await loadReadingSettings(storage);
      if (!cancelled) {
        setSettings(loaded);
        setHydrated(true);
        if (loaded.sampleId) setSampleId(loaded.sampleId);
        const ts = getTrainingSettings(loaded);
        if (ts.chunkSize) setChunkSize(ts.chunkSize);
        if (isDirect && loaded.metronome.enabled) {
          void getDefaultAudioBackend().prime();
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [storage, isDirect]);

  const updateSettings = (next: ReadingSettings): void => {
    setSettings(next);
    if (hydrated) {
      void saveReadingSettings(storage, next);
    }
  };

  const sample: SampleText =
    SAMPLE_TEXTS.find((t) => t.id === sampleId) ?? SAMPLE_TEXTS[0]!;

  // v1.1: ハイライトなし。チャンクをそのまま渡す。
  // 「続きから」のときは startPosition 文字目以降のチャンクのみ。
  const { chunks, chunkOffsets } = useMemo(() => {
    const all = chunkJapaneseGrouped(sample.body, chunkSize);
    // 各チャンクの文字位置（cumulative offset）。チャンク内のスペース除外して数える。
    const offsets: number[] = [];
    let cursor = 0;
    for (const c of all) {
      offsets.push(cursor);
      // chunkJapaneseGrouped はスペース連結なので、純粋な文字数 = c.replace(/\s+/g, '').length
      cursor += c.replace(/\s+/g, '').length;
    }
    if (startPosition <= 0) {
      return { chunks: all, chunkOffsets: offsets };
    }
    let startIdx = 0;
    for (let i = 0; i < offsets.length; i += 1) {
      if (offsets[i]! >= startPosition) {
        startIdx = i;
        break;
      }
      startIdx = i + 1;
    }
    if (startIdx >= all.length) {
      return { chunks: all, chunkOffsets: offsets };
    }
    return {
      chunks: all.slice(startIdx),
      chunkOffsets: offsets.slice(startIdx),
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sample, chunkSize, sessionId, startPosition]);

  const saveProgress = useCallback(
    (currentChunkIndex: number) => {
      if (!hydrated) return;
      const offset = chunkOffsets[currentChunkIndex];
      if (typeof offset !== 'number') return;
      const now = Date.now();
      if (now - lastSavedAtRef.current < POSITION_SAVE_DEBOUNCE_MS) return;
      if (offset === lastSavedPositionRef.current) return;
      lastSavedAtRef.current = now;
      lastSavedPositionRef.current = offset;
      const next = setReadingPosition(settingsRef.current, sample.id, offset);
      setSettings(next);
      void saveReadingSettings(storage, next);
    },
    [hydrated, sample.id, storage, chunkOffsets],
  );

  const goSetup = (): void => {
    setSessionId(`chunk-${Date.now()}`);
    setRunSummary(null);
    setRecorded(false);
    setStartPosition(0);
    if (isDirect) {
      goCountdown(0);
    } else {
      setPhase('setup');
    }
  };
  const goCountdown = (resumePos: number): void => {
    if (settings.metronome.enabled) {
      void getDefaultAudioBackend().prime();
    }
    setStartedAt(new Date().toISOString());
    setStartPosition(resumePos);
    lastSavedPositionRef.current = resumePos;
    lastSavedAtRef.current = 0;
    setPhase('countdown');
  };
  const goRunning = (): void => setPhase('running');

  const handleRunDone = (s: RunSummary): void => {
    setRunSummary(s);
    if (!s.aborted) {
      const next = clearReadingPosition(settingsRef.current, sample.id);
      setSettings(next);
      void saveReadingSettings(storage, next);
    }
    setPhase('summary');
  };

  const goHome = (): void => {
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace('/' as never);
    }
  };

  // サマリー到達で 1 度だけセッション記録（機能 15）
  // v1.1: n=0 単語セッション
  useEffect(() => {
    if (phase !== 'summary' || recorded) return;
    const session: Session = {
      id: sessionId,
      startedAt,
      endedAt: new Date().toISOString(),
      methods: ['chunk'],
      avgCpm: runSummary?.avgCpm ?? settings.cpm,
      wordsEncountered: 0,
      responses: { known: 0, unknown: 0, unseen: 0 },
    };
    void recordSession(storage, session).then(() => setRecorded(true));
  }, [phase, recorded, sessionId, startedAt, runSummary, settings.cpm, storage]);

  const currentReadingPos = getReadingPosition(settings, sample.id);

  switch (phase) {
    case 'setup':
      return (
        <ChunkSetupView
          settings={settings}
          onChangeSettings={updateSettings}
          selectedSampleId={sampleId}
          onChangeSample={setSampleId}
          chunkSize={chunkSize}
          onChangeChunkSize={setChunkSize}
          currentPosition={currentReadingPos}
          onStart={() => goCountdown(0)}
          onResume={() => goCountdown(currentReadingPos)}
          onRestart={() => goCountdown(0)}
          onBack={goHome}
        />
      );
    case 'countdown':
      return <RsvpCountdownView onFinished={goRunning} />;
    case 'running':
      return (
        <ChunkRunnerView
          chunks={chunks}
          cpm={settings.cpm}
          fontSize={settings.fontSize}
          metronome={settings.metronome}
          onMetronomeChange={(m) => updateSettings({ ...settings, metronome: m })}
          onProgressChunkIndex={saveProgress}
          onAbort={() =>
            handleRunDone({
              avgCpm: settings.cpm,
              durationMs: 0,
              aborted: true,
            })
          }
          onCompleted={(s) => handleRunDone({ ...s, aborted: false })}
        />
      );
    case 'summary':
      return (
        <SummaryView
          avgCpm={runSummary?.avgCpm ?? settings.cpm}
          durationMs={runSummary?.durationMs ?? 0}
          encounteredWords={[]}
          responses={[]}
          reviewSkipped
          sampleTitle={sample.title}
          sampleAuthor={sample.author}
          onAgain={goSetup}
          onHome={goHome}
        />
      );
  }
}
