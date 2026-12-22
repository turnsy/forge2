import { createBlockId } from "./day-blocks";
import {
  createDefaultBlock,
  createDefaultExercise,
  createDefaultSet,
  createDefaultSupersetBlock,
  createExerciseId,
  createSetId,
} from "./plan-defaults";
import type {
  Block,
  Day,
  ExactPlannedSet,
  Exercise,
  Set,
  WorkoutPlan,
} from "./workout-plan";

/** Pure edits shared by the web and mobile plan editors. */

export type ExerciseLocation = { blockPos: number; exercisePos: number };

export function replaceDay(
  plan: WorkoutPlan,
  weekPos: number,
  dayPos: number,
  day: Day,
): WorkoutPlan {
  return {
    ...plan,
    weeks: plan.weeks.map((week, w) =>
      w === weekPos
        ? { ...week, days: week.days.map((d, i) => (i === dayPos ? day : d)) as typeof week.days }
        : week,
    ) as WorkoutPlan["weeks"],
  };
}

function withBlocks(day: Day, blocks: Block[]): Day {
  return { ...day, blocks: blocks as Day["blocks"] };
}

function updateBlock(day: Day, blockPos: number, update: (block: Block) => Block): Day {
  return withBlocks(
    day,
    day.blocks.map((block, index) => (index === blockPos ? update(block) : block)),
  );
}

export function moveItem<T>(items: readonly T[], from: number, to: number): T[] {
  const next = [...items];
  if (from === to || from < 0 || to < 0 || from >= next.length || to >= next.length) {
    return next;
  }
  const [moved] = next.splice(from, 1);
  next.splice(to, 0, moved);
  return next;
}

export function updateExercise(
  day: Day,
  { blockPos, exercisePos }: ExerciseLocation,
  update: (exercise: Exercise) => Exercise,
): Day {
  return updateBlock(day, blockPos, (block) => ({
    ...block,
    exercises: block.exercises.map((exercise, index) =>
      index === exercisePos ? update(exercise) : exercise,
    ) as Block["exercises"],
  }));
}

export function addExerciseBlock(day: Day): Day {
  return withBlocks(day, [...day.blocks, { ...createDefaultBlock(), id: createBlockId() }]);
}

export function addSupersetBlock(day: Day): Day {
  return withBlocks(day, [
    ...day.blocks,
    { ...createDefaultSupersetBlock(), id: createBlockId() },
  ]);
}

export function addExerciseToBlock(day: Day, blockPos: number): Day {
  return updateBlock(day, blockPos, (block) => ({
    ...block,
    exercises: [...block.exercises, createDefaultExercise()] as Block["exercises"],
  }));
}

/** A day always keeps at least one exercise. */
export function canRemoveExercise(day: Day, blockPos: number): boolean {
  return day.blocks.length > 1 || (day.blocks[blockPos]?.exercises.length ?? 0) > 1;
}

export function removeExercise(day: Day, { blockPos, exercisePos }: ExerciseLocation): Day {
  const block = day.blocks[blockPos];
  if (!block || !canRemoveExercise(day, blockPos)) return day;
  if (block.exercises.length > 1) {
    return updateBlock(day, blockPos, (current) => ({
      ...current,
      exercises: current.exercises.filter((_, i) => i !== exercisePos) as Block["exercises"],
    }));
  }
  return withBlocks(
    day,
    day.blocks.filter((_, index) => index !== blockPos),
  );
}

/** Reorders within the exercise's own block. */
export function moveExerciseInBlock(
  day: Day,
  { blockPos, exercisePos }: ExerciseLocation,
  direction: -1 | 1,
): Day {
  return updateBlock(day, blockPos, (block) => ({
    ...block,
    exercises: moveItem(block.exercises, exercisePos, exercisePos + direction) as Block["exercises"],
  }));
}

export function moveBlock(day: Day, blockPos: number, direction: -1 | 1): Day {
  return withBlocks(day, moveItem(day.blocks, blockPos, blockPos + direction));
}

export function cloneSetFromPrevious(previous: Set | undefined): Set {
  if (previous?.planned.type !== "exact") return createDefaultSet();
  const { reps, target, tempo, restSeconds, notes } = previous.planned;
  return {
    id: createSetId(),
    planned: { type: "exact", reps, target: { ...target }, tempo, restSeconds, notes },
    actual: null,
    status: "planned",
    locked: false,
  };
}

export function appendSet(exercise: Exercise): Exercise {
  return {
    ...exercise,
    sets: [...exercise.sets, cloneSetFromPrevious(exercise.sets.at(-1))] as Exercise["sets"],
  };
}

export function removeSet(exercise: Exercise, setPos: number): Exercise {
  if (exercise.sets.length <= 1) return exercise;
  return {
    ...exercise,
    sets: exercise.sets.filter((_, index) => index !== setPos) as Exercise["sets"],
  };
}

export function moveSet(exercise: Exercise, setPos: number, direction: -1 | 1): Exercise {
  return {
    ...exercise,
    sets: moveItem(exercise.sets, setPos, setPos + direction) as Exercise["sets"],
  };
}

/** Changes a set's prescription. Free-text target sets are left untouched. */
export function updatePlannedSet(
  exercise: Exercise,
  setPos: number,
  change: Partial<Omit<ExactPlannedSet, "type">>,
): Exercise {
  return {
    ...exercise,
    sets: exercise.sets.map((set, index) =>
      index === setPos && set.planned.type === "exact"
        ? { ...set, status: "planned" as const, planned: { ...set.planned, ...change } }
        : set,
    ) as Exercise["sets"],
  };
}


/** Plans can't be saved until every exercise has been chosen. */
export function hasUnnamedExercise(plan: WorkoutPlan): boolean {
  return plan.weeks.some((week) =>
    week.days.some((day) =>
      day.blocks.some((block) => block.exercises.some((exercise) => !exercise.name.trim())),
    ),
  );
}

/** Plans saved before exercises had ids need them before they can be edited. */
export function ensureExerciseIds(plan: WorkoutPlan): WorkoutPlan {
  return {
    ...plan,
    weeks: plan.weeks.map((week) => ({
      ...week,
      days: week.days.map((day) => ({
        ...day,
        blocks: day.blocks.map((block) => ({
          ...block,
          exercises: block.exercises.map((exercise) =>
            exercise.id ? exercise : { ...exercise, id: createExerciseId() },
          ),
        })),
      })),
    })) as WorkoutPlan["weeks"],
  };
}

export function findExercise(day: Day, exerciseId: string): ExerciseLocation | null {
  for (const [blockPos, block] of day.blocks.entries()) {
    const exercisePos = block.exercises.findIndex((exercise) => exercise.id === exerciseId);
    if (exercisePos >= 0) return { blockPos, exercisePos };
  }
  return null;
}

/** Gives every other unfinished set the same prescription. */
export function copySetToAll(exercise: Exercise, setPos: number): Exercise {
  const source = exercise.sets[setPos]?.planned;
  if (source?.type !== "exact") return exercise;
  return {
    ...exercise,
    sets: exercise.sets.map((set) =>
      set.status === "planned" && set.planned.type === "exact"
        ? { ...set, planned: { ...source, target: { ...source.target } } }
        : set,
    ) as Exercise["sets"],
  };
}
