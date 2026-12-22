import type { Field, Value } from "@forge/core/metadata/domain";
import { filterOperations, validateFilters, type MetadataFilter } from "@forge/core/metadata/filters";
import { displayValue } from "./values";

export type FilterOperation = MetadataFilter["op"];

/** "Is" adds nothing to "is any of" for a single choice, so only the latter is offered. */
export function operationsFor(field: Field): FilterOperation[] {
  const operations = filterOperations(field).filter((op) => !(field.type === "single_select" && op === "eq"));
  return [...(field.semantic ? operations.toReversed() : operations), "answered", "missing"];
}

export const needsValue = (op: FilterOperation) => op !== "missing" && op !== "answered";
export const needsUpper = (op: FilterOperation) => op === "between" || op === "age_between";

export function operationLabel(field: Field, op: FilterOperation): string {
  const isDate = field.type === "date";
  const labels: Record<FilterOperation, string> = {
    eq: "Is",
    contains: "Contains",
    any: "Any of",
    all: "All of",
    gte: isDate ? "From" : "At least",
    lte: isDate ? "Until" : "At most",
    between: "Between",
    age_between: "Age",
    answered: "Answered",
    missing: "Not answered",
  };
  return labels[op];
}

/** The filter as the server would accept it, or null while it is unfinished. */
export function buildFilter(
  field: Field,
  op: FilterOperation,
  value: Value,
  upper: Value,
): MetadataFilter | null {
  if (needsValue(op) && (value === null || value === "")) return null;
  if (needsUpper(op) && typeof upper !== "number" && typeof upper !== "string") return null;
  try {
    const [filter] = validateFilters(
      [field],
      [
        {
          fieldId: field.id,
          op,
          ...(needsValue(op) ? { value: value! } : {}),
          ...(needsUpper(op) ? { upper: upper as string | number } : {}),
        },
      ],
    );
    return filter;
  } catch {
    return null;
  }
}

export function describeFilter(field: Field, { op, value, upper }: MetadataFilter): string {
  if (!needsValue(op)) return `${field.label}: ${op === "missing" ? "not answered" : "answered"}`;
  if (op === "age_between") return `Age ${value}–${upper}`;
  const shown = displayValue(field, value ?? null) ?? "";
  switch (op) {
    case "contains":
      return `${field.label}: “${shown}”`;
    case "all":
      return `${field.label}: all of ${shown}`;
    case "gte":
      return `${field.label}: ${operationLabel(field, op).toLowerCase()} ${shown}`;
    case "lte":
      return `${field.label}: ${operationLabel(field, op).toLowerCase()} ${shown}`;
    case "between":
      return `${field.label}: ${displayValue(field, value ?? null)} – ${displayValue(field, upper ?? null)}`;
    default:
      return `${field.label}: ${shown}`;
  }
}
