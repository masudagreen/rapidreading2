/**
 * 視点追従英単語訓練（機能 20）モジュールの公開エクスポート。
 *
 * 仕様書 V1.1 / 機能 20。Sprint 10 で新規追加。
 */

export {
  EYE_TRACE_PATTERNS,
  PATTERN_DURATION_MS,
  patternLabel,
  pointAt,
} from './patterns';
export type { EyeTracePattern, TracePoint } from './patterns';

export {
  abort,
  clampLaps,
  createEngine,
  currentPattern,
  currentPatternIndex,
  patternChanged,
  patternElapsedMs,
  remainingMs,
  sessionProgress,
  tick,
  TOTAL_PATTERNS,
  totalTrainingMs,
} from './engine';
export type {
  CreateEngineOptions,
  TraceEngineState,
  TracePhase,
} from './engine';

export { EyeTraceSetupView } from './EyeTraceSetupView';
export type { EyeTraceSetupViewProps } from './EyeTraceSetupView';

export {
  DEFAULT_TRACE_SPEED_SCALE,
  EyeTraceRunnerView,
  MAX_TRACE_SPEED_SCALE,
  MIN_TRACE_SPEED_SCALE,
} from './EyeTraceRunnerView';
export type { EyeTraceRunnerViewProps } from './EyeTraceRunnerView';
