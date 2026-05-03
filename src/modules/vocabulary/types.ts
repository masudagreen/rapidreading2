/**
 * vocabulary モジュールの公開型
 *
 * 仕様書 セクション 11（Word/Response/...）と 11.1（StorageAdapter/SpeakAdapter）
 * を反映。
 *
 * 重要：このファイルは純粋 TypeScript として書かれており、
 * react-native / expo-* / DOM API のいずれにも依存しないこと（機能 9 の R1）。
 */

export type TOEICLevel = '<=500' | '500-700' | '700-900' | '900+';

export type ResponseValue = 'known' | 'unknown' | 'unseen';

/**
 * Word の種別（v1.1 新規）。
 *
 * - `word` … 通常の英単語（v1.0 と同じ）
 * - `idiom` … 英熟語（look forward to 等の連語、v1.1 で追加）
 *
 * 出題フィルタの主キー。`partOfSpeech` と冗長だが両方持つ（後方互換）。
 */
export type WordKind = 'word' | 'idiom';

/** 出題フィルタで使う kind 値。`'any'` は単語と熟語が混在。 */
export type WordKindFilter = WordKind | 'any';

export interface WordExample {
  en: string;
  ja: string;
}

export interface Word {
  id: string;
  en: string;
  ja: string;
  partOfSpeech: string;
  /**
   * v1.1 新規。出題フィルタの主キー。
   * v1.0 形式のデータからロードした場合は `'word'` で補完される（マイグレーション）。
   */
  kind: WordKind;
  toeicLevel: TOEICLevel;
  examples?: WordExample[];
  source: 'preset' | 'user';
  /** 発音時のヒント（IPA / 補助情報など）。任意。 */
  audioHint?: string;
}

export interface Response {
  wordId: string;
  response: ResponseValue;
  /** ISO8601 timestamp */
  at: string;
  sessionId: string;
}

export interface ProgressByLevel {
  level: TOEICLevel;
  encountered: number;
  known: number;
  unknown: number;
  unseen: number;
}

export interface Progress {
  totalEncountered: number;
  totalKnown: number;
  totalUnknown: number;
  totalUnseen: number;
  byLevel: ProgressByLevel[];
}

/**
 * StorageAdapter
 *
 * ネイティブでは AsyncStorage、Web では localStorage を背後に持つ。
 * テスト環境ではインメモリ実装を DI する。
 */
export interface StorageAdapter {
  getItem(key: string): Promise<string | null>;
  setItem(key: string, value: string): Promise<void>;
  removeItem(key: string): Promise<void>;
}

/**
 * SpeakAdapter
 *
 * ネイティブでは expo-speech、Web では Web Speech API を背後に持つ。
 * テスト環境ではモック実装を DI する。
 */
export interface SpeakAdapter {
  speak(text: string, options?: { language?: string }): void;
  cancel(): void;
  isAvailable(): boolean;
}

export interface GetNextWordOptions {
  level?: TOEICLevel | 'all';
  excludeIds?: string[];
  /**
   * v1.1 新規。出題対象の Word.kind フィルタ。
   *
   * - `'word'` … 単語のみ
   * - `'idiom'` … 熟語のみ
   * - `'any'` … 単語と熟語が混在（既定）
   *
   * 省略時は `'any'` 動作。v1.0 既存呼び出し元は変更不要（後方互換）。
   */
  kind?: WordKindFilter;
}

export interface ImportResult {
  ok: boolean;
  error?: string;
}
