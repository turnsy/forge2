import Ajv2020 from "ajv/dist/2020";
import schema from "../../../../forge-next/schemas/workout-plan.schema.json";
import { createMockAssistant } from "./mock-assistant";
import { addDeloadWeek, draftPlan, scaleLoads } from "./sample-plan";
import type { AssistantAnswer, AssistantEvent, AssistantInput } from "./types";

async function reply(assistant: ReturnType<typeof createMockAssistant>, input: Partial<AssistantInput>) {
  const events: AssistantEvent[] = [];
  const full = { conversationId: "c", text: "", mentions: [], attachments: [], plan: null, ...input };
  for await (const event of assistant.send(full, new AbortController().signal)) events.push(event);
  return events;
}
const answer = (questionId: string, optionIds: string[]): { answer: AssistantAnswer } => ({
  answer: { questionId, optionIds, maxes: [], skipped: optionIds.length === 0 },
});

it("interviews the coach, then writes the plan they described", async () => {
  const assistant = createMockAssistant({ paceMs: 0 });
  expect((await reply(assistant, { text: "Build a plan" })).at(-1)).toMatchObject({ question: { id: "days" } });
  expect((await reply(assistant, answer("days", ["3"]))).at(-1)).toMatchObject({ question: { id: "focus" } });
  expect((await reply(assistant, answer("focus", ["Deadlift"]))).at(-1)).toMatchObject({
    question: { fields: [{ label: "Deadlift" }] },
  });
  const events = await reply(assistant, answer("maxes", []));
  const written = events.find((event) => event.type === "plan");
  expect(written?.type === "plan" && written.plan.weeks[0].days).toHaveLength(3);
});

it("writes and revises plans the server would accept", () => {
  const validate = new Ajv2020({ strict: false, validateFormats: false }).compile(schema);
  const plan = draftPlan({ daysPerWeek: 5, lifts: ["Bench Press"] });
  for (const version of [plan, addDeloadWeek(plan), scaleLoads(plan, 1.05)]) {
    validate(version);
    expect(validate.errors).toBeNull();
  }
  expect(addDeloadWeek(plan).weeks).toHaveLength(5);
});

it("offers an athlete’s profile, or the fields everyone is asked for", async () => {
  const assistant = createMockAssistant({ paceMs: 0 });
  const priya = { kind: "athlete" as const, id: "demo-priya", name: "Priya Nair" };
  const about = async (input: Partial<AssistantInput>) => (await reply(assistant, input)).at(-1);
  expect(await about({ text: "Complete the profile for @Priya Nair", mentions: [priya] })).toMatchObject({
    question: { kind: "profile", athlete: { id: "demo-priya" } },
  });
  expect(await about({ text: "Set up profile fields" })).toMatchObject({ question: { kind: "profile", athlete: null } });
});
