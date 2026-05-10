/**
 * プリセットセッション定義のテスト（仕様書 機能 13 / v1.3）。
 *
 * v1.3：3 つのおすすめプリセットに視点追従が含まれる。単語フォーカスは
 * PRESETS から外して非表示にしているが、PRESET_WORD_FOCUS / getPresetById は
 * 引き続き定義 / 取得できる（単発実行用に保持）。
 */

import {
  formatDuration,
  getPresetById,
  PRESET_3MIN_TRY,
  PRESET_5MIN_STANDARD,
  PRESET_10MIN_DEEP,
  PRESET_WORD_FOCUS,
  PRESETS,
  presetMethodLabel,
  totalDurationSec,
} from '@/modules/reading/presets';

describe('PRESETS（一覧 / v1.3）', () => {
  test('表示プリセットは 3 種（仕様書 機能 13：3 種類以上）', () => {
    expect(PRESETS.length).toBe(3);
  });

  test('単語フォーカスは PRESETS には含まれない（v1.3 で非表示）', () => {
    expect(PRESETS).not.toContain(PRESET_WORD_FOCUS);
  });

  test('全プリセットが id / label / steps を持つ', () => {
    for (const p of PRESETS) {
      expect(typeof p.id).toBe('string');
      expect(p.id.length).toBeGreaterThan(0);
      expect(typeof p.label).toBe('string');
      expect(p.steps.length).toBeGreaterThan(0);
    }
  });

  test('ID は重複しない', () => {
    const ids = PRESETS.map((p) => p.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  test('3 つのおすすめプリセットには視点追従（trace）が含まれる', () => {
    for (const p of PRESETS) {
      const methods = p.steps.map((s) => s.method);
      expect(methods).toContain('trace');
    }
  });
});

describe('PRESET_3MIN_TRY（3 分お試し）', () => {
  test('1 ステップ目は眼筋', () => {
    expect(PRESET_3MIN_TRY.steps[0]?.method).toBe('eye');
  });

  test('視点追従が含まれる', () => {
    const methods = PRESET_3MIN_TRY.steps.map((s) => s.method);
    expect(methods).toContain('trace');
  });

  test('合計時間は 180 秒（3 分）', () => {
    expect(totalDurationSec(PRESET_3MIN_TRY)).toBe(180);
  });

  test('ラベルは「3 分お試し」', () => {
    expect(PRESET_3MIN_TRY.label).toBe('3 分お試し');
  });

  test('RSVP / チャンクステップは noVocab=true', () => {
    for (const step of PRESET_3MIN_TRY.steps) {
      if (step.method === 'rsvp' || step.method === 'chunk') {
        expect(step.params?.noVocab).toBe(true);
      }
    }
  });
});

describe('全プリセットの RSVP / チャンク読みステップは英単語挿入を無効', () => {
  for (const preset of [PRESET_3MIN_TRY, PRESET_5MIN_STANDARD, PRESET_10MIN_DEEP]) {
    test(`${preset.label} の RSVP / チャンクステップは noVocab=true`, () => {
      for (const step of preset.steps) {
        if (step.method === 'rsvp' || step.method === 'chunk') {
          expect(step.params?.noVocab).toBe(true);
        }
      }
    });
  }
});

describe('PRESET_5MIN_STANDARD（5 分標準）', () => {
  test('合計 300 秒（5 分）', () => {
    expect(totalDurationSec(PRESET_5MIN_STANDARD)).toBe(300);
  });

  test('視点追従が含まれる', () => {
    expect(PRESET_5MIN_STANDARD.steps.some((s) => s.method === 'trace')).toBe(true);
  });
});

describe('PRESET_10MIN_DEEP（10 分しっかり）', () => {
  test('合計 600 秒', () => {
    expect(totalDurationSec(PRESET_10MIN_DEEP)).toBe(600);
  });

  test('視点追従が含まれる', () => {
    expect(PRESET_10MIN_DEEP.steps.some((s) => s.method === 'trace')).toBe(true);
  });
});

describe('PRESET_WORD_FOCUS（単語フォーカス、v1.3 で非表示）', () => {
  test('1 ステップだけ（タキスト 英単語モード）', () => {
    expect(PRESET_WORD_FOCUS.steps.length).toBe(1);
    expect(PRESET_WORD_FOCUS.steps[0]?.method).toBe('tachist');
    expect(PRESET_WORD_FOCUS.steps[0]?.params?.tachistMode).toBe('en');
  });

  test('PRESETS には含まれない', () => {
    expect(PRESETS).not.toContain(PRESET_WORD_FOCUS);
  });
});

describe('totalDurationSec', () => {
  test('全ステップの和を返す', () => {
    const sum = PRESET_3MIN_TRY.steps.reduce((s, st) => s + st.durationSec, 0);
    expect(totalDurationSec(PRESET_3MIN_TRY)).toBe(sum);
  });
});

describe('formatDuration', () => {
  test('60 秒未満は「約 N 秒」', () => {
    const tiny: typeof PRESET_3MIN_TRY = {
      ...PRESET_3MIN_TRY,
      steps: [{ method: 'rsvp' as const, durationSec: 30 }],
    };
    expect(formatDuration(tiny)).toBe('約 30 秒');
  });

  test('ちょうど分単位は「約 N 分」', () => {
    expect(formatDuration(PRESET_10MIN_DEEP)).toBe('約 10 分');
  });

  test('端数秒は「約 N 分 M 秒」', () => {
    const odd: typeof PRESET_3MIN_TRY = {
      ...PRESET_3MIN_TRY,
      steps: [
        { method: 'rsvp' as const, durationSec: 90 },
        { method: 'chunk' as const, durationSec: 35 },
      ],
    };
    expect(formatDuration(odd)).toBe('約 2 分 5 秒');
  });
});

describe('getPresetById', () => {
  test('表示プリセットは取得できる', () => {
    expect(getPresetById('try-3min')).toBe(PRESET_3MIN_TRY);
    expect(getPresetById('standard-5min')).toBe(PRESET_5MIN_STANDARD);
    expect(getPresetById('deep-10min')).toBe(PRESET_10MIN_DEEP);
  });

  test('非表示の単語フォーカスも getPresetById では引ける', () => {
    expect(getPresetById('word-focus')).toBe(PRESET_WORD_FOCUS);
  });

  test('存在しない ID は undefined', () => {
    expect(getPresetById('does-not-exist')).toBeUndefined();
  });
});

describe('presetMethodLabel', () => {
  test('全 6 手法が日本語ラベルになる', () => {
    expect(presetMethodLabel('rsvp')).toBe('RSVP');
    expect(presetMethodLabel('chunk')).toBe('チャンク読み');
    expect(presetMethodLabel('eye')).toBe('眼筋トレ');
    expect(presetMethodLabel('tachist')).toBe('タキストスコープ');
    expect(presetMethodLabel('meta')).toBe('メタガイディング');
    expect(presetMethodLabel('trace')).toBe('視点追従');
  });
});
