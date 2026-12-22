import { useMemo, useState } from "react";
import { Animated, Pressable, View } from "react-native";
import { makeStyles } from "@/theme/theme";
import { radius } from "@/theme/tokens";
import { Text } from "./text";
import { evenSlots, useSlidingHighlight } from "./use-sliding-highlight";

const INSET = 3;

/** A few equal choices. Tap one, or slide the highlight to it, as in the tab picker. */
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
  const [width, setWidth] = useState(0);
  const slots = useMemo(() => evenSlots(width, options.length, INSET), [width, options.length]);
  const { offset, shown, ready, handlers } = useSlidingHighlight({
    slots,
    index: options.findIndex((option) => option.value === value),
    onSelect: (index) => onChange(options[index].value),
    disabled,
  });
  return (
    <View
      {...handlers}
      role="radiogroup"
      accessibilityLabel={label}
      onLayout={(event) => setWidth(event.nativeEvent.layout.width)}
      style={[styles.track, disabled && styles.disabled]}
    >
      {ready ? (
        <Animated.View
          style={[styles.highlight, { width: slots?.[0].width, transform: [{ translateX: offset }] }]}
        />
      ) : null}
      {options.map((option, position) => {
        const selected = position === shown;
        return (
          <Pressable
            key={option.value}
            role="radio"
            aria-checked={option.value === value}
            accessibilityLabel={option.label}
            disabled={disabled}
            onPress={() => onChange(option.value)}
            style={[styles.segment, !ready && selected && styles.selected]}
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
    padding: INSET,
    // Dragging would otherwise select the labels in a browser.
    userSelect: "none",
    borderRadius: radius.full,
    backgroundColor: colors.raised,
  },
  highlight: {
    position: "absolute",
    top: INSET,
    bottom: INSET,
    left: 0,
    borderRadius: radius.full,
    backgroundColor: colors.segment,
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
