/**
 * 視幅拡大訓練（機能 4）の公開エクスポート。
 */

export {
  PERIPHERAL_WIDTH_OPTIONS,
  abortPeripheral,
  createPeripheral,
  currentPair,
  pairDurationMs,
  pairLength,
  progressRatio,
  remainingMs,
  splitToPairs,
  tickPeripheral,
  totalDurationMs,
} from './engine';
export type {
  CreatePeripheralArgs,
  PeripheralPair,
  PeripheralState,
  PeripheralWidth,
} from './engine';

export { PeripheralSetupView } from './PeripheralSetupView';
export type { PeripheralSetupViewProps } from './PeripheralSetupView';

export { PeripheralRunnerView } from './PeripheralRunnerView';
export type { PeripheralRunnerViewProps } from './PeripheralRunnerView';
