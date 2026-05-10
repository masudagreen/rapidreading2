/**
 * RSVP 訓練の Expo Router エントリポイント。
 *
 * Sprint 5 で「訓練 → 3 択レビュー → サマリー」のコア体験フローに統合していたが、
 * **v1.1 Sprint 9（V1）で英単語ハイライトを完全削除**：
 *   - `interleaveVocabulary` 呼び出しを廃止
 *   - チャンクは `chunkJapanese(sample.body)` の結果（string[]）をそのまま渡す
 *   - 訓練完走後はレビュー画面（機能 11）をスキップしてサマリー直行
 *   - サマリーは `wordsEncountered = 0` の n=0 状態で表示される
 *
 * **v1.1 Sprint 9（V2）で「続きから / 最初から」UI を追加**：
 *   - `Settings.readingPositions[textId]` を参照し、>0 なら ResumeFromCard 表示
 *   - 訓練中は現在位置を 1 秒間隔でデバウンス保存
 *   - 完走時は該当キーを削除（未読扱いに戻る）
 *   - 中断（× / 一時停止 → 終了）時は最後の位置を保持
 */

import { router, useLocalSearchParams } from 'expo-router';
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';

import { SAMPLE_TEXTS, DEFAULT_SAMPLE_ID, type SampleText } from '@/data/texts/samples';
import { chunkJapanese } from '@/modules/reading/rsvp/chunker';
import { RsvpCountdownView } from '@/modules/reading/rsvp/RsvpCountdownView';
import { RsvpRunnerView } from '@/modules/reading/rsvp/RsvpRunnerView';
import { RsvpSetupView } from '@/modules/reading/rsvp/RsvpSetupView';
import { recordSession, type Session } from '@/modules/reading/sessions';
import {
  clearReadingPosition,
  DEFAULT_READING_SETTINGS,
  getReadingPosition,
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

/** 訓練中の readingPositions 保存頻度（ms）。1 秒間隔で十分。 */
const POSITION_SAVE_DEBOUNCE_MS = 1000;

export default function RsvpScreen(): React.ReactElement {
  const params = useLocalSearchParams<{ direct?: string | string[] }>();
  const direct = Array.isArray(params.direct) ? params.direct[0] : params.direct;
  const isDirect = direct === '1';
  const [phase, setPhase] = useState<Phase>(isDirect ? 'countdown' : 'setup');
  const [settings, setSettings] = useState<ReadingSettings>(DEFAULT_READING_SETTINGS);
  const [hydrated, setHydrated] = useState(false);
  const [sampleId, setSampleId] = useState<string>(DEFAULT_SAMPLE_ID);
  const [runSummary, setRunSummary] = useState<RunSummary | null>(null);
  const [sessionId, setSessionId] = useState<string>(() => `rsvp-${Date.now()}`);
  const [startedAt, setStartedAt] = useState<string>(() => new Date().toISOString());
  const [recorded, setRecorded] = useState(false);
  /** 訓練開始時の位置（0=最初から、>0=続きから）。 */
  const [startPosition, setStartPosition] = useState<number>(0);

  const storage = useMemo(() => getDefaultStorageAdapter(), []);
  const lastSavedPositionRef = useRef<number>(0);
  const lastSavedAtRef = useRef<number>(0);
  const settingsRef = useRef<ReadingSettings>(settings);
  settingsRef.current = settings;

  // 初回ロード：保存済み設定 + vocabulary hydrate（TOEIC レベル設定の反映用、
  // v1.1 では機能 1 内では使われないが、設定共有のため hydrate は引き続き走らせる）
  useEffect(() => {
    let cancelled = false;
    void (async () => {
      await vocabulary.hydrate();
      const loaded = await loadReadingSettings(storage);
      if (!cancelled) {
        setSettings(loaded);
        setHydrated(true);
        // 共通サンプル文設定が保存されていればそれを使う
        if (loaded.sampleId) setSampleId(loaded.sampleId);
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

  // v1.1: ハイライトなし。文章 → 文節列（string[]）をそのまま Runner に渡す。
  // 「続きから」のときは、startPosition 文字目を含むチャンク以降に絞る。
  const { chunks, chunkOffsets } = useMemo(() => {
    const all = chunkJapanese(sample.body);
    // 各チャンクの文字位置（cumulative offset）を計算
    const offsets: number[] = [];
    let cursor = 0;
    for (const c of all) {
      offsets.push(cursor);
      cursor += c.length;
    }
    if (startPosition <= 0) {
      return { chunks: all, chunkOffsets: offsets };
    }
    // startPosition 以上で最初のチャンクを探す
    let startIdx = 0;
    for (let i = 0; i < offsets.length; i += 1) {
      if (offsets[i]! >= startPosition) {
        startIdx = i;
        break;
      }
      // 最後まで見つからなければ末尾
      startIdx = i + 1;
    }
    if (startIdx >= all.length) {
      // すでに完走している → 全部
      return { chunks: all, chunkOffsets: offsets };
    }
    return {
      chunks: all.slice(startIdx),
      chunkOffsets: offsets.slice(startIdx),
    };
    // sampleId / sessionId / startPosition が変わると更新
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sample, sessionId, startPosition]);

  /** 訓練中、現在のチャンクインデックスから文字位置を保存（デバウンス）。 */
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
    // 「もう 1 回」相当：新しいセッション ID で再開
    setSessionId(`rsvp-${Date.now()}`);
    setRunSummary(null);
    setRecorded(false);
    setStartPosition(0);
    if (isDirect) {
      // direct 起動では setup を経由せず即カウントダウンへ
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
    if (s.aborted) {
      // 中断時：最後の位置を保持（saveProgress で既に書き込まれているのでそのまま）
      // → サマリーへ
    } else {
      // 完走時：readingPositions[textId] を削除（未読扱いに戻す）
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
  // v1.1: wordsEncountered = 0 / responses = 0 の n=0 セッション
  useEffect(() => {
    if (phase !== 'summary' || recorded) return;
    const session: Session = {
      id: sessionId,
      startedAt,
      endedAt: new Date().toISOString(),
      methods: ['rsvp'],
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
        <RsvpSetupView
          settings={settings}
          onChangeSettings={updateSettings}
          selectedSampleId={sampleId}
          onChangeSample={setSampleId}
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
        <RsvpRunnerView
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
