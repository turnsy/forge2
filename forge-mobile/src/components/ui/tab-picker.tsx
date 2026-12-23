import { useMemo, useState, type ComponentType } from "react";
import { Animated, Pressable } from "react-native";
import { makeStyles, useTheme } from "@/theme/theme";
import { radius } from "@/theme/tokens";
import { Glass } from "./glass";
import { evenSlots, useSlidingHighlight } from "./use-sliding-highlight";

type TabIcon = ComponentType<{ size?: number; color?: string; strokeWidth?: number }>;

/** Only the icon shows. The title is read aloud by screen readers. */
export type TabItem = { name: string; title: string; icon: TabIcon };

export const TAB_PICKER_HEIGHT = 56;
const INSET = 4;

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
  const slots = useMemo(() => evenSlots(width, items.length, INSET), [width, items.length]);
  const { offset, shown, ready, handlers } = useSlidingHighlight({ slots, index, onSelect });

  return (
    <Glass
      {...handlers}
      role="tablist"
      style={styles.picker}
      onLayout={(event) => setWidth(event.nativeEvent.layout.width)}
    >
      {ready ? (
        <Animated.View style={[styles.lens, { width: slots?.[0].width, transform: [{ translateX: offset }] }]} />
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
            <Icon size={24} strokeWidth={selected ? 2.2 : 1.8} color={selected ? colors.accent : colors.text} />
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
    left: 0,
    borderRadius: radius.full,
    backgroundColor: colors.lens,
  },
  tab: { flex: 1, minWidth: 0, alignItems: "center", justifyContent: "center" },
}));
