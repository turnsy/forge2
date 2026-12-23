import type { Definition, Field } from "@forge/core/metadata/domain";
import { moveField, newDefinition, readyDefinition, withType } from "./definition";

const draft: Definition = { ...newDefinition(0), label: " Bodyweight ", type: "number", unit: " ", min: 30 };

it("trims what was typed and leaves out what was cleared", () => {
  const ready = readyDefinition(draft);
  expect(JSON.parse(JSON.stringify(ready))).toEqual({
    definition: { label: "Bodyweight", type: "number", min: 30, required: false, archived: false, options: [], position: 0 },
  });
});

it.each<[Partial<Definition>, RegExp]>([
  [{ label: " " }, /name/],
  [{ type: "single_select" }, /at least one option/],
  [{ type: "single_select", options: [{ id: "a", label: "A", archived: true }] }, /at least one option/],
  [{ type: "multi_select", options: [{ id: "a", label: "" }] }, /every option/],
  [{ min: NaN }, /must be numbers/],
  [{ min: 5, max: 1 }, /exceeds/],
  [{ precision: 1.5 }, /Decimal places/],
])("explains %j", (change, problem) => {
  expect(readyDefinition({ ...draft, ...change })).toEqual({ problem: expect.stringMatching(problem) });
});

it("drops settings of the old type, but keeps options between choice types", () => {
  expect(withType(draft, "text")).not.toHaveProperty("min");
  const choice = { ...withType(draft, "single_select"), options: [{ id: "a", label: "A" }] };
  expect(withType(choice, "multi_select").options).toHaveLength(1);
  expect(withType(choice, "date").options).toHaveLength(0);
});

it("reorders by saving only the fields that move, and repairs shared positions", () => {
  const fields = ["a", "b", "c"].map((id, position) => ({ ...draft, id, coach_id: "c", version: 1, position }) as Field);
  const moved = (list: Field[]) => list.map((field) => [field.id, field.position]);
  expect(moved(moveField(fields, "b", -1))).toEqual([["b", 0], ["a", 1]]);
  expect(moveField(fields, "c", 1)).toEqual([]);
  const tied = fields.map((field) => ({ ...field, position: 0 }));
  expect(moved(moveField(tied, "c", -1))).toEqual([["c", 1], ["b", 2]]);
});
