import { describe, expect, it } from "vitest";
import { makeExercise, makeSet } from "../../testing/plan-fixtures";
import { basisMax, getPrescribedTargetLabel } from "./prescribed-target";

const percentSet = makeSet({
  id: "s",
  planned: { type: "exact", reps: 5, target: { type: "percentage", value: 75, unit: "kg" } },
});

describe("prescribed target", () => {
  it("turns a percentage into a working weight", () => {
    expect(getPrescribedTargetLabel(percentSet, { value: 100, unit: "kg" })).toBe("75");
  });

  it("converts the max into the unit of the set", () => {
    const set = makeSet({ planned: { type: "exact", reps: 5, target: { type: "percentage", value: 75, unit: "kg" } } });
    expect(getPrescribedTargetLabel(set, { value: 200, unit: "lb" })).toBe("68");
  });

  it("has nothing to say without a max or for an absolute load", () => {
    expect(getPrescribedTargetLabel(percentSet, undefined)).toBeUndefined();
    expect(getPrescribedTargetLabel(makeSet({ id: "a" }), { value: 100, unit: "kg" })).toBeUndefined();
  });

  it("prefers the basis lift over the lift itself", () => {
    const exercise = makeExercise({
      name: "Close-grip bench",
      resolvedExerciseId: "close-grip",
      resolvedBasisExerciseId: "bench",
    });
    const maxes = { bench: { value: 120, unit: "kg" }, "close-grip": { value: 100, unit: "kg" } };
    expect(basisMax(exercise, maxes)?.value).toBe(120);
  });
});
