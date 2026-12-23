import type { WorkoutPlan } from "@forge/core/plans/workout-plan";
import { errorMessage } from "@forge/core/api/errors";
import { createContext, useContext, useEffect, useMemo, useReducer, useRef, useState, type ReactNode } from "react";
import { useServices } from "@/lib/services/context";
import {
  conversationReducer,
  createConversation,
  type Conversation,
  type ConversationAction,
} from "./conversation";
import type { AssistantAnswer, Attachment, Mention } from "./types";

type Message = { text: string; mentions: Mention[]; attachments: Attachment[] };

export type AssistantStore = {
  conversation: Conversation;
  /** Every conversation with something in it, newest first. */
  history: Conversation[];
  send: (message: Message) => void;
  answer: (answer: AssistantAnswer) => void;
  stop: () => void;
  startNew: () => void;
  open: (id: string) => void;
  rename: (id: string, title: string) => void;
  remove: (id: string) => void;
  planSaved: (plan: WorkoutPlan, planId: string) => void;
};

type StoreAction = { id: string; action: ConversationAction | { type: "removed" } };
type Conversations = Record<string, Conversation>;

function reducer(state: Conversations, { id, action }: StoreAction): Conversations {
  if (action.type === "removed") {
    const { [id]: _, ...rest } = state;
    return rest;
  }
  // The conversation may have been deleted while a reply was on its way.
  const current = state[id] ?? (action.type === "sent" ? createConversation(id, action.at) : null);
  return current ? { ...state, [id]: conversationReducer(current, action) } : state;
}

const StoreContext = createContext<AssistantStore | null>(null);

export function useAssistant(): AssistantStore {
  const store = useContext(StoreContext);
  if (!store) throw new Error("useAssistant needs an AssistantProvider");
  return store;
}

const newId = (): string => crypto.randomUUID();

/** Keeps conversations for as long as the app is open. */
export function AssistantProvider({ children }: { children: ReactNode }) {
  const { assistant } = useServices();
  const [conversations, dispatch] = useReducer(reducer, {});
  const [activeId, setActiveId] = useState(newId);
  const runs = useRef(new Map<string, AbortController>());

  useEffect(() => {
    const active = runs.current;
    return () => active.forEach((run) => run.abort());
  }, []);

  const store = useMemo<AssistantStore>(() => {
    const conversation = conversations[activeId] ?? createConversation(activeId, 0);

    async function run(message: Message, answer?: AssistantAnswer) {
      const id = conversation.id;
      const controller = new AbortController();
      runs.current.set(id, controller);
      const update = (action: ConversationAction) => dispatch({ id, action });
      try {
        const events = assistant.send(
          { ...message, conversationId: id, answer, plan: conversation.plan },
          controller.signal,
        );
        for await (const event of events) {
          if (controller.signal.aborted) return;
          update({ type: "event", event });
        }
        update({ type: "finished" });
      } catch (error) {
        if (!controller.signal.aborted) update({ type: "failed", message: errorMessage(error) });
      } finally {
        if (runs.current.get(id) === controller) runs.current.delete(id);
      }
    }
    const stop = (id: string) => {
      runs.current.get(id)?.abort();
      dispatch({ id, action: { type: "stopped" } });
    };

    return {
      conversation,
      history: Object.values(conversations).sort((a, b) => b.updatedAt - a.updatedAt),
      send(message) {
        if (conversation.running) return;
        dispatch({
          id: conversation.id,
          action: {
            type: "sent",
            text: message.text,
            attachments: message.attachments.map((file) => file.name),
            at: Date.now(),
          },
        });
        void run(message);
      },
      answer(answer) {
        if (conversation.running) return;
        dispatch({ id: conversation.id, action: { type: "answered", answer, at: Date.now() } });
        void run({ text: "", mentions: [], attachments: [] }, answer);
      },
      stop: () => stop(conversation.id),
      startNew: () => setActiveId(newId()),
      open: setActiveId,
      rename: (id, title) => dispatch({ id, action: { type: "renamed", title } }),
      remove(id) {
        runs.current.get(id)?.abort();
        dispatch({ id, action: { type: "removed" } });
        if (id === activeId) setActiveId(newId());
      },
      planSaved: (plan, planId) =>
        dispatch({ id: conversation.id, action: { type: "planSaved", plan, planId } }),
    };
  }, [activeId, assistant, conversations]);

  return <StoreContext.Provider value={store}>{children}</StoreContext.Provider>;
}
