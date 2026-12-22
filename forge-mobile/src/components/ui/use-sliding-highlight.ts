import { useEffect, useRef, useState } from "react";
import { Animated, Platform, type GestureResponderEvent } from "react-native";

/** Where one choice sits inside its row. */
export type Slot = { x: number; width: number };

/** Movement that turns a tap into a drag. */
const DRAG_START = 8;

export function evenSlots(width: number, count: number, inset: number): Slot[] | null {
  if (width <= 0 || count === 0) return null;
  const each = (width - inset * 2) / count;
  return Array.from({ length: count }, (_, position) => ({ x: inset + each * position, width: each }));
}

/** The highlight behind a row of choices. It slides to the chosen one, and can be dragged to another. */
export function useSlidingHighlight({
  slots,
  index,
  onSelect,
  disabled = false,
  needsJs = false,
}: {
  /** Null until the row has been measured. Keep the same array while nothing moves. */
  slots: readonly Slot[] | null;
  index: number;
  onSelect: (index: number) => void;
  disabled?: boolean;
  /** Set when more than the position is animated, such as width or color. */
  needsJs?: boolean;
}) {
  const [offset] = useState(() => new Animated.Value(0));
  const [dragIndex, setDragIndex] = useState<number | null>(null);
  const startX = useRef(0);
  const placedIn = useRef<readonly Slot[] | null>(null);
  const target = slots?.[index]?.x;
  const useNativeDriver = !needsJs && Platform.OS !== "web";

  useEffect(() => {
    if (dragIndex !== null || target === undefined) return;
    // Only a change of choice slides. A row that was just laid out starts in place.
    if (placedIn.current !== slots) {
      placedIn.current = slots;
      offset.setValue(target);
      return;
    }
    const move = Animated.spring(offset, { toValue: target, speed: 18, bounciness: 5, useNativeDriver });
    move.start();
    return () => move.stop();
  }, [dragIndex, offset, slots, target, useNativeDriver]);

  /** How far the highlight has been dragged, kept inside the row, and the choice it is nearest. */
  function locate(event: GestureResponderEvent) {
    if (!slots || target === undefined) return null;
    const moved = target + event.nativeEvent.pageX - startX.current;
    const x = Math.min(Math.max(moved, slots[0].x), slots[slots.length - 1].x);
    const distances = slots.map((slot) => Math.abs(slot.x - x));
    return { x, nearest: distances.indexOf(Math.min(...distances)) };
  }

  return {
    offset,
    /** The choice to draw as selected, which follows the finger during a drag. */
    shown: dragIndex ?? index,
    ready: target !== undefined,
    handlers: {
      onStartShouldSetResponderCapture: (event: GestureResponderEvent) => {
        startX.current = event.nativeEvent.pageX;
        return false;
      },
      onMoveShouldSetResponderCapture: (event: GestureResponderEvent) =>
        !disabled && target !== undefined && Math.abs(event.nativeEvent.pageX - startX.current) > DRAG_START,
      // True stops a page or row around this from scrolling away with the finger.
      onResponderGrant: () => true,
      onResponderTerminationRequest: () => false,
      onResponderMove: (event: GestureResponderEvent) => {
        const place = locate(event);
        if (!place) return;
        offset.setValue(place.x);
        setDragIndex(place.nearest);
      },
      onResponderRelease: (event: GestureResponderEvent) => {
        const place = locate(event);
        setDragIndex(null);
        if (place && place.nearest !== index) onSelect(place.nearest);
      },
      onResponderTerminate: () => setDragIndex(null),
    },
  };
}
