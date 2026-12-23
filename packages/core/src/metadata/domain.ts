import type { MetadataFieldDefinition } from "./definition.generated";
export type Definition = MetadataFieldDefinition;
export type Field = Definition & {
  id: string;
  coach_id: string;
  version: number;
};
export type Value = string | number | boolean | string[] | null;
export type Answer = {
  field_id: string;
  value: Value;
  updated_at: string;
  updated_by: string;
};
export type Snapshot = { fields: Field[]; values: Answer[]; missing: Field[] };
export type AnswerInput = {
  fieldId: string;
  version: number;
  value: Value;
  unit?: string;
};
export type HistoryEvent = {
  id: number;
  field_id: string;
  value: Value;
  /** The field as it was when the answer changed. */
  definition?: Definition;
  actor_id: string;
  created_at: string;
  actor?: { full_name: string | null; role: string } | null;
};
export type ProfileHistory = { events: HistoryEvent[]; fields: Field[] };
/** The server sends history this many events at a time. */
export const HISTORY_PAGE_SIZE = 50;
export type MetadataAthlete = {
  id: string;
  relationship_id: string;
  name: string;
  status: "active" | "pending";
  linked_at: string | null;
  requested_at: string;
  missing: string[];
  metadata: Answer[] | null;
  email?: string;
  completionPercent?: number | null;
  currentPlanId: string | null;
  currentPlanName: string | null;
};
/**
 * The rules the JSON schema can't express. The server also checks the schema,
 * with Ajv, which React Native can't run.
 */
export function checkDefinition(input: Definition): Definition {
  if (
    !input.label.trim() ||
    new Set(input.options.map((o) => o.id)).size !== input.options.length
  )
    throw new Error("Labels must be nonempty and option IDs unique.");
  if (input.options.some((o) => !o.label.trim()))
    throw new Error("Option labels must be nonempty.");
  if (
    input.min !== undefined &&
    input.max !== undefined &&
    input.min > input.max
  )
    throw new Error("Minimum exceeds maximum.");
  if (input.semantic && input.type !== "date")
    throw new Error("Birth date must be a date field.");
  return input;
}
export function isMissing(value: Value | undefined) {
  return (
    value == null || value === "" || (Array.isArray(value) && !value.length)
  );
}
export function validateValue(field: Definition, value: Value): Value {
  if (value === null) return null;
  const fail = () => {
    throw new Error(`Invalid value for ${field.label}.`);
  };
  if (field.type === "text") {
    if (typeof value !== "string" || value.length > (field.maxLength ?? 10000))
      return fail();
    return value.trim() || null;
  }
  if (field.type === "number") {
    if (
      typeof value !== "number" ||
      !Number.isFinite(value) ||
      (field.min !== undefined && value < field.min) ||
      (field.max !== undefined && value > field.max)
    )
      return fail();
    if (
      field.precision !== undefined &&
      Math.abs(
        value * 10 ** field.precision -
          Math.round(value * 10 ** field.precision),
      ) > 1e-6
    )
      return fail();
  } else if (field.type === "boolean") {
    if (typeof value !== "boolean") return fail();
  } else if (field.type === "date") {
    if (
      typeof value !== "string" ||
      !/^\d{4}-\d{2}-\d{2}$/.test(value) ||
      !Number.isFinite(Date.parse(value)) ||
      new Date(value).toISOString().slice(0, 10) !== value ||
      (field.semantic === "birth_date" &&
        value > new Date().toISOString().slice(0, 10))
    )
      return fail();
  } else if (field.type === "single_select") {
    if (
      typeof value !== "string" ||
      !field.options.some((o) => o.id === value && !o.archived)
    )
      return fail();
  } else if (field.type === "multi_select") {
    if (
      !Array.isArray(value) ||
      new Set(value).size !== value.length ||
      value.some((id) => !field.options.some((o) => o.id === id && !o.archived))
    )
      return fail();
    if (!value.length) return null;
  }
  return value;
}
const conversions: Record<string, { dimension: string; scale: number }> = {
  kg: { dimension: "mass", scale: 1 },
  lb: { dimension: "mass", scale: 0.45359237 },
  cm: { dimension: "length", scale: 1 },
  in: { dimension: "length", scale: 2.54 },
  m: { dimension: "length", scale: 100 },
};
export function convertUnit(value: number, from: string, to: string) {
  if (from === to) return value;
  const a = conversions[from],
    b = conversions[to];
  if (!a || !b || a.dimension !== b.dimension)
    throw new Error(`Cannot convert ${from} to ${to}.`);
  return (value * a.scale) / b.scale;
}
export function formatValue(field: Definition, value: Value) {
  if (value === null) return "Unanswered";
  if (typeof value === "boolean") return value ? "Yes" : "No";
  if (field.type === "multi_select" || field.type === "single_select")
    return (Array.isArray(value) ? value : [String(value)])
      .map((id) => field.options.find((o) => o.id === id)?.label ?? id)
      .join(", ");
  return `${value}${field.type === "number" && field.unit ? ` ${field.unit}` : ""}`;
}
/** What a valid answer looks like, for when one isn't. */
export function describeRule(field: Definition): string {
  switch (field.type) {
    case "text":
      return `Use up to ${field.maxLength ?? 10000} characters.`;
    case "number": {
      const { min, max, precision } = field;
      const range =
        min !== undefined && max !== undefined
          ? ` from ${min} to ${max}`
          : min !== undefined
            ? ` of at least ${min}`
            : max !== undefined
              ? ` up to ${max}`
              : "";
      if (precision === 0) return `Enter a whole number${range}.`;
      const places =
        precision === undefined
          ? ""
          : ` with up to ${precision} decimal ${precision === 1 ? "place" : "places"}`;
      return `Enter a number${range}${places}.`;
    }
    case "date":
      return field.semantic === "birth_date"
        ? "Enter a past date, such as 2004-03-18."
        : "Enter a date, such as 2026-03-18.";
    case "boolean":
      return "Choose yes or no.";
    default:
      return "Choose from the current options.";
  }
}
/** Active required fields without a valid answer. */
export function missingFields(fields: Field[], values: Answer[]): Field[] {
  return fields.filter((field) => {
    if (!field.required || field.archived) return false;
    const value = values.find((v) => v.field_id === field.id)?.value;
    if (value === undefined || isMissing(value)) return true;
    try {
      validateValue(field, value);
      return false;
    } catch {
      return true;
    }
  });
}
export type DraftValues = Record<string, Value | undefined>;
/** Turns what was typed into answers to save, with a message for each field that isn't valid. */
export function collectAnswers(
  fields: Field[],
  values: DraftValues,
): { answers: AnswerInput[]; problems: Record<string, string> } {
  const answers: AnswerInput[] = [];
  const problems: Record<string, string> = {};
  for (const field of fields) {
    const value = values[field.id];
    if (value === undefined) continue;
    try {
      answers.push({
        fieldId: field.id,
        version: field.version,
        value: validateValue(field, value),
      });
    } catch {
      problems[field.id] = describeRule(field);
    }
  }
  return { answers, problems };
}
