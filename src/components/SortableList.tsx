/**
 * SortableList — 縦並びリストの長押し & ドラッグで並替えする汎用コンポーネント（v1.3）。
 *
 * - 長押し（200ms）でドラッグ開始
 * - ドラッグ中はその要素が浮き、他の要素はずれて挿入位置を示す
 * - 離すと onReorder(fromIdx, toIdx) を呼ぶ
 *
 * 純粋 RN（PanResponder + Animated）。web / iOS / Android 共通で動作。
 * 各行は固定高さの想定（onLayout で実測）。
 */

import React, { useRef, useState } from 'react';
import {
  Animated,
  PanResponder,
  StyleSheet,
  View,
  type LayoutChangeEvent,
  type PanResponderInstance,
} from 'react-native';

export interface SortableListProps<T> {
  items: readonly T[];
  /** 要素の安定 key を返す（再描画時の identity に使う）。 */
  keyExtractor: (item: T, index: number) => string;
  /**
   * 要素を描画する。`dragHandlers` を任意の View に展開すると、
   * その View が長押しドラッグハンドルになる。展開しなければドラッグ不可（disabled 行）。
   */
  renderItem: (
    item: T,
    index: number,
    dragHandlers: object,
    isActive: boolean,
  ) => React.ReactElement;
  /** 並替え発生時のコールバック。 */
  onReorder: (fromIdx: number, toIdx: number) => void;
  /** 長押し判定の遅延（ms）。既定 200。 */
  longPressMs?: number;
  testID?: string;
}

export function SortableList<T>(
  props: SortableListProps<T>,
): React.ReactElement {
  const { items, keyExtractor, renderItem, onReorder, longPressMs = 200, testID } = props;
  const heightsRef = useRef<number[]>([]);
  const offsetsRef = useRef<number[]>([]);
  const [activeIdx, setActiveIdx] = useState<number | null>(null);
  const [_, forceTick] = useState(0);
  void _;
  const dragYRef = useRef(0);
  const dyAnim = useRef(new Animated.Value(0)).current;
  const longPressTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const startYRef = useRef(0);
  const targetIdxRef = useRef<number | null>(null);

  const recalcOffsets = (): void => {
    const offsets: number[] = [];
    let acc = 0;
    for (const h of heightsRef.current) {
      offsets.push(acc);
      acc += h ?? 0;
    }
    offsetsRef.current = offsets;
  };

  const onItemLayout = (idx: number, e: LayoutChangeEvent): void => {
    heightsRef.current[idx] = e.nativeEvent.layout.height;
    recalcOffsets();
    forceTick((v) => (v + 1) % 1024);
  };

  const computeTargetIndex = (fromIdx: number, dy: number): number => {
    // dy ベースで「現在の中心位置」を計算し、最も近い候補 index を返す
    const heights = heightsRef.current;
    const offsets = offsetsRef.current;
    if (heights.length === 0) return fromIdx;
    const fromCenter =
      (offsets[fromIdx] ?? 0) + (heights[fromIdx] ?? 0) / 2 + dy;
    let best = 0;
    let bestDiff = Number.POSITIVE_INFINITY;
    for (let i = 0; i < heights.length; i += 1) {
      const center = (offsets[i] ?? 0) + (heights[i] ?? 0) / 2;
      const diff = Math.abs(center - fromCenter);
      if (diff < bestDiff) {
        bestDiff = diff;
        best = i;
      }
    }
    return best;
  };

  const responders = useRef<Map<number, PanResponderInstance>>(new Map());
  const responderHandlers = (idx: number): object => {
    if (!responders.current.has(idx)) {
      const r = PanResponder.create({
        onStartShouldSetPanResponder: () => true,
        onMoveShouldSetPanResponder: (_e, g) => Math.abs(g.dy) > 4,
        onPanResponderTerminationRequest: () => false,
        onPanResponderGrant: (e, _g) => {
          startYRef.current = e.nativeEvent.pageY;
          dragYRef.current = 0;
          dyAnim.setValue(0);
          // 長押しで activate
          if (longPressTimerRef.current) clearTimeout(longPressTimerRef.current);
          longPressTimerRef.current = setTimeout(() => {
            setActiveIdx(idx);
          }, longPressMs);
        },
        onPanResponderMove: (_e, g) => {
          if (longPressTimerRef.current && Math.abs(g.dy) > 8) {
            // 大きく動いたら長押し成立を早める
            clearTimeout(longPressTimerRef.current);
            longPressTimerRef.current = null;
            setActiveIdx(idx);
          }
          dragYRef.current = g.dy;
          dyAnim.setValue(g.dy);
          targetIdxRef.current = computeTargetIndex(idx, g.dy);
          forceTick((v) => (v + 1) % 1024);
        },
        onPanResponderRelease: () => {
          if (longPressTimerRef.current) {
            clearTimeout(longPressTimerRef.current);
            longPressTimerRef.current = null;
          }
          const target = targetIdxRef.current;
          targetIdxRef.current = null;
          if (target !== null && target !== idx) {
            onReorder(idx, target);
          }
          setActiveIdx(null);
          dyAnim.setValue(0);
          dragYRef.current = 0;
        },
        onPanResponderTerminate: () => {
          if (longPressTimerRef.current) {
            clearTimeout(longPressTimerRef.current);
            longPressTimerRef.current = null;
          }
          targetIdxRef.current = null;
          setActiveIdx(null);
          dyAnim.setValue(0);
          dragYRef.current = 0;
        },
      });
      responders.current.set(idx, r);
    }
    return responders.current.get(idx)!.panHandlers;
  };

  // ドラッグ中に他の行をどれだけ動かすか（active 行のサイズだけシフト）
  const activeHeight =
    activeIdx !== null ? (heightsRef.current[activeIdx] ?? 0) : 0;
  const target = activeIdx !== null ? targetIdxRef.current : null;

  return (
    <View testID={testID}>
      {items.map((item, idx) => {
        const isActive = activeIdx === idx;
        // active 行：dy で上下に持ち上げる（z-index 上）
        // 他の行：active が自分の方向に向かって動いていたら、半分だけシフト
        let translate: number = 0;
        if (activeIdx !== null && !isActive && target !== null) {
          if (idx > activeIdx && idx <= target) translate = -activeHeight;
          else if (idx < activeIdx && idx >= target) translate = activeHeight;
        }
        return (
          <Animated.View
            key={keyExtractor(item, idx)}
            onLayout={(e) => onItemLayout(idx, e)}
            style={[
              styles.row,
              isActive
                ? {
                    transform: [{ translateY: dyAnim }],
                    zIndex: 10,
                    elevation: 6,
                    opacity: 0.95,
                  }
                : {
                    transform: [{ translateY: translate }],
                  },
            ]}
          >
            {renderItem(item, idx, responderHandlers(idx), isActive)}
          </Animated.View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    width: '100%',
  },
});
