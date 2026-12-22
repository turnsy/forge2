import { computePrescribedWeight, type MaxValue } from "../../maxes/compute-weight";
import type { Exercise, Set } from "../../plans/workout-plan";

/** The max a percentage set is measured against: the basis lift, else the lift itself. */
export function basisMax(
  exercise: Exercise,
  maxesByExerciseId: Record<string, MaxValue>,
): MaxValue | undefined {
  return maxesByExerciseId[
    exercise.resolvedBasisExerciseId ?? exercise.resolvedExerciseId ?? ""
  ];
}

/** The working weight for a percentage set, when the athlete has a usable max. */
export function getPrescribedTargetLabel(
  set: Set,
  max: MaxValue | null | undefined,
): string | undefined {
  if (set.planned.type !== "exact" || set.planned.target.type !== "percentage") {
    return undefined;
  }
  const { value, unit } = set.planned.target;
  const weight = computePrescribedWeight(max ?? null, value, unit);
  return weight === null ? undefined : String(weight);
}
