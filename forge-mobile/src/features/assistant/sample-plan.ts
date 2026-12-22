import { createBlockId } from "@forge/core/plans/day-blocks";
import { createExerciseId, createSetId } from "@forge/core/plans/plan-defaults";
import { syncPlanStructure } from "@forge/core/plans/plan-structure";
import type { Day, Exercise, Set, SetTarget, Week, WorkoutPlan } from "@forge/core/plans/workout-plan";
import { day, kg, lift, percent, plan, sets } from "@/lib/demo/build-plan";

/** The plans the scripted assistant "writes". */

export const MAIN_LIFTS = ["Back Squat", "Bench Press", "Deadlift", "Overhead Press"] as const;

const ACCESSORIES: Record<string, [string, string]> = {
  "Back Squat": ["Bulgarian Split Squat", "Romanian Deadlift"],
  "Bench Press": ["Barbell Row", "Triceps Extension"],
  Deadlift: ["Barbell Row", "Bulgarian Split Squat"],
  "Overhead Press": ["Pull-up", "Dumbbell Curl"],
};

/** Exercises are matched to the coach's library by name when the plan is saved. */
function named(name: string, exerciseSets: Set[]): Exercise {
  const { resolvedExerciseId: _, ...exercise } = lift({ id: "", name }, exerciseSets);
  return exercise;
}

export function draftPlan({ daysPerWeek, lifts }: { daysPerWeek: number; lifts: readonly string[] }): WorkoutPlan {
  const focus = lifts.length > 0 ? lifts : MAIN_LIFTS;
  const weeks = [70, 75, 80, 85].map((load, week) => ({
    name: `Week ${week + 1}`,
    days: Array.from({ length: daysPerWeek }, (_, index) => {
      const main = focus[index % focus.length];
      const [first, second] = ACCESSORIES[main] ?? ACCESSORIES["Back Squat"];
      // A lift trained twice in a week gets a lighter second day.
      const isSecondDay = index >= focus.length;
      return day(isSecondDay ? `${main} volume` : main, [
        named(main, isSecondDay ? sets(4, 8, percent(load - 10)) : sets(4, 5, percent(load))),
        named(first, sets(3, 10, kg(30 + week * 2.5))),
        named(second, sets(3, 12, kg(12.5))),
      ]);
    }),
  }));
  return plan(`${daysPerWeek}-Day Strength Block`, weeks);
}

const roundTo = (value: number, step: number) => Math.round(value / step) * step;

function scaleTarget(target: SetTarget, factor: number): SetTarget {
  return { ...target, value: roundTo(target.value * factor, 2.5) };
}

function scaleSet(set: Set, factor: number): Set {
  if (set.planned.type !== "exact") return set;
  return { ...set, planned: { ...set.planned, target: scaleTarget(set.planned.target, factor) } };
}

function mapSets(week: Week, map: (set: Set) => Set): Week {
  return {
    ...week,
    days: week.days.map((item) => ({
      ...item,
      blocks: item.blocks.map((block) => ({
        ...block,
        exercises: block.exercises.map((exercise) => ({ ...exercise, sets: exercise.sets.map(map) })),
      })),
    })) as Week["days"],
  };
}

/** Sets that have been trained keep their numbers. */
export function scaleLoads(source: WorkoutPlan, factor: number): WorkoutPlan {
  return {
    ...source,
    weeks: source.weeks.map((week) =>
      mapSets(week, (set) => (set.status === "planned" ? scaleSet(set, factor) : set)),
    ) as WorkoutPlan["weeks"],
  };
}

export function addDeloadWeek(source: WorkoutPlan): WorkoutPlan {
  const lighter = mapSets(source.weeks[source.weeks.length - 1], (set) => ({
    ...scaleSet(set, 0.7),
    id: createSetId(),
    actual: null,
    status: "planned",
    locked: false,
  }));
  const deload: Week = {
    ...lighter,
    name: "Deload",
    days: lighter.days.map(
      (item): Day => ({
        ...item,
        blocks: item.blocks.map((block) => ({
          ...block,
          id: createBlockId(),
          exercises: block.exercises.map((exercise) => ({ ...exercise, id: createExerciseId() })),
        })) as unknown as Day["blocks"],
      }),
    ) as Week["days"],
  };
  return syncPlanStructure({ ...source, weeks: [...source.weeks, deload] });
}
