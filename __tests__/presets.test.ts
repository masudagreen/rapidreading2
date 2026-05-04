/**
 * プリセットセッション定義のテスト（仕様書 機能 13 / Sprint 4 部分）。
 *
 * 「3 分お試し」プリセットが仕様通りの構成（合計 3 分前後、RSVP + チャンクの順）
 * になっていること、ID 検索 / 整形ヘルパが正しく動くことを保証する。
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

describe('PRESETS（一覧）', () => {
  test('Sprint 7 では 4 種のプリセットが存在（仕様書 機能 13：3 種類以上）', () => {
    expect(PRESETS.length).toBe(4);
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

  test('仕様書 機能 13 の 4 プリセットがすべて含まれる', () => {
    expect(PRESETS).toContain(PRESET_3MIN_TRY);
    expect(PRESETS).toContain(PRESET_5MIN_STANDARD);
    expect(PRESETS).toContain(PRESET_10MIN_DEEP);
    expect(PRESETS).toContain(PRESET_WORD_FOCUS);
  });
});

describe('PRESET_3MIN_TRY（3 分お試し）', () => {
  test('1 ステップ目は眼筋（仕様書通り）', () => {
    expect(PRESET_3MIN_TRY.steps[0]?.method).toBe('eye');
  });

  test('2 ステップ目は RSVP', () => {
    expect(PRESET_3MIN_TRY.steps[1]?.method).toBe('rsvp');
  });

  test('合計時間は 150 秒（眼筋 30s + RSVP 120s）', () => {
    expect(totalDurationSec(PRESET_3MIN_TRY)).toBe(150);
  });

  test('ラベルは「3 分お試し」', () => {
    expect(PRESET_3MIN_TRY.label).toBe('3 分お試し');
  });

  test('RSVP ステップは英単語挿入を無効（noVocab=true）', () => {
    const rsvpStep = PRESET_3MIN_TRY.steps.find((s) => s.method === 'rsvp');
    expect(rsvpStep?.params?.noVocab).toBe(true);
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
  test('眼筋 → RSVP → チャンクの順', () => {
    expect(PRESET_5MIN_STANDARD.steps.map((s) => s.method)).toEqual([
      'eye',
      'rsvp',
      'chunk',
    ]);
  });

  test('合計 270 秒（仕様書「5 分標準」目安、レビュー除く）', () => {
    expect(totalDurationSec(PRESET_5MIN_STANDARD)).toBe(270);
  });
});

describe('PRESET_10MIN_DEEP（10 分しっかり）', () => {
  test('5 ステップ：眼筋 → RSVP → チャンク → メタ → タキスト', () => {
    expect(PRESET_10MIN_DEEP.steps.map((s) => s.method)).toEqual([
      'eye',
      'rsvp',
      'chunk',
      'meta',
      'tachist',
    ]);
  });

  test('合計 600 秒 = 10 分', () => {
    expect(totalDurationSec(PRESET_10MIN_DEEP)).toBe(600);
  });
});

describe('PRESET_WORD_FOCUS（単語フォーカス）', () => {
  test('1 ステップだけ（タキスト 英単語モード）', () => {
    expect(PRESET_WORD_FOCUS.steps.length).toBe(1);
    expect(PRESET_WORD_FOCUS.steps[0]?.method).toBe('tachist');
    expect(PRESET_WORD_FOCUS.steps[0]?.params?.tachistMode).toBe('en');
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
  test('既存 ID で取得できる', () => {
    expect(getPresetById('try-3min')).toBe(PRESET_3MIN_TRY);
    expect(getPresetById('standard-5min')).toBe(PRESET_5MIN_STANDARD);
    expect(getPresetById('deep-10min')).toBe(PRESET_10MIN_DEEP);
    expect(getPresetById('word-focus')).toBe(PRESET_WORD_FOCUS);
  });

  test('存在しない ID は undefined', () => {
    expect(getPresetById('does-not-exist')).toBeUndefined();
  });
});

describe('presetMethodLabel', () => {
  test('全 5 手法が日本語ラベルになる', () => {
    expect(presetMethodLabel('rsvp')).toBe('RSVP');
    expect(presetMethodLabel('chunk')).toBe('チャンク読み');
    expect(presetMethodLabel('eye')).toBe('眼筋トレ');
    expect(presetMethodLabel('tachist')).toBe('タキストスコープ');
    expect(presetMethodLabel('meta')).toBe('メタガイディング');
  });
});
