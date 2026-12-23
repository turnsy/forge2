import { formatDate } from "@forge/core/format/date";
import { formatValue, type Field, type Value } from "@forge/core/metadata/domain";
import type { PillOption } from "@/components/ui";

export const YES_NO: readonly PillOption[] = [
  { value: "true", label: "Yes" },
  { value: "false", label: "No" },
];

/** Midday keeps a calendar date on its own day in every time zone. */
const formatCalendarDate = (date: string) => formatDate(`${date}T12:00:00`);

/** An answer as people read it, or null when there is none. */
export function displayValue(field: Field, value: Value | undefined): string | null {
  if (value === undefined || value === null) return null;
  if (field.type === "date" && typeof value === "string") return formatCalendarDate(value);
  return formatValue(field, value);
}

/** Options to offer. Retired ones stay only where they are the current answer. */
export function optionsFor(field: Field, value: Value): PillOption[] {
  const chosen = [value].flat();
  return field.options
    .filter((option) => !option.archived || chosen.includes(option.id))
    .map((option) => ({
      value: option.id,
      label: option.archived ? `${option.label} (retired)` : option.label,
      retired: option.archived,
    }));
}

export function missingLabel(count: number): string {
  return `${count} required ${count === 1 ? "answer" : "answers"} missing`;
}
