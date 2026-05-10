/**
 * SessionBuilder の純粋関数テスト（Sprint 7 / 機能 12）。
 */

import {
  adjustStepDuration,
  BUILDER_DURATION_STEP,
  clampStepDuration,
  makeStepFromCatalog,
  METHOD_CATALOG,
  moveStep,
  removeStep,
  toCustomPreset,
  totalBuilderDuration,
  type BuilderStep,
} from '@/modules/reading/builder';

describe('METHOD_CATALOG', () => {
  test('v1.3：6 つの手法が登録（trace を含む）', () => {
    expect(METHOD_CATALOG.length).toBe(6);
    const methods = METHOD_CATALOG.map((e) => e.method);
    expect(methods).toEqual(
      expect.arrayContaining(['rsvp', 'chunk', 'meta', 'tachist', 'eye', 'trace']),
    );
  });

  test('全エントリに label / emoji / description / defaultDurationSec が定義', () => {
    for (const e of METHOD_CATALOG) {
      expect(typeof e.label).toBe('string');
      expect(e.label.length).toBeGreaterThan(0);
      expect(typeof e.emoji).toBe('string');
      expect(typeof e.description).toBe('string');
      expect(e.defaultDurationSec).toBeGreaterThan(0);
    }
  });
});

describe('makeStepFromCatalog', () => {
  test('uid / method / durationSec / params がコピーされる', () => {
    const entry = METHOD_CATALOG[0]!;
    const step = makeStepFromCatalog(entry);
    expect(typeof step.uid).toBe('string');
    expect(step.uid.length).toBeGreaterThan(0);
    expect(step.method).toBe(entry.method);
    expect(step.durationSec).toBe(entry.defaultDurationSec);
    expect(step.params).toEqual(entry.defaultParams);
  });

  test('uid は呼び出すたび異なる', () => {
    const a = makeStepFromCatalog(METHOD_CATALOG[0]!);
    const b = makeStepFromCatalog(METHOD_CATALOG[0]!);
    expect(a.uid).not.toBe(b.uid);
  });
});

describe('moveStep', () => {
  test('上に移動', () => {
    const arr = [1, 2, 3, 4];
    expect(moveStep(arr, 2, 0)).toEqual([3, 1, 2, 4]);
  });

  test('下に移動', () => {
    const arr = [1, 2, 3, 4];
    expect(moveStep(arr, 1, 3)).toEqual([1, 3, 4, 2]);
  });

  test('範囲外 from は元の配列を返す', () => {
    const arr = [1, 2, 3];
    expect(moveStep(arr, 5, 0)).toEqual([1, 2, 3]);
  });

  test('to が範囲外なら端にクランプ', () => {
    const arr = [1, 2, 3];
    expect(moveStep(arr, 0, 99)).toEqual([2, 3, 1]);
    expect(moveStep(arr, 2, -5)).toEqual([3, 1, 2]);
  });
});

describe('removeStep', () => {
  test('指定 idx を取り除く', () => {
    expect(removeStep([1, 2, 3, 4], 1)).toEqual([1, 3, 4]);
  });

  test('範囲外 idx は元の配列', () => {
    expect(removeStep([1, 2, 3], 99)).toEqual([1, 2, 3]);
  });
});

describe('totalBuilderDuration', () => {
  test('合計秒数', () => {
    const steps: BuilderStep[] = [
      makeStepFromCatalog(METHOD_CATALOG[0]!),
      makeStepFromCatalog(METHOD_CATALOG[1]!),
    ];
    expect(totalBuilderDuration(steps)).toBe(
      METHOD_CATALOG[0]!.defaultDurationSec + METHOD_CATALOG[1]!.defaultDurationSec,
    );
  });

  test('空配列は 0', () => {
    expect(totalBuilderDuration([])).toBe(0);
  });
});

describe('clampStepDuration（v1.3：5 秒刻み）', () => {
  test('5 秒刻みに丸める', () => {
    expect(clampStepDuration(7)).toBe(5);
    expect(clampStepDuration(8)).toBe(10);
    expect(clampStepDuration(123)).toBe(125);
  });

  test('下限・上限にクランプ', () => {
    expect(clampStepDuration(0)).toBe(5);
    expect(clampStepDuration(-100)).toBe(5);
    expect(clampStepDuration(99999)).toBe(1800);
  });

  test('NaN は下限', () => {
    expect(clampStepDuration(Number.NaN)).toBe(5);
  });
});

describe('adjustStepDuration（5 秒刻みで増減）', () => {
  test('+1 で 5 秒増える', () => {
    const arr: BuilderStep[] = [
      { uid: 'a', method: 'rsvp', durationSec: 60 },
    ];
    const next = adjustStepDuration(arr, 0, 1);
    expect(next[0]?.durationSec).toBe(60 + BUILDER_DURATION_STEP);
  });

  test('-2 で 10 秒減る', () => {
    const arr: BuilderStep[] = [
      { uid: 'a', method: 'rsvp', durationSec: 60 },
    ];
    const next = adjustStepDuration(arr, 0, -2);
    expect(next[0]?.durationSec).toBe(50);
  });

  test('下限以下にクランプ', () => {
    const arr: BuilderStep[] = [
      { uid: 'a', method: 'rsvp', durationSec: 5 },
    ];
    const next = adjustStepDuration(arr, 0, -10);
    expect(next[0]?.durationSec).toBe(5);
  });
});

describe('toCustomPreset', () => {
  test('Preset 形式に変換、id は custom-* で始まる', () => {
    const steps: BuilderStep[] = [
      makeStepFromCatalog(METHOD_CATALOG[0]!),
      makeStepFromCatalog(METHOD_CATALOG[2]!),
    ];
    const preset = toCustomPreset(steps);
    expect(preset.id).toMatch(/^custom-/);
    expect(preset.label).toBe('自由組み立て');
    expect(preset.steps.length).toBe(2);
    expect(preset.steps[0]?.method).toBe(steps[0]!.method);
    expect(preset.steps[1]?.method).toBe(steps[1]!.method);
  });
});
