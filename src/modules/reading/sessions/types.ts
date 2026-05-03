/**
 * Session 完了イベントの統一型（Sprint 7）。
 *
 * Sprint 6 までに各訓練 Runner（RSVP / chunk / eye / tachist / meta /
 * peripheral / z-reading / preset）はそれぞれ異なる `onCompleted` シグネチャ
 * （avgCpm/durationMs だけ、durationMs だけ、setsCompleted のみ ...）を
 * 持っていた。Sprint 7 のダッシュボード（機能 15）と JSON エクスポート
 * （機能 16）のために、各 Runner の生データを「Session」に正規化して
 * record する。
 *
 * 仕様書 セクション 11 の Session 型と一致させる：
 *   id / startedAt / endedAt / methods / avgCpm / wordsEncountered /
 *   responses { known, unknown, unseen }
 *
 * 拡張：眼筋トレ（CPM 持たない）の指標を捨てないため `eyeWarmupSets`
 * を任意フィールドで追加。
 *
 * 純粋 TypeScript（フレームワーク非依存）。reading モジュール内で完結。
 */

export interface SessionResponses {
  known: number;
  unknown: number;
  unseen: number;
}

export interface Session {
  /** ユニーク ID（呼び出し側生成、`<method>-<timestamp>` 等）。 */
  id: string;
  /** 開始時刻 ISO8601。 */
  startedAt: string;
  /** 終了時刻 ISO8601。 */
  endedAt: string;
  /** 訓練手法（複数可、プリセットや自由組み立てでは複数）。 */
  methods: string[];
  /** 平均 CPM（CPM を持たない手法は 0）。 */
  avgCpm: number;
  /** 出会った単語数（英単語チャンクの登場数。眼筋など 0 もあり）。 */
  wordsEncountered: number;
  /** レビュー結果の集計（スキップ時は全 0）。 */
  responses: SessionResponses;
  /** 眼筋トレで完了したセット数（任意）。 */
  eyeWarmupSets?: number;
}

export interface SessionStats {
  /** セッション数（保持上限内）。 */
  totalSessions: number;
  /** 直近 30 セッションの平均 CPM 折れ線用（古い順 → 新しい順）。 */
  cpmSeries: { sessionId: string; avgCpm: number; endedAt: string }[];
  /** 直近 30 セッションの平均 CPM の単純平均。データなしで 0。 */
  averageCpm: number;
  /** 累計の出会った単語（重複は呼び出し側 vocabulary が管理。ここは延べ）。 */
  totalWordsEncountered: number;
  /** 累計レスポンス（known / unknown / unseen の合計、延べ）。 */
  totalResponses: SessionResponses;
  /** 連続日数（streak）。今日まで継続している日数。 */
  streakDays: number;
}
