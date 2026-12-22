import { checkDefinition, type Definition, type Field } from "@forge/core/metadata/domain";

export type FieldType = Definition["type"];

export const TYPE_LABELS: Record<FieldType, string> = {
  text: "Text",
  number: "Number",
  single_select: "One choice",
  multi_select: "Several choices",
  boolean: "Yes or no",
  date: "Date",
};

export const hasOptions = (type: FieldType) => type === "single_select" || type === "multi_select";

export const newDefinition = (position: number): Definition => ({
  label: "",
  type: "text",
  required: false,
  archived: false,
  options: [],
  position,
});

export function definitionOf({ id: _, coach_id: __, version: ___, ...definition }: Field): Definition {
  return definition;
}

/** Settings such as units and options only mean something for one type. */
export function withType({ label, description, required, archived, position, options }: Definition, type: FieldType): Definition {
  return { label, description, required, archived, position, type, options: hasOptions(type) ? options : [] };
}

/** The definition to save, or what is wrong with it. */
export function readyDefinition(draft: Definition): { definition: Definition } | { problem: string } {
  if (!draft.label.trim()) return { problem: "Give the field a name." };
  if (hasOptions(draft.type) && !draft.options.some((option) => !option.archived)) {
    return { problem: "Add at least one option." };
  }
  if (draft.options.some((option) => !option.label.trim())) return { problem: "Give every option a name." };
  if ([draft.min, draft.max].some((limit) => Number.isNaN(limit))) return { problem: "Limits must be numbers." };
  if (draft.precision !== undefined && !isWholeBetween(draft.precision, 0, 8)) {
    return { problem: "Decimal places must be from 0 to 8." };
  }
  if (draft.maxLength !== undefined && !isWholeBetween(draft.maxLength, 1, 10000)) {
    return { problem: "The longest answer must be from 1 to 10000 characters." };
  }
  const definition: Definition = {
    ...draft,
    label: draft.label.trim(),
    description: draft.description?.trim() || undefined,
    unit: draft.unit?.trim() || undefined,
    options: draft.options.map((option) => ({ ...option, label: option.label.trim() })),
  };
  try {
    return { definition: checkDefinition(definition) };
  } catch (error) {
    return { problem: error instanceof Error ? error.message : "Check this field." };
  }
}

const isWholeBetween = (value: number, min: number, max: number) =>
  Number.isInteger(value) && value >= min && value <= max;

/** The fields to save so that one of them moves up or down, with their new positions. */
export function moveField(fields: Field[], id: string, direction: -1 | 1): Field[] {
  const from = fields.findIndex((field) => field.id === id);
  const to = from + direction;
  if (from < 0 || to < 0 || to >= fields.length) return [];
  const next = [...fields];
  [next[from], next[to]] = [next[to], next[from]];
  return next.flatMap((field, position) => (field.position === position ? [] : [{ ...field, position }]));
}
