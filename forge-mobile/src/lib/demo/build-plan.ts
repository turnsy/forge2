import { syncPlanStructure } from "@forge/core/plans/plan-structure";
import { createExerciseId, createSetId } from "@forge/core/plans/plan-defaults";
import { createBlockId } from "@forge/core/plans/day-blocks";
import type {
  Block,
  Day,
  Exercise,
  PlannedSet,
  RepsValue,
  Set,
  SetTarget,
  Week,
  WorkoutPlan,
} from "@forge/core/plans/workout-plan";

/** Short builders for the sample plans in the demo and the scripted assistant. */

export const kg = (value: number): SetTarget => ({ type: "absolute", value, unit: "kg" });
export const percent = (value: number): SetTarget => ({ type: "percentage", value, unit: "kg" });

const set = (planned: PlannedSet): Set => ({
  id: createSetId(),
  planned,
  actual: null,
  status: "planned",
  locked: false,
});

export function sets(count: number, reps: RepsValue, target: SetTarget): Set[] {
  return Array.from({ length: count }, () => set({ type: "exact", reps, target }));
}

export function instruction(text: string): Set[] {
  return [set({ type: "target", instruction: text })];
}

export type CatalogExercise = { id: string; name: string };

export function lift(
  exercise: CatalogExercise,
  exerciseSets: Set[],
  extra: Pick<Exercise, "notes" | "basisRaw" | "resolvedBasisExerciseId"> = {},
): Exercise {
  return {
    id: createExerciseId(),
    name: exercise.name,
    resolvedExerciseId: exercise.id,
    ...extra,
    sets: exerciseSets as Exercise["sets"],
  };
}

/** Each entry is a block: one exercise, or several done as a superset. */
export function day(name: string, blocks: (Exercise | Exercise[])[]): Day {
  return {
    code: "",
    name,
    blocks: blocks.map((entry) => ({
      id: createBlockId(),
      exercises: Array.isArray(entry) ? entry : [entry],
    })) as unknown as [Block, ...Block[]],
  };
}

export function plan(name: string, weeks: { name?: string; days: Day[] }[]): WorkoutPlan {
  return syncPlanStructure({
    schemaVersion: "3.1.0",
    name,
    weeks: weeks as unknown as [Week, ...Week[]],
  });
}
