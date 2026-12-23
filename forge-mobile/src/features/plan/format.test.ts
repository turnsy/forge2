import { makeSet } from "@forge/core/testing/plan-fixtures";
import { formatActual, formatPlanned, groupSets, summarizeSets } from "./format";

const percent = (id: string, value: number) =>
  makeSet({ id, planned: { type: "exact", reps: "5+", target: { type: "percentage", value, unit: "kg" } } });

test("describes a prescription in one line", () => {
  expect(formatPlanned(makeSet({ id: "a" }))).toBe("8 × 60 kg");
  expect(formatPlanned(percent("a", 75))).toBe("5+ × 75%");
  expect(formatPlanned(makeSet({ id: "a", planned: { type: "target", instruction: "Easy 20 min" } }))).toBe(
    "Easy 20 min",
  );
});

test("describes what was done, even when only part was logged", () => {
  const target = { type: "absolute", value: 62.5, unit: "kg" } as const;
  expect(formatActual(makeSet({ id: "a", actual: { reps: 8, target } }))).toBe("8 × 62.5 kg");
  expect(formatActual(makeSet({ id: "a", actual: { reps: 8 } }))).toBe("8 reps");
  expect(formatActual(makeSet({ id: "a", actual: {} }))).toBe("Done");
});

test("folds matching neighbours but keeps logged sets apart", () => {
  const sets = [percent("a", 75), percent("b", 75), percent("c", 80), percent("d", 75)];
  expect(groupSets(sets).map((group) => group.count)).toEqual([2, 1, 1]);
  expect(summarizeSets(sets)).toBe("2 sets · 5+ × 75%\n5+ × 80%\n5+ × 75%");

  const logged = [makeSet({ id: "a", status: "completed" }), makeSet({ id: "b", status: "completed" })];
  expect(groupSets(logged)).toHaveLength(2);
});
