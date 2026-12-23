import type { WorkoutPlan } from "@forge/core/plans/workout-plan";
import type {
  AssistantActivity,
  AssistantAnswer,
  AssistantEvent,
  AssistantQuestion,
} from "./types";

export type Entry =
  | { id: string; kind: "user"; text: string; attachments: string[] }
  | { id: string; kind: "assistant"; text: string }
  | { id: string; kind: "plan"; name: string; weekCount: number }
  | { id: string; kind: "question"; question: AssistantQuestion; answer: AssistantAnswer | null }
  | { id: string; kind: "note"; tone: "neutral" | "danger"; text: string };

export type Conversation = {
  id: string;
  /** Taken from the first message until the coach renames it. */
  title: string | null;
  entries: Entry[];
  /** The latest version, whether written by the assistant or edited by hand. */
  plan: WorkoutPlan | null;
  /** Set once the plan has been saved to the coach's plans. */
  planId: string | null;
  running: boolean;
  activity: AssistantActivity | null;
  updatedAt: number;
};

export type ConversationAction =
  | { type: "sent"; text: string; attachments: string[]; at: number }
  | { type: "answered"; answer: AssistantAnswer; at: number }
  | { type: "event"; event: AssistantEvent }
  | { type: "finished" }
  | { type: "stopped" }
  | { type: "failed"; message: string }
  | { type: "renamed"; title: string }
  | { type: "planSaved"; plan: WorkoutPlan; planId: string };

const TITLE_LENGTH = 48;

export function createConversation(id: string, at: number): Conversation {
  return {
    id,
    title: null,
    entries: [],
    plan: null,
    planId: null,
    running: false,
    activity: null,
    updatedAt: at,
  };
}

function titleFrom(text: string, attachments: string[]): string {
  const source = text.trim().replace(/\s+/g, " ") || attachments[0] || "New chat";
  return source.length > TITLE_LENGTH ? `${source.slice(0, TITLE_LENGTH - 1).trimEnd()}…` : source;
}

function append(conversation: Conversation, entry: DistributiveOmit<Entry, "id">): Conversation {
  const id = `${conversation.id}-${conversation.entries.length}`;
  return { ...conversation, entries: [...conversation.entries, { ...entry, id }] };
}

type DistributiveOmit<T, K extends PropertyKey> = T extends unknown ? Omit<T, K> : never;

/** A new message moves past any question still waiting for an answer. */
function closeQuestions(conversation: Conversation): Conversation {
  return {
    ...conversation,
    entries: conversation.entries.map((entry) =>
      entry.kind === "question" && !entry.answer
        ? {
            ...entry,
            answer: { questionId: entry.question.id, optionIds: [], maxes: [], skipped: true },
          }
        : entry,
    ),
  };
}

function applyEvent(conversation: Conversation, event: AssistantEvent): Conversation {
  switch (event.type) {
    case "activity":
      return { ...conversation, activity: event.activity };
    case "text": {
      const last = conversation.entries.at(-1);
      if (last?.kind !== "assistant") {
        return append({ ...conversation, activity: null }, { kind: "assistant", text: event.delta });
      }
      return {
        ...conversation,
        activity: null,
        entries: [...conversation.entries.slice(0, -1), { ...last, text: last.text + event.delta }],
      };
    }
    case "plan":
      return append(
        { ...conversation, activity: null, plan: event.plan },
        { kind: "plan", name: event.plan.name, weekCount: event.plan.weeks.length },
      );
    case "question":
      return append({ ...conversation, activity: null }, { kind: "question", question: event.question, answer: null });
  }
}

export function conversationReducer(conversation: Conversation, action: ConversationAction): Conversation {
  const idle = { ...conversation, running: false, activity: null };
  switch (action.type) {
    case "sent":
      return append(
        {
          ...closeQuestions(conversation),
          title: conversation.title ?? titleFrom(action.text, action.attachments),
          running: true,
          updatedAt: action.at,
        },
        { kind: "user", text: action.text, attachments: action.attachments },
      );
    case "answered":
      return {
        ...conversation,
        running: true,
        updatedAt: action.at,
        entries: conversation.entries.map((entry) =>
          entry.kind === "question" && !entry.answer && entry.question.id === action.answer.questionId
            ? { ...entry, answer: action.answer }
            : entry,
        ),
      };
    case "event":
      // Events can still arrive for a moment after Stop.
      return conversation.running ? applyEvent(conversation, action.event) : conversation;
    case "finished":
      return idle;
    case "stopped":
      return conversation.running ? append(idle, { kind: "note", tone: "neutral", text: "Stopped" }) : conversation;
    case "failed":
      return append(idle, { kind: "note", tone: "danger", text: action.message });
    case "renamed":
      return { ...conversation, title: action.title };
    case "planSaved":
      return { ...conversation, plan: action.plan, planId: action.planId };
  }
}

/** Only the newest plan can be opened; it replaces the ones before it. */
export function latestPlanEntryId(entries: readonly Entry[]): string | null {
  return entries.findLast((entry) => entry.kind === "plan")?.id ?? null;
}
