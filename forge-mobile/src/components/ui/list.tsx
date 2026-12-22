import { Check, ChevronRight, type LucideIcon } from "lucide-react-native";
import { Children, type ReactNode } from "react";
import { Pressable, View } from "react-native";
import { makeStyles, useTheme } from "@/theme/theme";
import { radius, space } from "@/theme/tokens";
import { Text, type TextTone } from "./text";

/** Rows in one rounded surface, separated by hairlines. */
export function ListGroup({ title, children }: { title?: string; children: ReactNode }) {
  const styles = useStyles();
  const rows = Children.toArray(children);
  if (rows.length === 0) return null;
  return (
    <View style={styles.section}>
      {title ? (
        <Text variant="caption" tone="muted" style={styles.sectionTitle}>
          {title}
        </Text>
      ) : null}
      <View style={styles.group}>
        {rows.map((row, index) => (
          <View key={index} style={index > 0 && styles.divided}>
            {row}
          </View>
        ))}
      </View>
    </View>
  );
}

export function ListRow({
  title,
  subtitle,
  value,
  leading,
  icon: Icon,
  trailing,
  actions,
  footer,
  tone = "text",
  selected,
  onPress,
  disabled = false,
  accessibilityLabel,
}: {
  title: string;
  subtitle?: string;
  /** Muted text at the end of the row. */
  value?: string;
  leading?: ReactNode;
  icon?: LucideIcon;
  /** Replaces the chevron a pressable row shows. Null leaves the space empty. */
  trailing?: ReactNode;
  /** Buttons of their own beside a pressable row. */
  actions?: ReactNode;
  footer?: ReactNode;
  tone?: TextTone;
  /** Turns the row into a choice with a checkmark. */
  selected?: boolean;
  onPress?: () => void;
  disabled?: boolean;
  accessibilityLabel?: string;
}) {
  const styles = useStyles();
  const { colors } = useTheme();
  const content = (
    <>
      {leading ?? (Icon ? <Icon size={20} color={colors[tone === "text" ? "muted" : tone]} /> : null)}
      <View style={styles.body}>
        <Text variant="label" tone={tone} numberOfLines={2}>
          {title}
        </Text>
        {subtitle ? (
          <Text variant="caption" tone="muted" numberOfLines={2}>
            {subtitle}
          </Text>
        ) : null}
        {footer}
      </View>
      {value ? (
        <Text variant="label" tone="muted" numeric style={styles.value} numberOfLines={1}>
          {value}
        </Text>
      ) : null}
      {selected !== undefined ? (
        <View style={[styles.check, selected && styles.checked]}>
          {selected ? <Check size={14} strokeWidth={3} color={colors.onAccent} /> : null}
        </View>
      ) : (
        <TrailingContent trailing={trailing} pressable={onPress !== undefined && !actions} />
      )}
    </>
  );
  if (!onPress) return <View style={[styles.row, disabled && styles.disabled]}>{content}</View>;
  const row = (
    <Pressable
      role={selected === undefined ? "button" : "checkbox"}
      aria-checked={selected}
      accessibilityLabel={accessibilityLabel ?? [title, subtitle, value].filter(Boolean).join(", ")}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [styles.row, actions ? styles.beside : null, pressed && styles.pressed, disabled && styles.disabled]}
    >
      {content}
    </Pressable>
  );
  if (!actions) return row;
  return (
    <View style={styles.withActions}>
      {row}
      {actions}
    </View>
  );
}

function TrailingContent({ trailing, pressable }: { trailing: ReactNode; pressable: boolean }) {
  const { colors } = useTheme();
  // The wrapper centres badges, which align themselves to the start elsewhere.
  if (trailing !== undefined) return trailing === null ? null : <View>{trailing}</View>;
  return pressable ? <ChevronRight size={18} color={colors.faint} /> : null;
}

const useStyles = makeStyles((colors) => ({
  section: { gap: space.sm },
  sectionTitle: { paddingHorizontal: space.xs },
  group: {
    overflow: "hidden",
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.line,
    backgroundColor: colors.surface,
  },
  divided: { borderTopWidth: 1, borderTopColor: colors.line },
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: space.md,
    minHeight: 58,
    paddingHorizontal: space.lg,
    paddingVertical: space.md,
  },
  beside: { flex: 1, minWidth: 0 },
  withActions: { flexDirection: "row", alignItems: "center", paddingRight: space.xs },
  pressed: { backgroundColor: colors.raised },
  disabled: { opacity: 0.45 },
  body: { flex: 1, minWidth: 0, gap: 2 },
  value: { flexShrink: 0, maxWidth: "55%" },
  check: {
    width: 22,
    height: 22,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: radius.full,
    borderWidth: 1.5,
    borderColor: colors.faint,
  },
  checked: { borderColor: colors.accent, backgroundColor: colors.accent },
}));
