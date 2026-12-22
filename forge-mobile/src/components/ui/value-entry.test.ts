import { formatDateEntry, parseNumberEntry } from "./value-entry";

it("reads numbers typed with a comma, and tells empty from invalid", () => {
  expect(parseNumberEntry("63,4")).toBe(63.4);
  expect(parseNumberEntry("72.")).toBe(72);
  expect(parseNumberEntry(" ")).toBeNull();
  expect(parseNumberEntry("-")).toBeNaN();
});

it("adds dashes while a date is typed, and lets them be deleted", () => {
  expect(["2004", "20040", "2004-031", "2004-03-18"].map(formatDateEntry)).toEqual([
    "2004",
    "2004-0",
    "2004-03-1",
    "2004-03-18",
  ]);
  expect(formatDateEntry("2004-")).toBe("2004");
});
