import { useEffect, useMemo, useRef, useState, type ComponentRef, type ReactNode } from "react";
import { Animated, Pressable, ScrollView, View } from "react-native";
import { makeStyles, useTheme } from "@/theme/theme";
import { radius, space, typeScale } from "@/theme/tokens";
import { useSlidingHighlight, type Slot } from "./use-sliding-highlight";

export type ChipTab = {
  label: string;
  /** Marks progress. */
  dot?: "success" | "warning";
};

/** Choices of different widths in a row that scrolls when they don't fit. Slides like the tab picker. */
export function ChipTabs({
  label,
  items,
  index,
  onSelect,
  leading,
}: {
  /** Names the group for screen readers. */
  label: string;
  items: readonly ChipTab[];
  index: number;
  onSelect: (index: number) => void;
  /** Scrolls along in front of the choices. */
  leading?: ReactNode;
}) {
  const styles = useStyles();
  const { colors } = useTheme();
  const scroller = useRef<ComponentRef<typeof ScrollView>>(null);
  const [measured, setMeasured] = useState<Record<number, Slot>>({});
  const [start, setStart] = useState(0);
  const [visibleWidth, setVisibleWidth] = useState(0);
  const [contentWidth, setContentWidth] = useState(0);
  const [holding, setHolding] = useState(false);
  const count = items.length;
  const slots = useMemo(() => {
    const all = Array.from({ length: count }, (_, position) => measured[position]);
    return count > 0 && all.every(Boolean) ? all : null;
  }, [count, measured]);
  const { offset, ready, handlers } = useSlidingHighlight({ slots, index, onSelect, needsJs: true });
  const overflows = contentWidth > visibleWidth + 1;

  const slot = slots?.[index];
  const middle = slot ? start + slot.x + slot.width / 2 : null;
  useEffect(() => {
    if (!overflows || middle === null) return;
    const x = Math.min(Math.max(middle - visibleWidth / 2, 0), contentWidth - visibleWidth);
    scroller.current?.scrollTo({ x, animated: true });
  }, [contentWidth, middle, overflows, visibleWidth]);

  const xs = slots?.map(({ x }) => x) ?? [];
  const alone = xs.length < 2;
  const width = !slots
    ? 0
    : alone
      ? slots[0].width
      : offset.interpolate({ inputRange: xs, outputRange: slots.map((each) => each.width), extrapolate: "clamp" });

  /** Each label changes as the highlight passes behind it, so it is always readable. */
  function labelColor(position: number) {
    if (!ready || alone) return position === index ? colors.background : colors.muted;
    return offset.interpolate({
      inputRange: xs,
      outputRange: xs.map((_, other) => (other === position ? colors.background : colors.muted)),
      extrapolate: "clamp",
    });
  }

  return (
    <ScrollView
      ref={scroller}
      horizontal
      role="tablist"
      accessibilityLabel={label}
      // Holding the highlight drags it. Anywhere else scrolls, if there is more to see.
      scrollEnabled={overflows && !holding}
      showsHorizontalScrollIndicator={false}
      onLayout={(event) => setVisibleWidth(event.nativeEvent.layout.width)}
      onContentSizeChange={setContentWidth}
      style={styles.scroller}
      contentContainerStyle={styles.row}
    >
      {leading}
      <View
        {...handlers}
        onMoveShouldSetResponderCapture={(event) =>
          (holding || !overflows) && handlers.onMoveShouldSetResponderCapture(event)
        }
        onLayout={(event) => setStart(event.nativeEvent.layout.x)}
        onTouchEnd={() => setHolding(false)}
        onTouchCancel={() => setHolding(false)}
        style={styles.tabs}
      >
        {ready ? (
          <Animated.View style={[styles.highlight, { width, transform: [{ translateX: offset }] }]} />
        ) : null}
        {items.map((item, position) => (
          <Pressable
            key={position}
            role="tab"
            aria-selected={position === index}
            accessibilityLabel={
              item.dot ? `${item.label}, ${item.dot === "success" ? "completed" : "skipped sets"}` : item.label
            }
            onLayout={({ nativeEvent: { layout } }) =>
              setMeasured((current) =>
                current[position]?.x === layout.x && current[position].width === layout.width
                  ? current
                  : { ...current, [position]: { x: layout.x, width: layout.width } },
              )
            }
            onTouchStart={() => setHolding(position === index)}
            onPress={() => onSelect(position)}
            style={[styles.chip, !ready && position === index && styles.selected]}
          >
            {item.dot ? <View style={[styles.dot, styles[item.dot], position === index && styles.dotSelected]} /> : null}
            <Animated.Text
              numberOfLines={1}
              maxFontSizeMultiplier={1.6}
              style={[typeScale.label, styles.label, { color: labelColor(position) }]}
            >
              {item.label}
            </Animated.Text>
          </Pressable>
        ))}
      </View>
    </ScrollView>
  );
}

const useStyles = makeStyles((colors) => ({
  scroller: { flexGrow: 0, marginHorizontal: -(space.xl - 4) },
  row: { gap: space.xs, paddingHorizontal: space.xl - 4 },
  // Dragging would otherwise select the labels in a browser.
  tabs: { flexDirection: "row", gap: space.xs, userSelect: "none" },
  chip: {
    flexDirection: "row",
    alignItems: "center",
    gap: space.sm,
    minHeight: 40,
    paddingHorizontal: space.md + 2,
    borderRadius: radius.full,
  },
  selected: { backgroundColor: colors.text },
  highlight: {
    position: "absolute",
    top: 0,
    bottom: 0,
    left: 0,
    borderRadius: radius.full,
    backgroundColor: colors.text,
  },
  label: { maxWidth: 200 },
  dot: { width: 6, height: 6, borderRadius: radius.full },
  dotSelected: { backgroundColor: colors.background },
  success: { backgroundColor: colors.success },
  warning: { backgroundColor: colors.warning },
}));
