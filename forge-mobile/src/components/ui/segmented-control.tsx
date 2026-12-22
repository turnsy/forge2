import { Pressable, View } from "react-native";
import { makeStyles } from "@/theme/theme";
import { radius } from "@/theme/tokens";
import { Text } from "./text";

export function SegmentedControl<T extends string>({
  options,
  value,
  onChange,
  label,
  disabled = false,
}: {
  options: readonly { value: T; label: string }[];
  value: T;
  onChange: (value: T) => void;
  /** Names the group for screen readers. */
  label: string;
  disabled?: boolean;
}) {
  const styles = useStyles();
  return (
    <View role="radiogroup" accessibilityLabel={label} style={[styles.track, disabled && styles.disabled]}>
      {options.map((option) => {
        const selected = option.value === value;
        return (
          <Pressable
            key={option.value}
            role="radio"
            aria-checked={selected}
            accessibilityLabel={option.label}
            disabled={disabled}
            onPress={() => onChange(option.value)}
            style={[styles.segment, selected && styles.selected]}
          >
            <Text variant="label" tone={selected ? "text" : "muted"} numberOfLines={1}>
              {option.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const useStyles = makeStyles((colors) => ({
  track: {
    flexDirection: "row",
    padding: 3,
    borderRadius: radius.full,
    backgroundColor: colors.raised,
  },
  segment: {
    flex: 1,
    minHeight: 40,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 6,
    borderRadius: radius.full,
  },
  selected: { backgroundColor: colors.segment },
  disabled: { opacity: 0.5 },
}));
