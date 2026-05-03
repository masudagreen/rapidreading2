/**
 * Z 字読み訓練（機能 7）の公開エクスポート。
 */

export {
  FIXATION_COUNT_OPTIONS,
  abort,
  chunksToLines,
  createZReading,
  highlightPosition,
  isCompleted,
  lineDurationMs,
  progressRatio,
  remainingMs,
  start,
  totalDurationMs,
} from './engine';
export type {
  CreateZReadingArgs,
  FixationCount,
  ZHighlightPos,
  ZReadingLine,
  ZReadingState,
} from './engine';

export { ZReadingSetupView } from './ZReadingSetupView';
export type { ZReadingSetupViewProps } from './ZReadingSetupView';

export { ZReadingRunnerView } from './ZReadingRunnerView';
export type { ZReadingRunnerViewProps } from './ZReadingRunnerView';
