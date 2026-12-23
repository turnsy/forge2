import { insertMention, keepMentioned, mentionQuery } from "./mentions";

const maya = { kind: "athlete" as const, id: "1", name: "Maya Chen" };

it("looks up a name being typed, but not an email address", () => {
  expect(mentionQuery("Plan for @may")).toBe("may");
  expect(mentionQuery("@")).toBe("");
  expect(mentionQuery("sam@demo")).toBeNull();
});

it("completes the name and drops it once deleted", () => {
  const text = insertMention("Plan for @may", maya);
  expect(text).toBe("Plan for @Maya Chen ");
  expect(keepMentioned(text, [maya])).toEqual([maya]);
  expect(keepMentioned("Plan for someone", [maya])).toEqual([]);
});
