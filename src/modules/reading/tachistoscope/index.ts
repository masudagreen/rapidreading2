/**
 * タキストスコープ訓練（機能 5）の公開エクスポート。
 */

export {
  DEFAULT_BLANK_MS,
  FLASH_MS_OPTIONS,
  ROUND_COUNT_OPTIONS,
  abortTachist,
  createTachist,
  currentItem,
  extractShortWordsFromJapanese,
  pickTachistItems,
  progressRatio,
  remaining,
  tickTachist,
} from './engine';
export type {
  CreateTachistArgs,
  TachistFlashMs,
  TachistMode,
  TachistPhase,
  TachistRoundCount,
  TachistState,
} from './engine';

export { useTachistoscope } from './useTachistoscope';
export type {
  UseTachistoscopeArgs,
  UseTachistoscopeResult,
} from './useTachistoscope';

export { TachistoscopeSetupView } from './TachistoscopeSetupView';
export type { TachistoscopeSetupViewProps } from './TachistoscopeSetupView';

export { TachistoscopeRunnerView } from './TachistoscopeRunnerView';
export type { TachistoscopeRunnerViewProps } from './TachistoscopeRunnerView';
