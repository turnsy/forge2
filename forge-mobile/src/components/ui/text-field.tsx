import { useState, type ComponentRef, type Ref } from "react";
import { TextInput, View, type TextInputProps } from "react-native";
import { makeStyles, useTheme } from "@/theme/theme";
import { NO_FOCUS_RING, fonts, radius, space } from "@/theme/tokens";
import { Text } from "./text";

export type TextFieldProps = Omit<TextInputProps, "style"> & {
  label: string;
  /** Keeps the label for screen readers only. */
  hideLabel?: boolean;
  hint?: string;
  error?: string | null;
  ref?: Ref<ComponentRef<typeof TextInput>>;
};

export function TextField({
  label,
  hideLabel = false,
  hint,
  error,
  multiline,
  editable = true,
  onFocus,
  onBlur,
  ref,
  ...props
}: TextFieldProps) {
  const styles = useStyles();
  const { colors, scheme } = useTheme();
  const [focused, setFocused] = useState(false);
  return (
    <View style={styles.wrap}>
      {hideLabel ? null : (
        <Text variant="caption" tone="muted">
          {label}
        </Text>
      )}
      <TextInput
        ref={ref}
        accessibilityLabel={label}
        placeholderTextColor={colors.faint}
        selectionColor={colors.accent}
        keyboardAppearance={scheme}
        multiline={multiline}
        editable={editable}
        onFocus={(event) => {
          setFocused(true);
          onFocus?.(event);
        }}
        onBlur={(event) => {
          setFocused(false);
          onBlur?.(event);
        }}
        {...props}
        style={[
          styles.input,
          multiline && styles.multiline,
          focused && styles.focused,
          error ? styles.invalid : null,
          !editable && styles.disabled,
        ]}
      />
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
  wrap: { gap: space.xs + 2 },
  input: {
    minHeight: 50,
    paddingHorizontal: space.lg,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.line,
    backgroundColor: colors.surface,
    color: colors.text,
    fontFamily: fonts.regular,
    // 16 also stops mobile Safari zooming in on focus.
    fontSize: 16,
    ...NO_FOCUS_RING,
  },
  multiline: { minHeight: 88, paddingVertical: space.md, textAlignVertical: "top" },
  focused: { borderColor: colors.accent },
  invalid: { borderColor: colors.danger },
  disabled: { opacity: 0.5 },
}));
