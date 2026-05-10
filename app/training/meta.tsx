/**
 * メタガイディング訓練 Expo Router エントリポイント（機能 3 / Sprint 6）。
 *
 * - setup → running → summary（vocabulary 連携なし、文章単独）
 */

import { router, useLocalSearchParams } from 'expo-router';
import React, { useEffect, useMemo, useState } from 'react';

import { SAMPLE_TEXTS, DEFAULT_SAMPLE_ID, type SampleText } from '@/data/texts/samples';
import { MetaGuidingRunnerView } from '@/modules/reading/meta-guiding/MetaGuidingRunnerView';
import { MetaGuidingSetupView } from '@/modules/reading/meta-guiding/MetaGuidingSetupView';
import type { HighlightWidthLines } from '@/modules/reading/meta-guiding/engine';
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
import { getDefaultAudioBackend } from '@/platform/audio';
import { getDefaultStorageAdapter } from '@/platform/storage';

type Phase = 'setup' | 'running' | 'summary';

interface RunSummary {
  avgCpm: number;
  durationMs: number;
  aborted: boolean;
}

export default function MetaGuidingScreen(): React.ReactElement {
  const params = useLocalSearchParams<{ direct?: string | string[] }>();
  const direct = Array.isArray(params.direct) ? params.direct[0] : params.direct;
  const isDirect = direct === '1';
  const [phase, setPhase] = useState<Phase>(isDirect ? 'running' : 'setup');
  const [sampleId, setSampleId] = useState<string>(DEFAULT_SAMPLE_ID);
  const [widthLines, setWidthLines] = useState<HighlightWidthLines>(2);
  const [settings, setSettings] = useState<ReadingSettings>(DEFAULT_READING_SETTINGS);
  const [hydrated, setHydrated] = useState(false);
  const [runSummary, setRunSummary] = useState<RunSummary | null>(null);
  const [recorded, setRecorded] = useState(false);
  const [sessionId, setSessionId] = useState<string>(() => `meta-${Date.now()}`);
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
        if (ts.metaWidthLines) setWidthLines(ts.metaWidthLines);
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
    setSessionId(`meta-${Date.now()}`);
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

  const goHome = (): void => {
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace('/' as never);
    }
  };

  // セッション記録（機能 15）
  useEffect(() => {
    if (phase !== 'summary' || recorded) return;
    const session: Session = {
      id: sessionId,
      startedAt,
      endedAt: new Date().toISOString(),
      methods: ['meta'],
      avgCpm: runSummary?.avgCpm ?? settings.cpm,
      wordsEncountered: 0,
      responses: { known: 0, unknown: 0, unseen: 0 },
    };
    void recordSession(storage, session).then(() => setRecorded(true));
  }, [phase, recorded, sessionId, startedAt, runSummary, settings.cpm, storage]);

  switch (phase) {
    case 'setup':
      return (
        <MetaGuidingSetupView
          selectedSampleId={sampleId}
          onChangeSample={setSampleId}
          widthLines={widthLines}
          onChangeWidthLines={setWidthLines}
          settings={settings}
          onChangeSettings={updateSettings}
          onStart={goRunning}
          onBack={goHome}
        />
      );
    case 'running':
      return (
        <MetaGuidingRunnerView
          chunks={chunks}
          cpm={settings.cpm}
          widthLines={widthLines}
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
          title="メタガイディング 完了"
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
