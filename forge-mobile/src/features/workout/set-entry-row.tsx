import { getSetNotes } from "@forge/core/plans/display";
import type { MaxValue } from "@forge/core/maxes/compute-weight";
import type { Set } from "@forge/core/plans/workout-plan";
import { Check } from "lucide-react-native";
import { useRef, type ComponentRef } from "react";
import { Pressable, TextInput, View } from "react-native";
import { Text } from "@/components/ui";
import { haptics } from "@/lib/haptics";
import { makeStyles, useTheme } from "@/theme/theme";
import { NO_FOCUS_RING, fonts, radius, space, TOUCH_SIZE } from "@/theme/tokens";
import { formatLoad } from "../plan/format";
import { isLogged, prescribedEntry, type SetEntry } from "./log-state";

/** One set to log: type the numbers, or tap the tick to record it as prescribed. */
export function SetEntryRow({
  set,
  number,
  name,
  entry,
  max,
  onChange,
}: {
  set: Set;
  number: number;
  /** The exercise, so each input can be told apart by screen readers. */
  name: string;
  entry: SetEntry;
  max: MaxValue | undefined;
  onChange: (change: Partial<SetEntry>) => void;
}) {
  const styles = useStyles();
  const { colors, scheme } = useTheme();
  const targetInput = useRef<ComponentRef<typeof TextInput>>(null);

  const { planned } = set;
  const notes = getSetNotes(set);
  if (planned.type === "target") {
    return (
      <View style={styles.instruction}>
        <Text>{planned.instruction}</Text>
        {notes ? (
          <Text variant="caption" tone="muted">
            {notes}
          </Text>
        ) : null}
      </View>
    );
  }

  const logged = isLogged(set, entry);
  const prescribed = prescribedEntry(set, max);

  function toggle() {
    haptics.tap();
    if (logged) onChange({ reps: "", target: "" });
    else if (prescribed) {
      onChange({ reps: entry.reps || prescribed.reps, target: entry.target || prescribed.target });
    } else {
      onChange({ reps: entry.reps || String(planned.reps) });
      targetInput.current?.focus();
    }
  }

  const input = [styles.input, logged && styles.inputLogged];
  return (
    <View style={styles.set}>
      <View style={styles.row}>
        <Text variant="caption" tone="faint" numeric style={styles.number}>
          {number}
        </Text>
        <TextInput
          accessibilityLabel={`${name}, set ${number} reps`}
          value={entry.reps}
          placeholder={String(planned.reps)}
          placeholderTextColor={colors.faint}
          selectionColor={colors.accent}
          keyboardAppearance={scheme}
          // Rep complexes such as 3+1 need the plus sign.
          keyboardType={typeof planned.reps === "string" ? "numbers-and-punctuation" : "number-pad"}
          selectTextOnFocus
          onChangeText={(reps) => onChange({ reps })}
          style={[input, styles.reps]}
        />
        <Text variant="label" tone="faint">
          ×
        </Text>
        <View style={[input, styles.target]}>
          <TextInput
            ref={targetInput}
            accessibilityLabel={`${name}, set ${number} ${planned.target.unit}`}
            value={entry.target}
            placeholder={prescribed?.target ?? formatLoad(planned.target)}
            placeholderTextColor={colors.faint}
            selectionColor={colors.accent}
            keyboardAppearance={scheme}
            keyboardType="decimal-pad"
            selectTextOnFocus
            onChangeText={(target) => onChange({ target })}
            style={styles.targetInput}
          />
          <Text variant="caption" tone="muted">
            {planned.target.unit}
          </Text>
          {planned.target.type === "percentage" ? (
            <Text variant="caption" tone="faint" numeric style={styles.percentage}>
              {formatLoad(planned.target)}
            </Text>
          ) : null}
        </View>
        <Pressable
          role="checkbox"
          aria-checked={logged}
          accessibilityLabel={`${name}, set ${number} done`}
          onPress={toggle}
          style={({ pressed }) => [styles.tick, logged && styles.ticked, pressed && styles.pressed]}
        >
          <Check size={18} strokeWidth={2.5} color={logged ? colors.background : colors.faint} />
        </Pressable>
      </View>
      {notes ? (
        <Text variant="caption" tone="faint" style={styles.note}>
          {notes}
        </Text>
      ) : null}
    </View>
  );
}

const useStyles = makeStyles((colors) => ({
  instruction: { gap: 2 },
  set: { gap: space.xs },
  row: { flexDirection: "row", alignItems: "center", gap: space.sm },
  number: { width: 16 },
  input: {
    height: TOUCH_SIZE,
    borderRadius: radius.md,
    backgroundColor: colors.raised,
    color: colors.text,
    fontFamily: fonts.medium,
    fontSize: 16,
    fontVariant: ["tabular-nums"],
    ...NO_FOCUS_RING,
  },
  inputLogged: { backgroundColor: "transparent" },
  reps: { width: 68, textAlign: "center" },
  target: { flex: 1, minWidth: 0, flexDirection: "row", alignItems: "center", paddingRight: space.md },
  targetInput: {
    flex: 1,
    minWidth: 0,
    height: "100%",
    paddingHorizontal: space.md,
    color: colors.text,
    fontFamily: fonts.medium,
    fontSize: 16,
    fontVariant: ["tabular-nums"],
    ...NO_FOCUS_RING,
  },
  tick: {
    width: TOUCH_SIZE,
    height: TOUCH_SIZE,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: radius.full,
    borderWidth: 1.5,
    borderColor: colors.line,
  },
  ticked: { borderColor: colors.success, backgroundColor: colors.success },
  pressed: { opacity: 0.7 },
  percentage: { minWidth: 40, textAlign: "right" },
  note: { paddingLeft: 24 },
}));
