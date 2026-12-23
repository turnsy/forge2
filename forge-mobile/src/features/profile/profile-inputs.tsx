import type { DraftValues, Field, Value } from "@forge/core/metadata/domain";
import { DateField, NumberField, OptionPills, TextField } from "@/components/ui";
import { optionsFor, YES_NO } from "./values";

/** One input per profile field, whatever its type. */
export function ProfileInputs({
  fields,
  values,
  problems = {},
  disabled = false,
  onChange,
}: {
  fields: Field[];
  values: DraftValues;
  problems?: Record<string, string>;
  disabled?: boolean;
  onChange: (fieldId: string, value: Value) => void;
}) {
  return fields.map((field) => (
    <ProfileInput
      key={field.id}
      field={field}
      value={values[field.id] ?? null}
      problem={problems[field.id]}
      disabled={disabled}
      onChange={(value) => onChange(field.id, value)}
    />
  ));
}

function ProfileInput({
  field,
  value,
  problem,
  disabled,
  onChange,
}: {
  field: Field;
  value: Value;
  problem?: string;
  disabled: boolean;
  onChange: (value: Value) => void;
}) {
  const shared = {
    label: `${field.label}${field.unit ? ` (${field.unit})` : ""}${field.required ? " · Required" : ""}`,
    hint: field.description,
    error: problem,
  };
  switch (field.type) {
    case "text":
      return (
        <TextField
          {...shared}
          multiline={field.maxLength === undefined || field.maxLength > 100}
          maxLength={field.maxLength ?? 10000}
          editable={!disabled}
          value={typeof value === "string" ? value : ""}
          onChangeText={(text) => onChange(text || null)}
        />
      );
    case "number":
      return (
        <NumberField
          {...shared}
          negative={field.min === undefined || field.min < 0}
          editable={!disabled}
          value={typeof value === "number" ? value : null}
          onChange={onChange}
        />
      );
    case "date":
      return (
        <DateField
          {...shared}
          editable={!disabled}
          value={typeof value === "string" ? value : null}
          onChange={onChange}
        />
      );
    case "boolean":
      return (
        <OptionPills
          {...shared}
          disabled={disabled}
          options={YES_NO}
          value={value === null ? [] : [String(value)]}
          onChange={([chosen]) => onChange(chosen === undefined ? null : chosen === "true")}
        />
      );
    case "single_select":
    case "multi_select": {
      const multiple = field.type === "multi_select";
      return (
        <OptionPills
          {...shared}
          multiple={multiple}
          disabled={disabled}
          options={optionsFor(field, value)}
          value={Array.isArray(value) ? value : typeof value === "string" ? [value] : []}
          onChange={(chosen) => onChange(multiple ? chosen : (chosen[0] ?? null))}
        />
      );
    }
  }
}
