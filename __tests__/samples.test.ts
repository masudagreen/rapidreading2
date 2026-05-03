/**
 * サンプル文章 5 作品のロード確認（Sprint 8 / 仕様書 6 章）。
 *
 * 5 作品の同梱、出典 URL、著者没年（パブリックドメイン要件）、抜粋量を検証。
 */

import { DEFAULT_SAMPLE_ID, SAMPLE_TEXTS, getSampleById } from '@/data/texts/samples';

describe('SAMPLE_TEXTS', () => {
  it('5 作品が同梱されている（仕様書 6 章）', () => {
    expect(SAMPLE_TEXTS.length).toBeGreaterThanOrEqual(5);
  });

  it('5 作品とも著者没年が 1956 年以前（パブリックドメイン）', () => {
    // 1956 年以前なら 2026 - 70 = 1956 で 70 年経過済み
    for (const sample of SAMPLE_TEXTS) {
      expect(sample.authorDeceasedYear).toBeLessThanOrEqual(1956);
    }
  });

  it('5 作品とも青空文庫の出典 URL を持つ', () => {
    for (const sample of SAMPLE_TEXTS) {
      expect(sample.sourceUrl).toMatch(/^https:\/\/www\.aozora\.gr\.jp\//);
    }
  });

  it('5 作品とも本文が 200 文字以上ある（速読訓練に十分）', () => {
    for (const sample of SAMPLE_TEXTS) {
      expect(sample.body.length).toBeGreaterThanOrEqual(200);
    }
  });

  it('id がユニーク', () => {
    const ids = SAMPLE_TEXTS.map((s) => s.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it('仕様書 6 章の 5 作家を全カバー（夏目漱石 / 芥川龍之介 / 太宰治 / 宮沢賢治 / 新美南吉）', () => {
    const authors = SAMPLE_TEXTS.map((s) => s.author);
    expect(authors).toEqual(
      expect.arrayContaining([
        '夏目漱石',
        '芥川龍之介',
        '太宰治',
        '宮沢賢治',
        '新美南吉',
      ]),
    );
  });

  it('DEFAULT_SAMPLE_ID で getSampleById が成功する', () => {
    const got = getSampleById(DEFAULT_SAMPLE_ID);
    expect(got).toBeDefined();
    expect(got?.id).toBe(DEFAULT_SAMPLE_ID);
  });

  it('存在しない id で getSampleById は undefined', () => {
    expect(getSampleById('nonexistent')).toBeUndefined();
  });
});
