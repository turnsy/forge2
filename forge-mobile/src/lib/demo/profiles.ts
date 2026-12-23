import type { SaveProfileFieldInput } from "@forge/core/api/contract";
import { ForgeApiError } from "@forge/core/api/errors";
import {
  checkDefinition,
  convertUnit,
  HISTORY_PAGE_SIZE,
  missingFields,
  validateValue,
  type AnswerInput,
  type Field,
  type ProfileHistory,
  type Snapshot,
  type Value,
} from "@forge/core/metadata/domain";
import { validateFilters, type MetadataFilter } from "@forge/core/metadata/filters";
import type { DemoData, DemoLink } from "./seed";

const STALE = "Field changed. Refresh and try again.";
const REPLACE = "Archive this field and create a replacement to change its type, unit, or meaning.";

/** Custom athlete profiles over the demo data, with the rules the database enforces. */
export function createDemoProfiles({
  data,
  now,
  actorId,
}: {
  data: DemoData;
  now: () => string;
  actorId: () => string;
}) {
  const refuse = (message: string) => new ForgeApiError(message, 400);
  /** Shared validators throw plain errors, which the server answers with a 400. */
  function checked<T>(work: () => T): T {
    try {
      return work();
    } catch (error) {
      throw refuse(error instanceof Error ? error.message : "Request failed");
    }
  }

  const fields = (coachId: string, includeArchived = false): Field[] =>
    data.profileFields
      .filter((field) => field.coach_id === coachId && (includeArchived || !field.archived))
      .sort((a, b) => a.position - b.position);

  function snapshot(link: Pick<DemoLink, "coachId" | "athleteId">): Snapshot {
    const active = fields(link.coachId);
    const owned = new Set(fields(link.coachId, true).map((field) => field.id));
    const values = data.profileAnswers
      .filter((answer) => answer.athleteId === link.athleteId && owned.has(answer.field_id))
      .map(({ athleteId: _, ...answer }) => answer);
    return { fields: active, values, missing: missingFields(active, values) };
  }

  function record(athleteId: string, field: Field, value: Value) {
    const stamp = { value, updated_at: now(), updated_by: actorId() };
    const current = data.profileAnswers.find(
      (answer) => answer.athleteId === athleteId && answer.field_id === field.id,
    );
    if (current && JSON.stringify(current.value) === JSON.stringify(value)) return;
    if (current) Object.assign(current, stamp);
    else data.profileAnswers.push({ athleteId, field_id: field.id, ...stamp });
    data.profileEvents.push({
      id: data.profileEvents.length + 1,
      athleteId,
      field_id: field.id,
      value,
      definition: structuredClone(field),
      actor_id: stamp.updated_by,
      created_at: stamp.updated_at,
    });
  }

  function save(link: Pick<DemoLink, "coachId" | "athleteId">, answers: AnswerInput[]) {
    // Everything is checked before anything is stored.
    const valid = answers.map((answer) => {
      const field = fields(link.coachId).find((item) => item.id === answer.fieldId);
      if (field?.version !== answer.version) throw refuse(STALE);
      return { field, value: checked(() => validateValue(field, answer.value)) };
    });
    for (const { field, value } of valid) record(link.athleteId, field, value);
  }

  function history(link: Pick<DemoLink, "coachId" | "athleteId">, before = Infinity): ProfileHistory {
    const known = fields(link.coachId, true);
    const events = data.profileEvents
      .filter(
        (event) =>
          event.athleteId === link.athleteId && event.id < before && known.some((field) => field.id === event.field_id),
      )
      .reverse()
      .slice(0, HISTORY_PAGE_SIZE)
      .map(({ athleteId: _, ...event }) => {
        const actor = data.users.find((user) => user.id === event.actor_id);
        return { ...event, actor: actor ? { full_name: actor.fullName, role: actor.role } : null };
      });
    return { events, fields: known };
  }

  function saveField(coachId: string, { definition, id, version }: SaveProfileFieldInput): Field {
    checked(() => checkDefinition(definition));
    if (!id) {
      const created: Field = { ...structuredClone(definition), id: crypto.randomUUID(), coach_id: coachId, version: 1 };
      data.profileFields.push(created);
      return created;
    }
    const index = data.profileFields.findIndex((field) => field.id === id && field.coach_id === coachId);
    const current = data.profileFields[index];
    if (!current || current.version !== version) throw refuse(STALE);
    const next: Field = { ...structuredClone(definition), id, coach_id: coachId, version: current.version + 1 };
    const answers = data.profileAnswers.filter((answer) => answer.field_id === id);
    const unitChanged = current.unit !== next.unit;
    if (answers.length > 0) {
      if (current.type !== next.type || current.semantic !== next.semantic) throw refuse(REPLACE);
      if (current.options.some((option) => !next.options.some((other) => other.id === option.id))) {
        throw refuse("Archive options instead of removing their IDs.");
      }
    }
    const converted =
      answers.length > 0 && unitChanged
        ? answers.map(({ athleteId, value }) => {
            if (typeof value !== "number") return { athleteId, value };
            try {
              const exact = convertUnit(value, current.unit ?? "", next.unit ?? "");
              const amount = next.precision === undefined ? exact : Number(exact.toFixed(next.precision));
              return { athleteId, value: validateValue(next, amount) };
            } catch {
              throw refuse(REPLACE);
            }
          })
        : [];
    data.profileFields[index] = next;
    for (const { athleteId, value } of converted) record(athleteId, next, value);
    return next;
  }

  /** Checks the filters once, then says whether a linked athlete matches all of them. */
  function filter(coachId: string, filters: MetadataFilter[]) {
    const known = fields(coachId);
    const valid = checked(() => validateFilters(known, filters));
    return (link: Pick<DemoLink, "coachId" | "athleteId">) => {
      const { values } = snapshot(link);
      return valid.every((item) => {
        const field = known.find((candidate) => candidate.id === item.fieldId)!;
        return matchesFilter(field, values.find((answer) => answer.field_id === field.id)?.value ?? null, item);
      });
    };
  }

  return { fields, snapshot, save, history, saveField, filter };
}

function isValid(field: Field, value: Value): boolean {
  try {
    return validateValue(field, value) !== null;
  } catch {
    return false;
  }
}

function matchesFilter(field: Field, value: Value, { op, value: wanted, upper, asOf }: MetadataFilter): boolean {
  const answered = isValid(field, value);
  if (op === "missing") return !answered;
  if (op === "answered") return answered;
  if (!answered || value === null || wanted === undefined) return false;
  switch (op) {
    case "eq":
      return value === wanted;
    case "contains":
      return String(value).toLowerCase().includes(String(wanted).toLowerCase());
    case "any":
      return [wanted].flat().some((id) => [value].flat().includes(id));
    case "all":
      return [wanted].flat().every((id) => [value].flat().includes(id));
    case "gte":
      return value >= wanted;
    case "lte":
      return value <= wanted;
    case "between":
      return upper !== undefined && value >= wanted && value <= upper;
    case "age_between": {
      const age = ageOn(String(value), asOf ?? new Date().toISOString().slice(0, 10));
      return upper !== undefined && age >= Number(wanted) && age <= Number(upper);
    }
  }
}

/** Both dates are YYYY-MM-DD, so the rest of the year compares as text. */
function ageOn(birthDate: string, day: string): number {
  const years = Number(day.slice(0, 4)) - Number(birthDate.slice(0, 4));
  return day.slice(5) < birthDate.slice(5) ? years - 1 : years;
}
