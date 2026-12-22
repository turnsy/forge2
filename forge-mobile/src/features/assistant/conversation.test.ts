import { conversationReducer, createConversation, latestPlanEntryId, type Conversation, type ConversationAction } from "./conversation";
import { draftPlan } from "./sample-plan";
import type { AssistantQuestion } from "./types";

const question: AssistantQuestion = { id: "days", kind: "single", prompt: "Days?", options: [{ id: "3", label: "3" }] };
const play = (...actions: ConversationAction[]): Conversation =>
  actions.reduce(conversationReducer, createConversation("c", 0));
const sent = (text: string): ConversationAction => ({ type: "sent", text, attachments: [], at: 1 });

it("joins streamed text into one reply and takes its title from the first message", () => {
  const chat = play(
    sent("Build a block"),
    { type: "event", event: { type: "activity", activity: "generating" } },
    { type: "event", event: { type: "text", delta: "Here " } },
    { type: "event", event: { type: "text", delta: "you go." } },
    { type: "finished" },
    sent("Thanks"),
  );
  expect(chat.title).toBe("Build a block");
  expect(chat.entries).toMatchObject([
    { kind: "user", text: "Build a block" },
    { kind: "assistant", text: "Here you go." },
    { kind: "user", text: "Thanks" },
  ]);
});

it("records an answer, and skips a question the coach talks past", () => {
  const asked = play(sent("Build"), { type: "event", event: { type: "question", question } }, { type: "finished" });
  const answer = { questionId: "days", optionIds: ["3"], maxes: [], skipped: false };
  expect(conversationReducer(asked, { type: "answered", answer, at: 2 }).entries[1]).toMatchObject({ answer });
  expect(conversationReducer(asked, sent("Never mind")).entries[1]).toMatchObject({ answer: { skipped: true } });
});

it("ignores events that arrive after Stop", () => {
  const stopped = play(sent("Build"), { type: "stopped" });
  expect(conversationReducer(stopped, { type: "event", event: { type: "text", delta: "late" } })).toBe(stopped);
  expect(stopped).toMatchObject({ running: false, activity: null });
});

it("only opens the newest plan", () => {
  const plan = draftPlan({ daysPerWeek: 3, lifts: [] });
  const chat = play(
    sent("Build"),
    { type: "event", event: { type: "plan", plan } },
    { type: "event", event: { type: "plan", plan } },
  );
  expect(latestPlanEntryId(chat.entries)).toBe(chat.entries[2].id);
});
