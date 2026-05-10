/**
 * Z 字読み訓練 Expo Router エントリポイント（機能 7 / Sprint 6）。
 */

import { router, useLocalSearchParams } from 'expo-router';
import React, { useEffect, useMemo, useState } from 'react';

import { SAMPLE_TEXTS, DEFAULT_SAMPLE_ID, type SampleText } from '@/data/texts/samples';
import { chunkJapanese } from '@/modules/reading/rsvp/chunker';
import { recordSession, type Session } from '@/modules/reading/sessions';
import {
  DEFAULT_READING_SETTINGS,
  getTrainingSettings,
  loadReadingSettings,
  saveReadingSettings,
  type ReadingSettings,
} from '@/modules/reading/settings';
import { SummaryView } from '@/modules/reading/summary';
import { ZReadingRunnerView } from '@/modules/reading/z-reading/ZReadingRunnerView';
import { ZReadingSetupView } from '@/modules/reading/z-reading/ZReadingSetupView';
import type { FixationCount } from '@/modules/reading/z-reading/engine';
import { getDefaultAudioBackend } from '@/platform/audio';
import { getDefaultStorageAdapter } from '@/platform/storage';

type Phase = 'setup' | 'running' | 'summary';

interface RunSummary {
  avgCpm: number;
  durationMs: number;
  aborted: boolean;
}

export default function ZReadingScreen(): React.ReactElement {
  const params = useLocalSearchParams<{ direct?: string | string[] }>();
  const direct = Array.isArray(params.direct) ? params.direct[0] : params.direct;
  const isDirect = direct === '1';
  const [phase, setPhase] = useState<Phase>(isDirect ? 'running' : 'setup');
  const [sampleId, setSampleId] = useState<string>(DEFAULT_SAMPLE_ID);
  const [fixations, setFixations] = useState<FixationCount>(2);
  const [settings, setSettings] = useState<ReadingSettings>(DEFAULT_READING_SETTINGS);
  const [hydrated, setHydrated] = useState(false);
  const [runSummary, setRunSummary] = useState<RunSummary | null>(null);
  const [recorded, setRecorded] = useState(false);
  const [sessionId, setSessionId] = useState<string>(() => `z-reading-${Date.now()}`);
  const [startedAt, setStartedAt] = useState<string>(() => new Date().toISOString());

  const storage = useMemo(() => getDefaultStorageAdapter(), []);

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      const loaded = await loadReadingSettings(storage);
      if (!cancelled) {
        setSettings(loaded);
        setHydrated(true);
        if (loaded.sampleId) setSampleId(loaded.sampleId);
        const ts = getTrainingSettings(loaded);
        if (ts.zPinCount) setFixations(ts.zPinCount as FixationCount);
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

  const chunks = useMemo(() => chunkJapanese(sample.body), [sample]);

  const goSetup = (): void => {
    setRunSummary(null);
    setRecorded(false);
    setSessionId(`z-reading-${Date.now()}`);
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
    setPhase('summary');
  };

  // セッション記録（機能 15）
  useEffect(() => {
    if (phase !== 'summary' || recorded) return;
    const session: Session = {
      id: sessionId,
      startedAt,
      endedAt: new Date().toISOString(),
      methods: ['z-reading'],
      avgCpm: runSummary?.avgCpm ?? settings.cpm,
      wordsEncountered: 0,
      responses: { known: 0, unknown: 0, unseen: 0 },
    };
    void recordSession(storage, session).then(() => setRecorded(true));
  }, [phase, recorded, sessionId, startedAt, runSummary, settings.cpm, storage]);

  const goHome = (): void => {
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace('/' as never);
    }
  };

  switch (phase) {
    case 'setup':
      return (
        <ZReadingSetupView
          selectedSampleId={sampleId}
          onChangeSample={setSampleId}
          fixationsPerLine={fixations}
          onChangeFixationsPerLine={setFixations}
          settings={settings}
          onChangeSettings={updateSettings}
          onStart={goRunning}
          onBack={goHome}
        />
      );
    case 'running':
      return (
        <ZReadingRunnerView
          chunks={chunks}
          cpm={settings.cpm}
          fixationsPerLine={fixations}
          metronome={settings.metronome}
          onMetronomeChange={(m) => updateSettings({ ...settings, metronome: m })}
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
          title="Z 字読み 完了"
          subtitle={`固定点 ${fixations} 個 / 行`}
          avgCpm={runSummary?.avgCpm ?? settings.cpm}
          durationMs={runSummary?.durationMs ?? 0}
          encounteredWords={[]}
          responses={[]}
          sampleTitle={sample.title}
          sampleAuthor={sample.author}
          onAgain={goSetup}
          onHome={goHome}
        />
      );
  }
}
