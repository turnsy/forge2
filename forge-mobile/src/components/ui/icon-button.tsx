import type { LucideIcon } from "lucide-react-native";
import { Pressable } from "react-native";
import { makeStyles, useTheme } from "@/theme/theme";
import { radius, TOUCH_SIZE } from "@/theme/tokens";
import type { TextTone } from "./text";

export function IconButton({
  icon: Icon,
  label,
  onPress,
  tone = "text",
  filled = false,
  disabled = false,
}: {
  icon: LucideIcon;
  /** Read aloud by screen readers. */
  label: string;
  onPress: () => void;
  tone?: TextTone;
  filled?: boolean;
  disabled?: boolean;
}) {
  const styles = useStyles();
  const { colors } = useTheme();
  return (
    <Pressable
      role="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.base,
        filled && styles.filled,
        pressed && styles.pressed,
        disabled && styles.disabled,
      ]}
    >
      <Icon size={20} color={colors[tone]} />
    </Pressable>
  );
}

const useStyles = makeStyles((colors) => ({
  base: {
    width: TOUCH_SIZE,
    height: TOUCH_SIZE,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: radius.full,
  },
  filled: { backgroundColor: colors.raised },
  pressed: { backgroundColor: colors.raised, opacity: 0.8 },
  disabled: { opacity: 0.35 },
}));
