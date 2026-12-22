import { Check } from "lucide-react-native";
import { Pressable, View } from "react-native";
import { makeStyles, useTheme } from "@/theme/theme";
import { radius, space } from "@/theme/tokens";
import { Text } from "./text";

export type PillOption = { value: string; label: string; /** Can be taken away but not chosen. */ retired?: boolean };

/** Choices that wrap over several lines. Tapping a chosen one clears it, unless one is always needed. */
export function OptionPills({
  label,
  hint,
  error,
  options,
  value,
  onChange,
  multiple = false,
  required = false,
  disabled = false,
}: {
  label: string;
  hint?: string;
  error?: string | null;
  options: readonly PillOption[];
  value: readonly string[];
  onChange: (value: string[]) => void;
  multiple?: boolean;
  required?: boolean;
  disabled?: boolean;
}) {
  const styles = useStyles();
  const { colors } = useTheme();
  function toggle(option: string) {
    if (!value.includes(option)) onChange(multiple ? [...value, option] : [option]);
    else if (!required) onChange(value.filter((other) => other !== option));
  }
  return (
    <View style={styles.wrap}>
      <Text variant="caption" tone="muted">
        {label}
      </Text>
      <View role={multiple ? "group" : "radiogroup"} accessibilityLabel={label} style={[styles.pills, disabled && styles.disabled]}>
        {options.map((option) => {
          const selected = value.includes(option.value);
          return (
            <Pressable
              key={option.value}
              role={multiple ? "checkbox" : "radio"}
              aria-checked={selected}
              accessibilityLabel={option.label}
              disabled={disabled || (option.retired && !selected)}
              onPress={() => toggle(option.value)}
              style={({ pressed }) => [styles.pill, selected && styles.selected, pressed && styles.pressed]}
            >
              {selected && multiple ? <Check size={15} strokeWidth={2.5} color={colors.background} /> : null}
              <Text variant="label" tone={selected ? "background" : "text"} style={styles.text}>
                {option.label}
              </Text>
            </Pressable>
          );
        })}
      </View>
      {error ? (
        <Text variant="caption" tone="danger" role="alert">
          {error}
        </Text>
      ) : hint ? (
        <Text variant="caption" tone="faint">
          {hint}
        </Text>
      ) : null}
    </View>
  );
}

const useStyles = makeStyles((colors) => ({
  wrap: { gap: space.sm },
  pills: { flexDirection: "row", flexWrap: "wrap", gap: space.sm },
  pill: {
    flexDirection: "row",
    alignItems: "center",
    gap: space.xs + 2,
    minHeight: 42,
    maxWidth: "100%",
    paddingHorizontal: space.lg,
    paddingVertical: space.sm,
    borderRadius: radius.full,
    backgroundColor: colors.raised,
  },
  text: { flexShrink: 1 },
  selected: { backgroundColor: colors.text },
  pressed: { opacity: 0.7 },
  disabled: { opacity: 0.5 },
}));
