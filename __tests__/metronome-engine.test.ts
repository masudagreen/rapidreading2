/**
 * メトロノームエンジンの単体テスト。
 */

import {
  BPM_STEP,
  clampBpm,
  clicksToFire,
  DEFAULT_METRONOME,
  intervalMs,
  MAX_BPM,
  MIN_BPM,
  setBpm,
  setVolume,
  stepBpm,
  toggleEnabled,
  volumeToGain,
} from '@/modules/training/metronome/engine';

describe('clampBpm', () => {
  test('範囲内 → そのまま（10 刻み）', () => {
    expect(clampBpm(120)).toBe(120);
    expect(clampBpm(180)).toBe(180);
  });

  test('範囲外 → クランプ', () => {
    expect(clampBpm(0)).toBe(MIN_BPM);
    expect(clampBpm(1000)).toBe(MAX_BPM);
    expect(clampBpm(-50)).toBe(MIN_BPM);
  });

  test('10 刻みに丸められる', () => {
    expect(clampBpm(123)).toBe(120);
    expect(clampBpm(127)).toBe(130);
    expect(clampBpm(125)).toBe(130); // 0.5 切り上げ
  });

  test('NaN / Infinity → デフォルト', () => {
    expect(clampBpm(NaN)).toBe(DEFAULT_METRONOME.bpm);
    expect(clampBpm(Infinity)).toBe(DEFAULT_METRONOME.bpm);
  });
});

describe('intervalMs', () => {
  test('60 BPM → 1000ms', () => {
    expect(intervalMs(60)).toBe(1000);
  });

  test('120 BPM → 500ms', () => {
    expect(intervalMs(120)).toBe(500);
  });

  test('240 BPM → 250ms', () => {
    expect(intervalMs(240)).toBe(250);
  });
});

describe('clicksToFire', () => {
  test('120 BPM で 1 秒経過 → 2 回', () => {
    expect(clicksToFire(0, 1000, 120)).toBe(2);
  });

  test('時刻が逆転している → 0', () => {
    expect(clicksToFire(1000, 500, 120)).toBe(0);
  });

  test('1 拍未満なら 0', () => {
    expect(clicksToFire(0, 100, 60)).toBe(0); // 1 秒未満
  });
});

describe('volumeToGain', () => {
  test('S < M < L', () => {
    expect(volumeToGain('S')).toBeLessThan(volumeToGain('M'));
    expect(volumeToGain('M')).toBeLessThan(volumeToGain('L'));
  });

  test('値域は 0..1', () => {
    for (const v of ['S', 'M', 'L'] as const) {
      const g = volumeToGain(v);
      expect(g).toBeGreaterThan(0);
      expect(g).toBeLessThanOrEqual(1);
    }
  });
});

describe('toggleEnabled / setBpm / stepBpm / setVolume', () => {
  test('toggleEnabled', () => {
    expect(toggleEnabled(DEFAULT_METRONOME).enabled).toBe(true);
    expect(toggleEnabled({ ...DEFAULT_METRONOME, enabled: true }).enabled).toBe(false);
  });

  test('setBpm はクランプ済みで反映', () => {
    expect(setBpm(DEFAULT_METRONOME, 1000).bpm).toBe(MAX_BPM);
    expect(setBpm(DEFAULT_METRONOME, 50).bpm).toBe(MIN_BPM);
  });

  test('stepBpm で 10 ずつ動く', () => {
    expect(stepBpm(DEFAULT_METRONOME, 1).bpm).toBe(DEFAULT_METRONOME.bpm + BPM_STEP);
    // 既定 60 BPM は MIN なので −1 してもクランプで MIN_BPM のまま
    const stepped = { ...DEFAULT_METRONOME, bpm: DEFAULT_METRONOME.bpm + BPM_STEP };
    expect(stepBpm(stepped, -1).bpm).toBe(DEFAULT_METRONOME.bpm);
  });

  test('setVolume', () => {
    expect(setVolume(DEFAULT_METRONOME, 'L').volume).toBe('L');
  });
});
