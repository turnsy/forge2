import { ChevronDown, type LucideIcon } from "lucide-react-native";
import type { ReactNode } from "react";
import { Pressable, ScrollView, View } from "react-native";
import { makeStyles, useTheme } from "@/theme/theme";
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
      {dot ? <View style={[styles.dot, styles[dot], selected && styles.dotSelected]} /> : null}
      <Text variant="label" tone={selected ? "background" : "muted"} numberOfLines={1} style={styles.label}>
        {label}
      </Text>
    </Pressable>
  );
}

/** Opens a list of choices and shows the current one. */
export function MenuChip({ label, onPress }: { label: string; onPress: () => void }) {
  const styles = useStyles();
  const { colors } = useTheme();
  return (
    <Pressable
      role="button"
      accessibilityLabel={`${label}, change`}
      onPress={onPress}
      style={({ pressed }) => [styles.chip, styles.menu, pressed && styles.pressed]}
    >
      <Text variant="label" numberOfLines={1} style={styles.label}>
        {label}
      </Text>
      <ChevronDown size={16} color={colors.muted} />
    </Pressable>
  );
}

/** Does something rather than choosing something, such as adding or removing a filter. */
export function ActionChip({
  label,
  icon: Icon,
  accessibilityLabel = label,
  onPress,
}: {
  label: string;
  icon: LucideIcon;
  accessibilityLabel?: string;
  onPress: () => void;
}) {
  const styles = useStyles();
  const { colors } = useTheme();
  return (
    <Pressable
      role="button"
      accessibilityLabel={accessibilityLabel}
      onPress={onPress}
      style={({ pressed }) => [styles.chip, styles.menu, pressed && styles.pressed]}
    >
      <Text variant="label" numberOfLines={1} style={styles.label}>
        {label}
      </Text>
      <Icon size={16} color={colors.muted} />
    </Pressable>
  );
}

export function ChipRow({
  label,
  role = "tablist",
  children,
}: {
  label: string;
  role?: "tablist" | "toolbar";
  children: ReactNode;
}) {
  const styles = useStyles();
  return (
    <ScrollView
      horizontal
      role={role}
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
  row: { gap: space.xs, paddingHorizontal: space.xl - 4 },
  chip: {
    flexDirection: "row",
    alignItems: "center",
    gap: space.sm,
    minHeight: 40,
    paddingHorizontal: space.md + 2,
    borderRadius: radius.full,
  },
  selected: { backgroundColor: colors.text },
  menu: { gap: space.xs, marginRight: space.xs, backgroundColor: colors.raised },
  pressed: { opacity: 0.7 },
  label: { maxWidth: 200 },
  dot: { width: 6, height: 6, borderRadius: radius.full },
  dotSelected: { backgroundColor: colors.background },
  success: { backgroundColor: colors.success },
  warning: { backgroundColor: colors.warning },
}));
