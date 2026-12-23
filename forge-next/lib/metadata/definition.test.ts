import { describe, expect, it } from "vitest";
import type { Definition } from "@forge/core/metadata/domain";
import { validateDefinition } from "./definition";
const base: Definition = {
  label: "Example",
  type: "text",
  required: true,
  position: 0,
  archived: false,
  options: [],
};
describe("arbitrary field definitions", () => {
  it.each([
    "text",
    "number",
    "single_select",
    "multi_select",
    "boolean",
    "date",
  ] as const)("accepts %s", (type) =>
    expect(validateDefinition({ ...base, type }).type).toBe(type),
  );
  it("rejects invalid configuration and duplicate option IDs", () => {
    expect(() => validateDefinition({ ...base, label: " " })).toThrow();
    expect(() =>
      validateDefinition({ ...base, type: "number", min: 10, max: 1 }),
    ).toThrow();
    expect(() =>
      validateDefinition({ ...base, semantic: "birth_date" }),
    ).toThrow();
    expect(() =>
      validateDefinition({
        ...base,
        options: [
          { id: "a", label: "A" },
          { id: "a", label: "B" },
        ],
      }),
    ).toThrow();
    expect(() => validateDefinition({ ...base, precision: 12 })).toThrow();
    expect(() => validateDefinition({ ...base, unexpected: true })).toThrow();
  });
});
