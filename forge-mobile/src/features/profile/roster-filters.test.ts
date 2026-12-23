import type { Field } from "@forge/core/metadata/domain";
import { createDemoData, DEMO_FIELDS } from "@/lib/demo/seed";
import { buildFilter, describeFilter, operationsFor } from "./roster-filters";

const { profileFields } = createDemoData();
const field = (id: string): Field => profileFields.find((candidate) => candidate.id === id)!;
const { sport, birthDate, weight, equipment, injuries, competing } = DEMO_FIELDS;

it("leads with age for a date of birth", () => {
  expect(operationsFor(field(birthDate))[0]).toBe("age_between");
  expect(operationsFor(field(sport))).toEqual(["any", "answered", "missing"]);
});

it("waits for a filter to be complete and valid", () => {
  expect(buildFilter(field(sport), "any", null, null)).toBeNull();
  expect(buildFilter(field(weight), "between", 80, null)).toBeNull();
  expect(buildFilter(field(weight), "between", 80, 60)).toBeNull();
  expect(buildFilter(field(weight), "gte", NaN, null)).toBeNull();
  expect(buildFilter(field(birthDate), "gte", "1998-0", null)).toBeNull();
  expect(buildFilter(field(birthDate), "missing", null, null)).toEqual({ fieldId: birthDate, op: "missing" });
});

it("describes filters in words", () => {
  const describe = (id: string, ...args: [Parameters<typeof buildFilter>[1], never, never]) =>
    describeFilter(field(id), buildFilter(field(id), ...args)!);
  const cases: [string, unknown, unknown, unknown, string][] = [
    [sport, "any", ["football", "running"], null, "Main sport: Football, Running"],
    [birthDate, "age_between", 12, 15, "Age 12–15"],
    [birthDate, "gte", "2004-03-18", null, "Date of birth: from Mar 18, 2004"],
    [weight, "between", 60, 80, "Bodyweight: 60 kg – 80 kg"],
    [equipment, "all", ["bike"], null, "Equipment: all of Bike"],
    [injuries, "contains", "knee", null, "Injuries: “knee”"],
    [competing, "eq", false, null, "Competing this year?: No"],
    [injuries, "missing", null, null, "Injuries: not answered"],
  ];
  for (const [id, op, value, upper, text] of cases) {
    expect(describe(id, op as never, value as never, upper as never)).toBe(text);
  }
});
