import { useEffect, useRef, useState, type ComponentType } from "react";
import { Animated, Platform, Pressable, type GestureResponderEvent } from "react-native";
import { makeStyles, useTheme } from "@/theme/theme";
import { fonts, radius } from "@/theme/tokens";
import { Glass } from "./glass";
import { Text } from "./text";

type TabIcon = ComponentType<{ size?: number; color?: string; strokeWidth?: number }>;

export type TabItem = { name: string; title: string; icon: TabIcon };

export const TAB_PICKER_HEIGHT = 62;
const INSET = 4;
/** Movement that turns a tap into a drag. */
const DRAG_START = 8;

/** Floating glass navigation. Tap a tab, or slide the highlight to it. */
export function TabPicker({
  items,
  index,
  onSelect,
}: {
  items: readonly TabItem[];
  index: number;
  onSelect: (index: number) => void;
}) {
  const styles = useStyles();
  const { colors } = useTheme();
  const [width, setWidth] = useState(0);
  const [offset] = useState(() => new Animated.Value(0));
  const [dragIndex, setDragIndex] = useState<number | null>(null);
  const startX = useRef(0);
  const tabWidth = width > 0 ? (width - INSET * 2) / items.length : 0;
  const shown = dragIndex ?? index;

  useEffect(() => {
    if (dragIndex !== null || tabWidth === 0) return;
    const move = Animated.spring(offset, {
      toValue: index * tabWidth,
      speed: 18,
      bounciness: 5,
      useNativeDriver: Platform.OS !== "web",
    });
    move.start();
    return () => move.stop();
  }, [dragIndex, index, offset, tabWidth]);

  /** How far the highlight has been dragged, kept inside the picker. */
  function dragOffset(event: GestureResponderEvent) {
    const moved = index * tabWidth + event.nativeEvent.pageX - startX.current;
    return Math.min(Math.max(moved, 0), tabWidth * (items.length - 1));
  }

  return (
    <Glass
      role="tablist"
      style={styles.picker}
      onLayout={(event) => setWidth(event.nativeEvent.layout.width)}
      onStartShouldSetResponderCapture={(event) => {
        startX.current = event.nativeEvent.pageX;
        return false;
      }}
      onMoveShouldSetResponderCapture={(event) =>
        tabWidth > 0 && Math.abs(event.nativeEvent.pageX - startX.current) > DRAG_START
      }
      onResponderMove={(event) => {
        const next = dragOffset(event);
        offset.setValue(next);
        setDragIndex(Math.round(next / tabWidth));
      }}
      onResponderRelease={(event) => {
        setDragIndex(null);
        onSelect(Math.round(dragOffset(event) / tabWidth));
      }}
      onResponderTerminate={() => setDragIndex(null)}
    >
      {tabWidth > 0 ? (
        <Animated.View style={[styles.lens, { width: tabWidth, transform: [{ translateX: offset }] }]} />
      ) : null}
      {items.map(({ name, title, icon: Icon }, position) => {
        const selected = position === shown;
        return (
          <Pressable
            key={name}
            role="tab"
            aria-selected={position === index}
            accessibilityLabel={title}
            onPress={() => onSelect(position)}
            style={styles.tab}
          >
            <Icon size={22} strokeWidth={selected ? 2.2 : 1.8} color={selected ? colors.accent : colors.text} />
            <Text variant="caption" maxFontSizeMultiplier={1.2} numberOfLines={1} style={styles.label}>
              {title}
            </Text>
          </Pressable>
        );
      })}
    </Glass>
  );
}

const useStyles = makeStyles((colors) => ({
  picker: {
    flexDirection: "row",
    width: "100%",
    height: TAB_PICKER_HEIGHT,
    padding: INSET,
    // Dragging would otherwise select the labels in a browser.
    userSelect: "none",
    borderRadius: radius.full,
  },
  lens: {
    position: "absolute",
    top: INSET,
    bottom: INSET,
    left: INSET,
    borderRadius: radius.full,
    backgroundColor: colors.lens,
  },
  tab: { flex: 1, minWidth: 0, alignItems: "center", justifyContent: "center", gap: 2 },
  label: { fontFamily: fonts.medium, fontSize: 11, lineHeight: 14 },
}));
