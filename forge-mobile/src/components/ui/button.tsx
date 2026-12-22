import type { LucideIcon } from "lucide-react-native";
import { ActivityIndicator, Pressable, View, type StyleProp, type ViewStyle } from "react-native";
import { makeStyles, useTheme } from "@/theme/theme";
import { radius, space, TOUCH_SIZE } from "@/theme/tokens";
import { Text, type TextTone } from "./text";

export type ButtonVariant = "primary" | "secondary" | "ghost" | "danger";

export type ButtonProps = {
  label: string;
  onPress: () => void;
  variant?: ButtonVariant;
  size?: "md" | "sm";
  icon?: LucideIcon;
  /** Shows a spinner and blocks presses while work is running. */
  loading?: boolean;
  disabled?: boolean;
  accessibilityLabel?: string;
  style?: StyleProp<ViewStyle>;
};

const tones: Record<ButtonVariant, TextTone> = {
  primary: "onAccent",
  secondary: "text",
  ghost: "accent",
  danger: "danger",
};

export function Button({
  label,
  onPress,
  variant = "primary",
  size = "md",
  icon: Icon,
  loading = false,
  disabled = false,
  accessibilityLabel,
  style,
}: ButtonProps) {
  const styles = useStyles();
  const { colors } = useTheme();
  const blocked = disabled || loading;
  const color = colors[tones[variant]];
  return (
    <Pressable
      role="button"
      accessibilityLabel={accessibilityLabel ?? label}
      accessibilityState={{ disabled: blocked, busy: loading }}
      disabled={blocked}
      hitSlop={size === "sm" ? 6 : undefined}
      onPress={onPress}
      style={({ pressed }) => [
        styles.base,
        styles[size],
        styles[variant],
        pressed && styles.pressed,
        disabled && styles.disabled,
        style,
      ]}
    >
      {loading ? (
        <ActivityIndicator size="small" color={color} />
      ) : Icon ? (
        <Icon size={size === "sm" ? 16 : 18} color={color} />
      ) : null}
      <View style={styles.label}>
        <Text variant="label" tone={tones[variant]} numberOfLines={1}>
          {label}
        </Text>
      </View>
    </Pressable>
  );
}

const useStyles = makeStyles((colors) => ({
  base: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: space.sm,
    borderRadius: radius.md,
  },
  md: { minHeight: 50, paddingHorizontal: space.xl },
  sm: { minHeight: TOUCH_SIZE - 8, paddingHorizontal: space.md, borderRadius: radius.sm + 2 },
  label: { flexShrink: 1 },
  primary: { backgroundColor: colors.accent },
  secondary: { backgroundColor: colors.raised },
  ghost: { backgroundColor: "transparent" },
  danger: { backgroundColor: colors.dangerSoft },
  pressed: { opacity: 0.72 },
  disabled: { opacity: 0.4 },
}));
