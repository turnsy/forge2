import { describe, expect, it } from "vitest";
import { makeBlock, makeExercise, makeSet, minimalWorkoutPlan } from "../testing/plan-fixtures";
import {
  addExerciseToBlock,
  addSupersetBlock,
  appendSet,
  canRemoveExercise,
  copySetToAll,
  ensureExerciseIds,
  findExercise,
  hasUnnamedExercise,
  moveBlock,
  moveExerciseInBlock,
  moveSet,
  removeExercise,
  removeSet,
  replaceDay,
  updateExercise,
  updatePlannedSet,
} from "./day-editor";
import type { Day } from "./workout-plan";

const squat = makeExercise({ name: "Squat" });
const bench = makeExercise({ name: "Bench" });
const row = makeExercise({ name: "Row" });

const day: Day = {
  code: "w1d1",
  blocks: [
    { ...makeBlock({ exercises: [squat] }), id: "b1" },
    { ...makeBlock({ exercises: [bench, row] }), id: "b2" },
  ],
};

const names = (value: Day) => value.blocks.map((b) => b.exercises.map((e) => e.name));

describe("day-editor", () => {
  it("replaces one day without touching the original plan", () => {
    const next = replaceDay(minimalWorkoutPlan, 0, 0, { ...day, name: "Heavy" });
    expect(next.weeks[0].days[0].name).toBe("Heavy");
    expect(minimalWorkoutPlan.weeks[0].days[0].name).toBeUndefined();
  });

  it("updates, moves and removes exercises", () => {
    expect(
      names(updateExercise(day, { blockPos: 1, exercisePos: 0 }, (e) => ({ ...e, name: "Press" }))),
    ).toEqual([["Squat"], ["Press", "Row"]]);
    expect(names(moveExerciseInBlock(day, { blockPos: 1, exercisePos: 0 }, 1))).toEqual([
      ["Squat"],
      ["Row", "Bench"],
    ]);
    expect(names(moveBlock(day, 0, 1))).toEqual([["Bench", "Row"], ["Squat"]]);
    expect(names(removeExercise(day, { blockPos: 1, exercisePos: 0 }))).toEqual([["Squat"], ["Row"]]);
    expect(names(removeExercise(day, { blockPos: 0, exercisePos: 0 }))).toEqual([["Bench", "Row"]]);
  });

  it("ignores moves past either end", () => {
    expect(names(moveBlock(day, 0, -1))).toEqual(names(day));
    expect(names(moveBlock(day, 1, 1))).toEqual(names(day));
  });

  it("never removes the last exercise in a day", () => {
    const single: Day = { ...day, blocks: [day.blocks[0]] };
    expect(canRemoveExercise(single, 0)).toBe(false);
    expect(removeExercise(single, { blockPos: 0, exercisePos: 0 })).toBe(single);
  });

  it("adds supersets and exercises", () => {
    expect(addSupersetBlock(day).blocks[2].exercises).toHaveLength(2);
    expect(addExerciseToBlock(day, 0).blocks[0].exercises).toHaveLength(2);
  });

  it("copies the previous prescription into a new set, not its result", () => {
    const logged = makeExercise({
      name: "Squat",
      sets: [makeSet({ id: "s1", actual: { reps: 8 }, status: "completed" })],
    });
    const next = appendSet(logged).sets[1]!;
    expect(next.planned).toMatchObject({ reps: 8, target: { value: 60 } });
    expect(next).toMatchObject({ actual: null, status: "planned" });
    expect(next.id).not.toBe("s1");
  });

  it("edits, moves and removes sets, keeping at least one", () => {
    const two = appendSet(squat);
    const [first, second] = two.sets;
    expect(moveSet(two, 0, 1).sets.map((s) => s.id)).toEqual([second!.id, first.id]);
    expect(removeSet(two, 0).sets).toHaveLength(1);
    expect(removeSet(squat, 0)).toBe(squat);
    expect(updatePlannedSet(squat, 0, { reps: 3 }).sets[0].planned.reps).toBe(3);
  });

  it("leaves free-text targets alone", () => {
    const open = makeExercise({
      name: "Run",
      sets: [makeSet({ id: "t", planned: { type: "target", instruction: "Easy pace" } })],
    });
    expect(updatePlannedSet(open, 0, { reps: 3 }).sets[0]).toEqual(open.sets[0]);
  });

  it("copies a prescription to every unfinished set", () => {
    const exercise = makeExercise({
      name: "Squat",
      sets: [
        makeSet({ id: "a", planned: { type: "exact", reps: 3, target: { type: "percentage", value: 90, unit: "kg" } } }),
        makeSet({ id: "b" }),
        makeSet({ id: "c", status: "completed" }),
      ],
    });
    const reps = copySetToAll(exercise, 0).sets.map((s) => s.planned.reps);
    expect(reps).toEqual([3, 3, 8]);
  });

  it("finds exercises, and the ones still to be chosen", () => {
    expect(findExercise(day, row.id)).toEqual({ blockPos: 1, exercisePos: 1 });
    expect(findExercise(day, "missing")).toBeNull();
    expect(hasUnnamedExercise(minimalWorkoutPlan)).toBe(false);
    expect(hasUnnamedExercise(replaceDay(minimalWorkoutPlan, 0, 0, addSupersetBlock(day)))).toBe(true);
  });

  it("gives older exercises an id without changing the others", () => {
    const legacy = replaceDay(minimalWorkoutPlan, 0, 0, {
      ...day,
      blocks: [makeBlock({ exercises: [{ ...squat, id: "" }, bench] })],
    });
    const [first, second] = ensureExerciseIds(legacy).weeks[0].days[0].blocks[0].exercises;
    expect(first.id).toBeTruthy();
    expect(second!.id).toBe(bench.id);
  });
});
