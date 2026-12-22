import { useState } from "react";
import { TextInput, type KeyboardTypeOptions } from "react-native";
import { makeStyles, useTheme } from "@/theme/theme";
import { NO_FOCUS_RING, fonts, radius, TOUCH_SIZE } from "@/theme/tokens";

/**
 * A compact input that lets you type half-finished values such as "72." and
 * only reports the ones that parse. Leaving it shows the stored value again.
 */
export function NumberInput<T>({
  label,
  value,
  parse,
  onCommit,
  keyboardType = "decimal-pad",
}: {
  label: string;
  value: string;
  parse: (text: string) => T | undefined;
  onCommit: (value: T) => void;
  keyboardType?: KeyboardTypeOptions;
}) {
  const styles = useStyles();
  const { colors, scheme } = useTheme();
  const [draft, setDraft] = useState<string | null>(null);
  return (
    <TextInput
      accessibilityLabel={label}
      value={draft ?? value}
      keyboardType={keyboardType}
      keyboardAppearance={scheme}
      selectionColor={colors.accent}
      selectTextOnFocus
      onChangeText={(text) => {
        setDraft(text);
        const parsed = parse(text);
        if (parsed !== undefined) onCommit(parsed);
      }}
      onBlur={() => setDraft(null)}
      style={styles.input}
    />
  );
}

const useStyles = makeStyles((colors) => ({
  input: {
    flex: 1,
    minWidth: 0,
    height: TOUCH_SIZE,
    textAlign: "center",
    borderRadius: radius.sm + 2,
    borderWidth: 1,
    borderColor: colors.line,
    backgroundColor: colors.surface,
    color: colors.text,
    fontFamily: fonts.medium,
    fontSize: 16,
    fontVariant: ["tabular-nums"],
    ...NO_FOCUS_RING,
  },
}));
