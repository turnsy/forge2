import { ChevronDown, type LucideIcon } from "lucide-react-native";
import type { ReactNode } from "react";
import { Pressable, ScrollView } from "react-native";
import { makeStyles, useTheme } from "@/theme/theme";
import { radius, space } from "@/theme/tokens";
import { Text } from "./text";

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

/** Chips that scroll sideways when they don't fit. */
export function ChipRow({ label, children }: { label: string; children: ReactNode }) {
  const styles = useStyles();
  return (
    <ScrollView
      horizontal
      role="toolbar"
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
  menu: { gap: space.xs, marginRight: space.xs, backgroundColor: colors.raised },
  pressed: { opacity: 0.7 },
  label: { maxWidth: 200 },
}));
