import { useState } from "react";
import { TextField, type TextFieldProps } from "./text-field";
import { formatDateEntry, parseNumberEntry } from "./value-entry";

type Props = Omit<TextFieldProps, "value" | "onChange" | "onChangeText" | "keyboardType">;

/**
 * A number, or null when empty. Reports NaN for text that isn't one, so the
 * form can say so, and keeps half-finished entries such as "72." as typed.
 */
export function NumberField({
  value,
  onChange,
  negative = false,
  ...props
}: Props & { value: number | null; onChange: (value: number | null) => void; negative?: boolean }) {
  const [typed, setTyped] = useState<string | null>(null);
  return (
    <TextField
      {...props}
      // The decimal pad has no minus sign.
      keyboardType={negative ? "numbers-and-punctuation" : "decimal-pad"}
      value={typed ?? (value === null ? "" : String(value))}
      onChangeText={(text) => {
        setTyped(text);
        onChange(parseNumberEntry(text));
      }}
    />
  );
}

/** A date typed as digits on a number pad. The dashes fill themselves in. */
export function DateField({
  value,
  onChange,
  ...props
}: Props & { value: string | null; onChange: (value: string | null) => void }) {
  return (
    <TextField
      placeholder="YYYY-MM-DD"
      {...props}
      keyboardType="number-pad"
      maxLength={10}
      value={value ?? ""}
      onChangeText={(text) => onChange(formatDateEntry(text) || null)}
    />
  );
}
