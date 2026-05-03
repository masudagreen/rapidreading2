/**
 * greetingForHour 純関数のテスト（Sprint 8 / screens.md 8.x）。
 *
 * 仕様：
 *  - 5:00〜10:59 → おはようございます ☀
 *  - 11:00〜17:59 → こんにちは
 *  - 18:00〜22:59 → こんばんは 🌙
 *  - 23:00〜4:59 → お疲れさまです
 */

import { greetingForHour } from '@/../app/(tabs)/index';

describe('greetingForHour', () => {
  it('朝（5〜10 時）は「おはようございます」', () => {
    expect(greetingForHour(5).text).toBe('おはようございます');
    expect(greetingForHour(7).text).toBe('おはようございます');
    expect(greetingForHour(10).text).toBe('おはようございます');
    expect(greetingForHour(7).emoji).toBe('☀');
  });

  it('昼（11〜17 時）は「こんにちは」', () => {
    expect(greetingForHour(11).text).toBe('こんにちは');
    expect(greetingForHour(13).text).toBe('こんにちは');
    expect(greetingForHour(17).text).toBe('こんにちは');
  });

  it('夜（18〜22 時）は「こんばんは」', () => {
    expect(greetingForHour(18).text).toBe('こんばんは');
    expect(greetingForHour(21).text).toBe('こんばんは');
    expect(greetingForHour(22).text).toBe('こんばんは');
    expect(greetingForHour(20).emoji).toBe('🌙');
  });

  it('深夜・未明（23, 0, 1〜4 時）は「お疲れさまです」', () => {
    expect(greetingForHour(23).text).toBe('お疲れさまです');
    expect(greetingForHour(0).text).toBe('お疲れさまです');
    expect(greetingForHour(2).text).toBe('お疲れさまです');
    expect(greetingForHour(4).text).toBe('お疲れさまです');
  });
});
