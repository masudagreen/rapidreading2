/**
 * メタガイディング訓練（機能 3）の公開エクスポート。
 */

export {
  abort,
  chunkCountForWidthLines,
  createMetaGuiding,
  guidePosition,
  highlightRange,
  isCompleted,
  progressRatio,
  remainingMs,
  start,
  totalDurationMs,
} from './engine';
export type {
  HighlightRange,
  HighlightWidthLines,
  MetaGuidingArgs,
  MetaGuidingState,
} from './engine';

export { MetaGuidingSetupView } from './MetaGuidingSetupView';
export type { MetaGuidingSetupViewProps } from './MetaGuidingSetupView';

export { MetaGuidingRunnerView } from './MetaGuidingRunnerView';
export type { MetaGuidingRunnerViewProps } from './MetaGuidingRunnerView';
