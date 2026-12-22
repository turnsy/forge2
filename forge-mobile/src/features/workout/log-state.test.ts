import { makeBlock, makeDay, makeExercise, makeSet } from "@forge/core/testing/plan-fixtures";
import type { Exercise } from "@forge/core/plans/workout-plan";
import { normalizeDecimal } from "@/components/ui/value-entry";
import {
  countLogged,
  hasUnfilledSets,
  initialLog,
  isLogged,
  prescribedEntry,
  setKey,
} from "./log-state";

const percent = makeSet({
  id: "p",
  planned: { type: "exact", reps: "5+", target: { type: "percentage", value: 75, unit: "kg" } },
});
const day = makeDay({
  code: "w1d1",
  blocks: [
    makeBlock({
      exercises: [
        makeExercise({
          name: "Squat",
          sets: [
            makeSet({ id: "a", actual: { reps: 8, target: { type: "absolute", value: 60, unit: "kg" } } }),
            makeSet({ id: "b" }),
            makeSet({ id: "c", planned: { type: "target", instruction: "Walk" } }),
          ] as Exercise["sets"],
        }),
      ],
    }),
  ],
});

test("starts from what is already saved", () => {
  const log = initialLog(day);
  expect(log[setKey(0, 0)]).toEqual({ reps: "8", target: "60" });
  expect(log[setKey(0, 1)]).toEqual({ reps: "", target: "" });
  expect(countLogged(day, log)).toEqual({ done: 1, total: 2 });
});

test("a day is unfilled until every set with a number has both", () => {
  const log = initialLog(day);
  expect(hasUnfilledSets(day, log)).toBe(true);
  expect(hasUnfilledSets(day, { ...log, [setKey(0, 1)]: { reps: "8", target: "" } })).toBe(true);
  expect(hasUnfilledSets(day, { ...log, [setKey(0, 1)]: { reps: "8", target: "60" } })).toBe(false);
});

test("one tap records the prescription, converted from the athlete's max", () => {
  expect(prescribedEntry(makeSet({ id: "a" }), undefined)).toEqual({ reps: "8", target: "60" });
  expect(prescribedEntry(percent, { value: 100, unit: "kg" })).toEqual({ reps: "5+", target: "75" });
  expect(prescribedEntry(percent, undefined)).toBeNull();
});

test("accepts a decimal comma", () => {
  expect(isLogged(makeSet({ id: "a" }), { reps: "8", target: normalizeDecimal("62,5") })).toBe(true);
});
