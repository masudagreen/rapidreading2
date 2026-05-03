/**
 * メトロノームエンジン（純粋ロジック）
 *
 * 仕様書 機能 8：
 * - BPM 60〜240、10 刻み
 * - 音量 3 段階（小 / 中 / 大）
 * - 再生中の BPM 変更にその場で追随
 *
 * 実際の音声再生は呼び出し側（`useMetronome`）が AudioBackend 経由で行う。
 * このエンジンは「次のクリックタイミング」「BPM の正規化」だけを担う純粋関数。
 */

export type MetronomeVolume = 'S' | 'M' | 'L';

export interface MetronomeSettings {
  enabled: boolean;
  bpm: number;
  volume: MetronomeVolume;
}

export const MIN_BPM = 60;
export const MAX_BPM = 240;
export const BPM_STEP = 10;

/** 既定設定。仕様書 11 章 Settings.metronome の既定に準拠（120 BPM、中、OFF）。 */
export const DEFAULT_METRONOME: MetronomeSettings = {
  enabled: false,
  bpm: 120,
  volume: 'M',
};

/** BPM を範囲内・10 刻みに正規化する。 */
export function clampBpm(value: number): number {
  if (!Number.isFinite(value)) return DEFAULT_METRONOME.bpm;
  // 10 刻みに丸める
  const stepped = Math.round(value / BPM_STEP) * BPM_STEP;
  return Math.min(MAX_BPM, Math.max(MIN_BPM, stepped));
}

/** 1 拍の周期（ms）。 */
export function intervalMs(bpm: number): number {
  const clamped = clampBpm(bpm);
  return Math.round((60 / clamped) * 1000);
}

/** 音量レベルを 0..1 のゲインに変換。 */
export function volumeToGain(volume: MetronomeVolume): number {
  switch (volume) {
    case 'S':
      return 0.15;
    case 'M':
      return 0.4;
    case 'L':
      return 0.8;
  }
}

/**
 * 「最後にクリックを鳴らした時刻」と「現在時刻」から、追加で何回クリックを鳴らすべきかを返す。
 * 主にテストでロジック検証する用途。実装上は requestAnimationFrame で 1 拍ずつスケジュールする。
 */
export function clicksToFire(
  lastClickAtMs: number,
  nowMs: number,
  bpm: number,
): number {
  if (nowMs <= lastClickAtMs) return 0;
  const ivl = intervalMs(bpm);
  if (ivl <= 0) return 0;
  return Math.floor((nowMs - lastClickAtMs) / ivl);
}

/** 部分更新（toggle / setBpm / setVolume）。状態は呼び出し側で保持。 */
export function toggleEnabled(s: MetronomeSettings): MetronomeSettings {
  return { ...s, enabled: !s.enabled };
}

export function setBpm(s: MetronomeSettings, bpm: number): MetronomeSettings {
  return { ...s, bpm: clampBpm(bpm) };
}

export function stepBpm(s: MetronomeSettings, deltaSteps: number): MetronomeSettings {
  return setBpm(s, s.bpm + deltaSteps * BPM_STEP);
}

export function setVolume(
  s: MetronomeSettings,
  volume: MetronomeVolume,
): MetronomeSettings {
  return { ...s, volume };
}
