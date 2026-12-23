import { describe, expect, it } from "vitest";
import {
  validateValue,
  convertUnit,
  isMissing,
  formatValue,
  checkDefinition,
  collectAnswers,
  describeRule,
  missingFields,
  type Definition,
  type Field,
} from "./domain";
const base: Definition = {
  label: "Example",
  type: "text",
  required: true,
  position: 0,
  archived: false,
  options: [],
};
describe("answers", () => {
  it("distinguishes false and zero from unanswered", () => {
    expect(isMissing(false)).toBe(false);
    expect(isMissing(0)).toBe(false);
    expect(isMissing([])).toBe(true);
    expect(validateValue({ ...base, type: "boolean" }, false)).toBe(false);
    expect(validateValue({ ...base, type: "number" }, 0)).toBe(0);
  });
  it("clears empty text and multiselect, validates lengths", () => {
    expect(validateValue(base, "  ")).toBeNull();
    expect(validateValue({ ...base, type: "multi_select" }, [])).toBeNull();
    expect(() => validateValue({ ...base, maxLength: 2 }, "long")).toThrow();
  });
  it("validates numbers, ranges, and precision", () => {
    const field = {
      ...base,
      type: "number" as const,
      min: 0,
      max: 100,
      precision: 1,
    };
    expect(validateValue(field, 99.1)).toBe(99.1);
    for (const v of [-1, 101, 3.14, NaN, Infinity, "3"]) {
      expect(() => validateValue(field, v)).toThrow();
    }
  });
  it("uses stable select IDs and rejects retired, duplicate, and invented options", () => {
    const field = {
      ...base,
      type: "multi_select" as const,
      options: [
        { id: "football", label: "Football" },
        { id: "old", label: "Old", archived: true },
      ],
    };
    expect(validateValue(field, ["football"])).toEqual(["football"]);
    for (const v of [
      ["old"],
      ["football", "football"],
      ["invented"],
      "Football",
    ]) {
      expect(() => validateValue(field, v)).toThrow();
    }
    expect(formatValue(field, ["football"])).toBe("Football");
  });
  it("checks real calendar dates and future birth dates", () => {
    const field = {
      ...base,
      type: "date" as const,
      semantic: "birth_date" as const,
    };
    expect(validateValue(field, "2012-02-29")).toBe("2012-02-29");
    for (const v of ["2011-02-29", "2020-13-01", "2099-01-01", "12/01/2012"]) {
      expect(() => validateValue(field, v)).toThrow();
    }
  });
  it("converts compatible units without guessing arbitrary units", () => {
    expect(convertUnit(100, "lb", "kg")).toBeCloseTo(45.359237);
    expect(convertUnit(72, "in", "cm")).toBeCloseTo(182.88);
    expect(convertUnit(8, "points", "points")).toBe(8);
    expect(() => convertUnit(1, "kg", "cm")).toThrow();
    expect(() => convertUnit(1, "points", "kg")).toThrow();
  });
});
const field = (id: string, extra: Partial<Definition> = {}): Field => ({
  ...base,
  id,
  coach_id: "coach",
  version: 3,
  ...extra,
});
const answer = (field_id: string, value: Field["type"] | number | null) => ({
  field_id,
  value,
  updated_at: "",
  updated_by: "",
});
describe("profiles", () => {
  it("counts required fields without a valid answer, but not archived or optional ones", () => {
    const fields = [
      field("empty"),
      field("cleared"),
      field("invalid", { type: "number", max: 10 }),
      field("zero", { type: "number" }),
      field("optional", { required: false }),
      field("archived", { archived: true }),
    ];
    const values = [answer("cleared", null), answer("invalid", 11), answer("zero", 0)];
    expect(missingFields(fields, values).map((f) => f.id)).toEqual(["empty", "cleared", "invalid"]);
  });
  it("collects typed answers with their versions, and explains the ones that aren't valid", () => {
    const fields = [
      field("goal"),
      field("weight", { type: "number", min: 30, max: 250, precision: 1 }),
      field("untouched"),
      field("cleared"),
    ];
    expect(collectAnswers(fields, { goal: " Run ", weight: 7, cleared: "" })).toEqual({
      answers: [
        { fieldId: "goal", version: 3, value: "Run" },
        { fieldId: "cleared", version: 3, value: null },
      ],
      problems: { weight: "Enter a number from 30 to 250 with up to 1 decimal place." },
    });
  });
  it("describes open-ended and whole-number rules", () => {
    expect(describeRule({ ...base, type: "number" })).toBe("Enter a number.");
    expect(describeRule({ ...base, type: "number", min: 0, precision: 0 })).toBe(
      "Enter a whole number of at least 0.",
    );
  });
  it("checks the definition rules a phone can check", () => {
    expect(checkDefinition(base)).toBe(base);
    expect(() => checkDefinition({ ...base, type: "number", min: 2, max: 1 })).toThrow("Minimum exceeds maximum");
    expect(() => checkDefinition({ ...base, options: [{ id: "a", label: " " }] })).toThrow("Option labels");
  });
});
