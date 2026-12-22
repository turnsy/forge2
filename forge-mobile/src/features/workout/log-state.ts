import {
  buildActualFromInputs,
  dayHasUnfilledNonTargetSets,
  setFormStateFromActual,
} from "@forge/core/athlete/plan/domain";
import { getPrescribedTargetLabel } from "@forge/core/athlete/plan/prescribed-target";
import type { MaxValue } from "@forge/core/maxes/compute-weight";
import { applyLocalActualsToDay, getFlattenedExerciseRefs } from "@forge/core/plans/day-blocks";
import type { Day, Set } from "@forge/core/plans/workout-plan";

export type SetEntry = { reps: string; target: string };
export type LogState = Record<string, SetEntry>;

/** Sets are addressed by position, as the API does. */
export const setKey = (exercisePos: number, setPos: number) => `${exercisePos}-${setPos}`;

export function initialLog(day: Day): LogState {
  return Object.fromEntries(
    getFlattenedExerciseRefs(day).flatMap(({ exercise }, exercisePos) =>
      exercise.sets.map((set, setPos) => [setKey(exercisePos, setPos), setFormStateFromActual(set)]),
    ),
  );
}

/** Number pads in many regions type a comma where the plan expects a point. */
export const normalizeDecimal = (value: string) => value.replace(",", ".");

export function isLogged(set: Set, entry: SetEntry): boolean {
  return buildActualFromInputs(entry.reps, entry.target, set) !== null;
}

export function hasUnfilledSets(day: Day, log: LogState): boolean {
  return dayHasUnfilledNonTargetSets(applyLocalActualsToDay(day, log, setKey, buildActualFromInputs));
}

export function countLogged(day: Day, log: LogState): { done: number; total: number } {
  let done = 0;
  let total = 0;
  getFlattenedExerciseRefs(day).forEach(({ exercise }, exercisePos) =>
    exercise.sets.forEach((set, setPos) => {
      if (set.planned.type === "target") return;
      total += 1;
      if (isLogged(set, log[setKey(exercisePos, setPos)])) done += 1;
    }),
  );
  return { done, total };
}

/**
 * What one tap on a set's tick should record: the prescription, or null when
 * the weight can't be known because a percentage has no max behind it.
 */
export function prescribedEntry(set: Set, max: MaxValue | undefined): SetEntry | null {
  if (set.planned.type !== "exact") return null;
  const { reps, target } = set.planned;
  const weight =
    target.type === "percentage" ? getPrescribedTargetLabel(set, max) : String(target.value);
  return weight === undefined ? null : { reps: String(reps), target: weight };
}
