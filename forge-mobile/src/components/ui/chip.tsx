import type { ReactNode } from "react";
import { Pressable, ScrollView, View } from "react-native";
import { makeStyles } from "@/theme/theme";
import { radius, space } from "@/theme/tokens";
import { Text } from "./text";

/** One choice in a horizontally scrolling row. `dot` marks progress. */
export function Chip({
  label,
  selected = false,
  dot,
  onPress,
}: {
  label: string;
  selected?: boolean;
  dot?: "success" | "warning";
  onPress: () => void;
}) {
  const styles = useStyles();
  return (
    <Pressable
      role="tab"
      aria-selected={selected}
      accessibilityLabel={dot ? `${label}, ${dot === "success" ? "completed" : "skipped sets"}` : label}
      onPress={onPress}
      style={({ pressed }) => [styles.chip, selected && styles.selected, pressed && styles.pressed]}
    >
      {dot ? <View style={[styles.dot, styles[dot]]} /> : null}
      <Text variant="label" tone={selected ? "text" : "muted"} numberOfLines={1} style={styles.label}>
        {label}
      </Text>
    </Pressable>
  );
}

export function ChipRow({ label, children }: { label: string; children: ReactNode }) {
  const styles = useStyles();
  return (
    <ScrollView
      horizontal
      role="tablist"
      accessibilityLabel={label}
      showsHorizontalScrollIndicator={false}
      style={styles.scroller}
      contentContainerStyle={styles.row}
    >
      {children}
    </ScrollView>
  );
}

const useStyles = makeStyles((colors) => ({
  scroller: { flexGrow: 0, marginHorizontal: -(space.xl - 4) },
  row: { gap: space.sm, paddingHorizontal: space.xl - 4 },
  chip: {
    flexDirection: "row",
    alignItems: "center",
    gap: space.sm,
    minHeight: 40,
    paddingHorizontal: space.md + 2,
    borderRadius: radius.full,
    borderWidth: 1,
    borderColor: colors.line,
  },
  selected: { borderColor: colors.accent, backgroundColor: colors.accentSoft },
  pressed: { opacity: 0.7 },
  label: { maxWidth: 200 },
  dot: { width: 6, height: 6, borderRadius: radius.full },
  success: { backgroundColor: colors.success },
  warning: { backgroundColor: colors.warning },
}));
